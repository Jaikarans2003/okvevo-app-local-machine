/**
 * electron-builder win.sign hook: Authenticode via jsign 7.6 + GCP KMS (GOOGLECLOUD).
 *
 * Orphan sibling: sign-windows.mjs (P12 / osslsigncode) has no callers.
 */
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { classifySecurityDirectory, readSecurityDirectory } from './sanitize-pe-signatures.mjs'

export const JSIGN_VERSION = '7.6'
export const JSIGN_JAR_NAME = `jsign-${JSIGN_VERSION}.jar`
export const JSIGN_JAR_SHA256 = '6CF58AA080E7FF82656F320CFF8D4A3BFF30408DF8766806DCBA3740DD839FA5'
export const JSIGN_RELEASE_URL = `https://github.com/ebourg/jsign/releases/download/${JSIGN_VERSION}/${JSIGN_JAR_NAME}`
export const JSIGN_ALIAS = 'okvevo-authenticode/cryptoKeyVersions/1'
export const TSURLS = [
  'http://timestamp.digicert.com',
  'http://timestamp.sectigo.com',
  'http://ts.ssl.com'
]
export const PACKAGE_SKIP = /\.(msix|appx|msixbundle|appxbundle)$/i
export const PE_BULK_EXT = new Set(['.dll', '.pyd', '.node'])

const here = path.dirname(fileURLToPath(import.meta.url))

export function chainPemPath(env = process.env) {
  if (String(env.JSIGN_CERTFILE ?? '').trim()) return path.resolve(env.JSIGN_CERTFILE)
  return path.resolve(here, '../build/codesign/okvevo-chain.pem')
}

export function jsignConfigured(env = process.env) {
  return Boolean(String(env.JSIGN_STORETYPE ?? '').trim())
}

export function signingRequired(env = process.env) {
  const req = String(env.REQUIRE_SIGNING ?? env.OKVEVO_REQUIRE_WIN_SIGN ?? '').trim()
  return req === '1' || req.toLowerCase() === 'true'
}

export function isPackageSkip(file) {
  return PACKAGE_SKIP.test(file)
}

export function hashIsSha256(hash) {
  const h = String(hash ?? 'sha256').toLowerCase().replace(/-/g, '')
  return h === 'sha256'
}

/**
 * @param {{ files: string[], env?: NodeJS.ProcessEnv }} opts
 * @returns {{ cmd: string, args: string[] }}
 */
export function buildJsignArgv({ files, env = process.env }) {
  const jar = String(env.JSIGN_JAR ?? '').trim()
  if (!jar) throw new Error('JSIGN_JAR is not set')
  const keystore = String(env.JSIGN_KEYSTORE ?? env.GCP_KMS_KEYRING ?? '').trim()
  if (!keystore) throw new Error('JSIGN_KEYSTORE / GCP_KMS_KEYRING is not set')
  const certfile = chainPemPath(env)
  const args = [
    '-jar',
    jar,
    '--storetype',
    String(env.JSIGN_STORETYPE).trim(),
    '--keystore',
    keystore,
    '--alias',
    JSIGN_ALIAS,
    '--storepass',
    'env:JSIGN_STOREPASS',
    '--alg',
    'SHA-256',
    '--tsmode',
    'RFC3161',
    '--certfile',
    certfile
  ]
  for (const url of TSURLS) {
    args.push('--tsurl', url)
  }
  args.push(...files)
  return { cmd: 'java', args }
}

export function assertJsignJar(jarPath) {
  const buf = fs.readFileSync(jarPath)
  const digest = createHash('sha256').update(buf).digest('hex').toUpperCase()
  if (digest !== JSIGN_JAR_SHA256) {
    throw new Error(`jsign jar SHA-256 mismatch: got ${digest}`)
  }
}

export async function ensureJsignJar(dest) {
  if (fs.existsSync(dest)) {
    assertJsignJar(dest)
    return dest
  }
  const res = await fetch(JSIGN_RELEASE_URL)
  if (!res.ok) throw new Error(`download jsign failed: ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  const digest = createHash('sha256').update(buf).digest('hex').toUpperCase()
  if (digest !== JSIGN_JAR_SHA256) throw new Error(`jsign download SHA-256 mismatch: got ${digest}`)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, buf)
  return dest
}

function tokenOnArgv(args) {
  const pass = String(process.env.JSIGN_STOREPASS ?? '')
  if (!pass) return false
  return args.some(a => a === pass)
}

/**
 * @param {string[]} files
 * @param {{ env?: NodeJS.ProcessEnv, spawn?: typeof spawnSync }} [deps]
 */
export function runJsign(files, { env = process.env, spawn = spawnSync } = {}) {
  const { cmd, args } = buildJsignArgv({ files, env })
  if (tokenOnArgv(args)) throw new Error('jsign argv must not contain JSIGN_STOREPASS')
  const result = spawn(cmd, args, { env, encoding: 'utf8' })
  if (result.status !== 0) {
    const err = result.stderr || result.stdout || `exit ${result.status}`
    throw new Error(`jsign failed (${result.status}): ${err}`)
  }
}

export function collectUnsignedPe(root) {
  /** @type {string[]} */
  const out = []
  const skipDir = name => name === 'uv-cache' || name === 'node_modules'
  function walk(dir) {
    let entries
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const ent of entries) {
      const full = path.join(dir, ent.name)
      if (ent.isDirectory()) {
        if (skipDir(ent.name)) continue
        walk(full)
        continue
      }
      if (!ent.isFile()) continue
      const ext = path.extname(ent.name).toLowerCase()
      if (!PE_BULK_EXT.has(ext)) continue
      const sec = readSecurityDirectory(full)
      if (sec && classifySecurityDirectory(sec) === 'present') continue
      out.push(full)
    }
  }
  walk(root)
  return out
}

export function signUnsignedPeTree(appOutDir, { env = process.env, spawn = spawnSync } = {}) {
  if (String(env.WIN_SIGN_ALL_PE ?? '').trim() !== '1') return { signed: 0, files: [] }
  if (!jsignConfigured(env)) {
    if (signingRequired(env)) throw new Error('WIN_SIGN_ALL_PE=1 requires JSIGN_STORETYPE')
    return { signed: 0, files: [] }
  }
  const files = collectUnsignedPe(appOutDir)
  if (!files.length) return { signed: 0, files }
  const listPath = path.join(os.tmpdir(), `okvevo-jsign-${process.pid}.txt`)
  fs.writeFileSync(listPath, files.join('\n'))
  try {
    runJsign([`@${listPath}`], { env, spawn })
  } finally {
    fs.rmSync(listPath, { force: true })
  }
  return { signed: files.length, files }
}

/**
 * @param {{ path: string, hash?: string }} configuration
 */
export async function sign(configuration, deps = {}) {
  const file = configuration.path
  const env = deps.env ?? process.env
  if (isPackageSkip(file)) return true
  if (!hashIsSha256(configuration.hash)) return true
  if (!jsignConfigured(env)) {
    if (signingRequired(env)) {
      throw new Error('Windows Authenticode required but JSIGN_STORETYPE is not set')
    }
    return true
  }
  runJsign([file], { env, spawn: deps.spawn })
  return true
}

export default sign

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain && process.argv[2] === '--ensure-jar') {
  const dest = process.argv[3]
  if (!dest) {
    console.error('usage: sign-win.mjs --ensure-jar <path>')
    process.exit(2)
  }
  await ensureJsignJar(dest)
  console.log(`jsign ${JSIGN_VERSION} pinned at ${dest}`)
}
