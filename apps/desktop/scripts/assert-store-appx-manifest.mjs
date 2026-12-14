#!/usr/bin/env node
/**
 * Assert AppxManifest.xml extracted from a built Store-*.msix.
 * CI extracts the XML from the ZIP container, then runs this script.
 *
 * "hermes" allowlist (wire protocol / CLI ids — not product branding):
 *   - uap:Protocol Name="hermes"
 *   - hermes: URIs (same scheme)
 *   - hermes.exe / hermes-agent.exe / hermes-acp.exe in Executable or Alias
 * Everything else matching /hermes/i fails (incl. comments / DisplayName).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DEFAULT_IDENTITY = {
  identityName: 'AzonovaTest.OkVevo',
  publisher: 'CN=AzonovaTest, OID.2.25.311729368913984317654407730594956997722=1',
  publisherDisplayName: 'Azonova Technologies Pvt Ltd',
}

const REQUIRED_CAPS = new Set(['internetClient', 'microphone', 'webcam', 'runFullTrust'])

/** @param {string} xml @param {string} tag */
function propsText(xml, tag) {
  const m = new RegExp(`<Properties>[\\s\\S]*?<${tag}>([^<]*)</${tag}>`, 'i').exec(xml)
  return m ? m[1].trim() : ''
}

/** @param {string} xml */
function identityAttrs(xml) {
  const m = /<Identity\b([^>]*)\/?>/i.exec(xml)
  if (!m) return {}
  const attrs = {}
  for (const am of m[1].matchAll(/([A-Za-z]+)(?:=(?:"([^"]*)"|'([^']*)'))?/g)) {
    attrs[am[1]] = am[2] ?? am[3] ?? ''
  }
  return attrs
}

/** @param {string} xml */
function capabilityNames(xml) {
  const names = new Set()
  for (const m of xml.matchAll(/<(?:[A-Za-z0-9]+:)?(?:Device)?Capability\b[^>]*\bName="([^"]+)"/gi)) {
    names.add(m[1])
  }
  return names
}

/** @param {string} xml */
function protocolNames(xml) {
  const names = []
  for (const m of xml.matchAll(/<(?:[A-Za-z0-9]+:)?Protocol\b([^>]*)\/?>/gi)) {
    const nm = /\bName="([^"]+)"/i.exec(m[1])
    if (nm) names.push(nm[1])
  }
  return names
}

/**
 * Strip allowed hermes wire uses; leftover /hermes/i is a branding leak.
 * @param {string} xml
 */
export function stripAllowedHermes(xml) {
  let s = xml
  s = s.replace(/<(?:[A-Za-z0-9]+:)?Protocol\b[^>]*\bName="hermes"[^>]*\/?>/gi, '<Protocol/>')
  s = s.replace(/\bhermes:[^\s"'<>]*/gi, '')
  s = s.replace(/\b(?:Executable|Alias)="[^"]*hermes(?:-agent|-acp)?\.exe"/gi, 'Executable=""')
  return s
}

/**
 * @param {string} xml
 * @param {{
 *   identityName: string,
 *   publisher: string,
 *   publisherDisplayName: string,
 *   displayName?: string,
 *   storeReady?: boolean,
 * }} expected
 */
export function assertStoreAppxManifest(xml, expected) {
  const errors = []
  const asserted = {}

  const id = identityAttrs(xml)
  asserted.Name = id.Name || ''
  asserted.Publisher = id.Publisher || ''
  asserted.Version = id.Version || ''
  if (asserted.Name !== expected.identityName) {
    errors.push(`Identity Name: got ${JSON.stringify(asserted.Name)}, want ${JSON.stringify(expected.identityName)}`)
  }
  if (asserted.Publisher !== expected.publisher) {
    errors.push(`Identity Publisher: got ${JSON.stringify(asserted.Publisher)}, want ${JSON.stringify(expected.publisher)}`)
  }

  const displayName = expected.displayName || 'OkVevo'
  asserted.DisplayName = propsText(xml, 'DisplayName')
  asserted.PublisherDisplayName = propsText(xml, 'PublisherDisplayName')
  if (asserted.DisplayName !== displayName) {
    errors.push(`Properties/DisplayName: got ${JSON.stringify(asserted.DisplayName)}, want ${JSON.stringify(displayName)}`)
  }
  if (asserted.PublisherDisplayName !== expected.publisherDisplayName) {
    errors.push(
      `Properties/PublisherDisplayName: got ${JSON.stringify(asserted.PublisherDisplayName)}, want ${JSON.stringify(expected.publisherDisplayName)}`,
    )
  }

  const parts = String(asserted.Version).split('.')
  if (parts.length !== 4 || parts.some((p) => !/^\d+$/.test(p))) {
    errors.push(`Identity Version must be four numeric segments, got ${JSON.stringify(asserted.Version)}`)
  } else {
    if (parts[3] !== '0') errors.push(`Identity Version 4th segment must be 0, got ${parts[3]} (${asserted.Version})`)
    if (expected.storeReady && parts[0] === '0') {
      errors.push(`store_ready: Identity Version major must be != 0, got ${asserted.Version}`)
    }
  }

  const caps = capabilityNames(xml)
  asserted.capabilities = [...caps].sort()
  for (const need of REQUIRED_CAPS) {
    if (!caps.has(need)) errors.push(`missing Capability Name=${need}`)
  }
  for (const name of caps) {
    if (!REQUIRED_CAPS.has(name)) errors.push(`unexpected Capability Name=${name}`)
  }
  if (/unvirtualizedResources/i.test(xml)) errors.push('manifest must not declare unvirtualizedResources')
  if (/FileSystemWriteVirtualization|RegistryWriteVirtualization/i.test(xml)) {
    errors.push('manifest must not declare desktop6 write-virtualization elements')
  }

  const protocols = protocolNames(xml)
  asserted.protocols = protocols
  if (!protocols.includes('hermes')) errors.push('missing uap:Protocol Name="hermes"')
  for (const p of protocols) {
    if (p !== 'hermes') errors.push(`unexpected Protocol Name=${p}`)
  }

  const remainder = stripAllowedHermes(xml)
  const leak = remainder.match(/hermes/gi)
  if (leak) {
    const sample = remainder.split(/\n/).filter((l) => /hermes/i.test(l)).slice(0, 5)
    errors.push(`hermes branding leak outside protocol/wire allowlist (${leak.length} hits). Sample:\n${sample.join('\n')}`)
  }

  return { ok: errors.length === 0, errors, asserted }
}

/** @param {NodeJS.ProcessEnv} [env] */
export function expectedFromEnv(env = process.env) {
  const identityName = String(env.STORE_IDENTITY_NAME || '').trim() || DEFAULT_IDENTITY.identityName
  const publisher = String(env.STORE_PUBLISHER || '').trim() || DEFAULT_IDENTITY.publisher
  const publisherDisplayName =
    String(env.STORE_PUBLISHER_DISPLAY_NAME || '').trim() || DEFAULT_IDENTITY.publisherDisplayName
  const storeReady = /^(1|true|yes)$/i.test(String(env.STORE_READY || env.INPUT_STORE_READY || ''))
  return { identityName, publisher, publisherDisplayName, displayName: 'OkVevo', storeReady }
}

function main(argv) {
  const file = argv[2]
  if (!file) {
    console.error('Usage: node assert-store-appx-manifest.mjs <AppxManifest.xml>')
    process.exit(2)
  }
  const xml = fs.readFileSync(file, 'utf8')
  const expected = expectedFromEnv()
  const result = assertStoreAppxManifest(xml, expected)
  console.log('asserted=' + JSON.stringify(result.asserted))
  console.log('expected=' + JSON.stringify(expected))
  if (!result.ok) {
    for (const e of result.errors) console.error(`::error::${e}`)
    process.exit(1)
  }
  console.log('Store AppxManifest assertions OK')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv)
}
