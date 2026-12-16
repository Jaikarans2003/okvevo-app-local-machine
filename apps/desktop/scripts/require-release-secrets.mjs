/**
 * Fail-closed gate for packaged desktop releases.
 *
 * Production: missing Apple, Windows GCP, or feed-upload secrets must exit 1 so
 * CI never publishes an unsigned latest.yml.
 * Unsigned: `--allow-unsigned` / OKVEVO_ALLOW_UNSIGNED=1|true checks feed secrets only.
 * Local `npm run pack` does not run this.
 *
 * Usage: node scripts/require-release-secrets.mjs [--allow-unsigned]
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRootFromHere = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

export const REQUIRED_MAC_SIGNING_SECRETS = [
  'CSC_LINK',
  'CSC_KEY_PASSWORD',
  'APPLE_API_KEY',
  'APPLE_API_KEY_ID',
  'APPLE_API_ISSUER'
]

export const REQUIRED_WIN_GCP_VARS = [
  'GCP_WIF_PROVIDER',
  'GCP_SIGNER_SA',
  'GCP_KMS_KEYRING',
  'WIN_PUBLISHER_NAME'
]

/** Mac + Windows GCP materials. WIN_CSC_* is not a release gate (jsign/GCP path). */
export const REQUIRED_SIGNING_SECRETS = [...REQUIRED_MAC_SIGNING_SECRETS, ...REQUIRED_WIN_GCP_VARS]

export const REQUIRED_FEED_SECRETS = [
  'RELEASES_S3_BUCKET',
  'RELEASES_S3_ACCESS_KEY_ID',
  'RELEASES_S3_SECRET_ACCESS_KEY'
]

export const REQUIRED_RELEASE_SECRETS = [...REQUIRED_SIGNING_SECRETS, ...REQUIRED_FEED_SECRETS]

export const OKVEVO_CHAIN_PEM = 'apps/desktop/build/codesign/okvevo-chain.pem'

export function unsignedPackAllowed(env = process.env, argv = process.argv.slice(2)) {
  if (argv.includes('--allow-unsigned')) return true
  const v = String(env.OKVEVO_ALLOW_UNSIGNED ?? '').trim().toLowerCase()
  return v === '1' || v === 'true'
}

export function missingReleaseSecrets(env = process.env, options = {}) {
  const names = options.allowUnsigned ? REQUIRED_FEED_SECRETS : REQUIRED_RELEASE_SECRETS
  return names.filter(name => !String(env[name] ?? '').trim())
}

export function formatMissingReleaseSecrets(missing) {
  return [
    'Packaged OkVevo releases are fail-closed: missing signing or feed secrets.',
    `Unset: ${missing.join(', ')}`,
    'See docs/FINISH-SIGNED-RELEASE.md and docs/CI-CD.md.'
  ].join('\n')
}

function hasValue(env, key) {
  return Boolean(String(env[key] ?? '').trim())
}

export function chainPemExists(root = repoRootFromHere, env = process.env) {
  const override = String(env.OKVEVO_CHAIN_PEM ?? '').trim()
  const pem = override || path.join(root, OKVEVO_CHAIN_PEM)
  return fs.existsSync(pem) && fs.statSync(pem).isFile()
}

export function gcpWinSigningReady(env = process.env, { pemExists, eventName = '' } = {}) {
  if (eventName === 'pull_request') return false
  const varsOk = REQUIRED_WIN_GCP_VARS.every(name => hasValue(env, name))
  const pem = pemExists === undefined ? chainPemExists(repoRootFromHere, env) : pemExists
  return varsOk && pem
}

export function evaluateMacSigningGate({ signMac = false, eventName = '', env = process.env, pemExists } = {}) {
  const winSigning = gcpWinSigningReady(env, { pemExists, eventName })
  if (eventName === 'pull_request' || !signMac) {
    return { ok: true, macSigning: false, winSigning, notaryMode: null, missing: [] }
  }

  const missing = []
  if (!hasValue(env, 'CSC_LINK')) missing.push('CSC_LINK')
  if (!hasValue(env, 'CSC_KEY_PASSWORD')) missing.push('CSC_KEY_PASSWORD')

  const hasApiKey = hasValue(env, 'APPLE_API_KEY') && hasValue(env, 'APPLE_API_KEY_ID') && hasValue(env, 'APPLE_API_ISSUER')
  const hasAppleId = hasValue(env, 'APPLE_ID') && hasValue(env, 'APPLE_APP_SPECIFIC_PASSWORD') && hasValue(env, 'APPLE_TEAM_ID')
  const notaryMode = hasApiKey ? 'api-key' : hasAppleId ? 'apple-id' : null
  if (!notaryMode) {
    missing.push('(APPLE_API_KEY+APPLE_API_KEY_ID+APPLE_API_ISSUER OR APPLE_ID+APPLE_APP_SPECIFIC_PASSWORD+APPLE_TEAM_ID)')
  }

  if (missing.length) {
    return {
      ok: false,
      macSigning: false,
      winSigning,
      notaryMode: null,
      missing,
      error: [
        'macOS signing is required (sign_mac=true) and fails closed regardless of allow_unsigned / PROD_ALLOW_UNSIGNED.',
        `Missing: ${missing.join(', ')}`
      ].join('\n')
    }
  }

  return { ok: true, macSigning: true, winSigning, notaryMode, missing: [] }
}

const isMain = process.argv[1] && process.argv[1].endsWith('require-release-secrets.mjs')

if (isMain) {
  const argv = process.argv.slice(2)
  if (argv.includes('--mac-gate')) {
    const rawSignMac = String(process.env.SIGN_MAC ?? '').trim().toLowerCase()
    const signMac = rawSignMac === '1' || rawSignMac === 'true'
    const eventName = String(process.env.GITHUB_EVENT_NAME ?? '').trim()
    const gate = evaluateMacSigningGate({ signMac, eventName, env: process.env })
    if (!gate.ok) {
      console.error(gate.error)
      process.exit(1)
    }
    const outputFile = process.env.GITHUB_OUTPUT
    if (outputFile) {
      fs.appendFileSync(outputFile, `mac_signing=${gate.macSigning}\nwin_signing=${gate.winSigning}\n`)
    }
    console.log(
      `Signing gate passed: mac_signing=${gate.macSigning} (notary=${gate.notaryMode ?? 'none'}), win_signing=${gate.winSigning}.`
    )
    process.exit(0)
  }

  const allowUnsigned = unsignedPackAllowed()
  const missing = missingReleaseSecrets(process.env, { allowUnsigned })

  if (missing.length) {
    console.error(formatMissingReleaseSecrets(missing))
    process.exit(1)
  }

  if (!allowUnsigned && !chainPemExists()) {
    console.error(`Packaged OkVevo releases are fail-closed: missing ${OKVEVO_CHAIN_PEM}`)
    process.exit(1)
  }

  console.log(
    allowUnsigned
      ? 'Feed secrets present (unsigned pack allowed; values not printed).'
      : 'Release secrets present (values not printed).'
  )
}
