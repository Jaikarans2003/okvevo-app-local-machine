import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

import {
  evaluateMacSigningGate,
  formatMissingReleaseSecrets,
  gcpWinSigningReady,
  missingReleaseSecrets,
  REQUIRED_FEED_SECRETS,
  REQUIRED_RELEASE_SECRETS,
  REQUIRED_WIN_GCP_VARS,
  unsignedPackAllowed
} from './require-release-secrets.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const script = path.join(here, 'require-release-secrets.mjs')

test('empty env is missing every required secret', () => {
  const missing = missingReleaseSecrets({})
  assert.deepEqual(missing, REQUIRED_RELEASE_SECRETS)
  assert.ok(REQUIRED_RELEASE_SECRETS.includes('CSC_LINK'))
  assert.ok(REQUIRED_RELEASE_SECRETS.includes('GCP_WIF_PROVIDER'))
  assert.ok(REQUIRED_RELEASE_SECRETS.includes('WIN_PUBLISHER_NAME'))
  assert.ok(!REQUIRED_RELEASE_SECRETS.includes('WIN_CSC_LINK'))
  assert.ok(REQUIRED_RELEASE_SECRETS.includes('RELEASES_S3_BUCKET'))
})

test('whitespace-only values still count as missing', () => {
  const env = Object.fromEntries(REQUIRED_RELEASE_SECRETS.map(name => [name, '  ']))
  assert.deepEqual(missingReleaseSecrets(env), REQUIRED_RELEASE_SECRETS)
})

test('complete env is empty missing list', () => {
  const env = Object.fromEntries(REQUIRED_RELEASE_SECRETS.map(name => [name, 'x']))
  assert.deepEqual(missingReleaseSecrets(env), [])
})

test('CLI exits 1 with no secrets — the safety mechanism itself', () => {
  const env = { ...process.env }
  for (const name of REQUIRED_RELEASE_SECRETS) {
    delete env[name]
  }

  const result = spawnSync(process.execPath, [script], { env, encoding: 'utf8' })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /fail-closed/)
  assert.match(result.stderr, /CSC_LINK/)
  assert.doesNotMatch(result.stdout + result.stderr, /latest-mac\.yml published/i)
})

test('CLI exits 0 when every secret is set', () => {
  const pem = path.join(os.tmpdir(), `okvevo-chain-${Date.now()}.pem`)
  fs.writeFileSync(pem, '-----BEGIN CERTIFICATE-----\nMIIB\n-----END CERTIFICATE-----\n')
  try {
    const env = { ...process.env, OKVEVO_CHAIN_PEM: pem }
    for (const name of REQUIRED_RELEASE_SECRETS) {
      env[name] = 'placeholder'
    }

    const result = spawnSync(process.execPath, [script], { env, encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /present/)
  } finally {
    fs.rmSync(pem, { force: true })
  }
})

test('error copy names the finish doc', () => {
  assert.match(formatMissingReleaseSecrets(['CSC_LINK']), /FINISH-SIGNED-RELEASE\.md/)
})

test('unsigned pack only requires feed secrets', () => {
  assert.deepEqual(missingReleaseSecrets({}, { allowUnsigned: true }), REQUIRED_FEED_SECRETS)
  const feedOnly = Object.fromEntries(REQUIRED_FEED_SECRETS.map(name => [name, 'x']))
  assert.deepEqual(missingReleaseSecrets(feedOnly, { allowUnsigned: true }), [])
  assert.ok(missingReleaseSecrets(feedOnly).includes('CSC_LINK'))
})

test('OKVEVO_ALLOW_UNSIGNED and --allow-unsigned enable the unsigned path', () => {
  assert.equal(unsignedPackAllowed({}, []), false)
  assert.equal(unsignedPackAllowed({ OKVEVO_ALLOW_UNSIGNED: '1' }, []), true)
  assert.equal(unsignedPackAllowed({ OKVEVO_ALLOW_UNSIGNED: 'true' }, []), true)
  assert.equal(unsignedPackAllowed({ OKVEVO_ALLOW_UNSIGNED: 'TRUE' }, []), true)
  assert.equal(unsignedPackAllowed({ OKVEVO_ALLOW_UNSIGNED: '0' }, []), false)
  assert.equal(unsignedPackAllowed({}, ['--allow-unsigned']), true)
})

test('CLI --allow-unsigned exits 0 with only feed secrets', () => {
  const env = { ...process.env }
  for (const name of REQUIRED_RELEASE_SECRETS) {
    delete env[name]
  }
  for (const name of REQUIRED_FEED_SECRETS) {
    env[name] = 'placeholder'
  }

  const result = spawnSync(process.execPath, [script, '--allow-unsigned'], { env, encoding: 'utf8' })
  assert.equal(result.status, 0)
  assert.match(result.stdout, /unsigned pack allowed/)
})

test('evaluateMacSigningGate fails closed when sign_mac=true even with allowUnsigned / PROD_ALLOW_UNSIGNED', () => {
  const feedAndUnsigned = {
    OKVEVO_ALLOW_UNSIGNED: '1',
    RELEASES_S3_BUCKET: 'b',
    RELEASES_S3_ACCESS_KEY_ID: 'k',
    RELEASES_S3_SECRET_ACCESS_KEY: 's'
  }
  // allowUnsigned relaxes Windows in missingReleaseSecrets, never Mac when signMac=true.
  assert.deepEqual(missingReleaseSecrets(feedAndUnsigned, { allowUnsigned: true }), [])
  const gate = evaluateMacSigningGate({ signMac: true, eventName: 'push', env: feedAndUnsigned })
  assert.equal(gate.ok, false)
  assert.equal(gate.macSigning, false)
  assert.match(gate.error, /fails closed/)
  assert.ok(gate.missing.includes('CSC_LINK'))
  assert.ok(gate.missing.includes('CSC_KEY_PASSWORD'))
})

test('evaluateMacSigningGate accepts Apple ID or API key set while WIN_CSC_* stays unset (allowUnsigned)', () => {
  const appleIdEnv = {
    OKVEVO_ALLOW_UNSIGNED: '1',
    CSC_LINK: 'base64-p12',
    CSC_KEY_PASSWORD: 'p12-password',
    APPLE_ID: 'dev@okvevo.com',
    APPLE_APP_SPECIFIC_PASSWORD: 'app-password',
    APPLE_TEAM_ID: 'Z6MM9GH677'
  }
  const gateAppleId = evaluateMacSigningGate({ signMac: true, eventName: 'push', env: appleIdEnv })
  assert.equal(gateAppleId.ok, true)
  assert.equal(gateAppleId.macSigning, true)
  assert.equal(gateAppleId.winSigning, false)
  assert.equal(gateAppleId.notaryMode, 'apple-id')

  const apiKeyEnv = {
    CSC_LINK: 'base64-p12',
    CSC_KEY_PASSWORD: 'p12-password',
    APPLE_API_KEY: 'p8-content',
    APPLE_API_KEY_ID: 'KEYID',
    APPLE_API_ISSUER: 'ISSUER'
  }
  const gateApiKey = evaluateMacSigningGate({ signMac: true, eventName: 'workflow_dispatch', env: apiKeyEnv })
  assert.equal(gateApiKey.ok, true)
  assert.equal(gateApiKey.macSigning, true)
  assert.equal(gateApiKey.winSigning, false)
  assert.equal(gateApiKey.notaryMode, 'api-key')
})

test('evaluateMacSigningGate forces mac_signing=false on pull_request even if sign_mac=true', () => {
  const fullEnv = {
    CSC_LINK: 'base64-p12',
    CSC_KEY_PASSWORD: 'p12-password',
    APPLE_ID: 'dev@okvevo.com',
    APPLE_APP_SPECIFIC_PASSWORD: 'app-password',
    APPLE_TEAM_ID: 'Z6MM9GH677'
  }
  const gate = evaluateMacSigningGate({ signMac: true, eventName: 'pull_request', env: fullEnv })
  assert.equal(gate.ok, true)
  assert.equal(gate.macSigning, false)
})

test('CLI --mac-gate writes GITHUB_OUTPUT on pass and exits 1 without echoing secrets on fail', () => {
  const outFile = path.join(os.tmpdir(), `mac-gate-out-${Date.now()}.txt`)
  try {
    const pass = spawnSync(process.execPath, [script, '--mac-gate'], {
      env: {
        SIGN_MAC: 'true',
        GITHUB_EVENT_NAME: 'push',
        GITHUB_OUTPUT: outFile,
        CSC_LINK: 'secret-p12',
        CSC_KEY_PASSWORD: 'secret-p12-pw',
        APPLE_ID: 'dev@okvevo.com',
        APPLE_APP_SPECIFIC_PASSWORD: 'secret-app-pw',
        APPLE_TEAM_ID: 'Z6MM9GH677'
      },
      encoding: 'utf8'
    })
    assert.equal(pass.status, 0)
    const outputs = fs.readFileSync(outFile, 'utf8')
    assert.match(outputs, /mac_signing=true/)
    assert.match(outputs, /win_signing=false/)
    assert.doesNotMatch(pass.stdout + pass.stderr, /secret-p12|secret-app-pw/)

    const fail = spawnSync(process.execPath, [script, '--mac-gate'], {
      env: {
        SIGN_MAC: 'true',
        GITHUB_EVENT_NAME: 'push',
        OKVEVO_ALLOW_UNSIGNED: '1',
        CSC_LINK: 'secret-p12'
      },
      encoding: 'utf8'
    })
    assert.equal(fail.status, 1)
    assert.match(fail.stderr, /fails closed/)
    assert.doesNotMatch(fail.stdout + fail.stderr, /secret-p12/)
  } finally {
    fs.rmSync(outFile, { force: true })
  }
})

test('gcpWinSigningReady is dark without PEM + WIN_PUBLISHER_NAME (SP2)', () => {
  const env = {
    GCP_WIF_PROVIDER: 'projects/1/locations/global/workloadIdentityPools/p/providers/gha',
    GCP_SIGNER_SA: 'signer@p.iam.gserviceaccount.com',
    GCP_KMS_KEYRING: 'projects/p/locations/global/keyRings/okvevo'
  }
  assert.equal(gcpWinSigningReady(env, { pemExists: false }), false)
  assert.equal(gcpWinSigningReady({ ...env, WIN_PUBLISHER_NAME: 'CN=OkVevo' }, { pemExists: false }), false)
  assert.equal(gcpWinSigningReady({ ...env, WIN_PUBLISHER_NAME: 'CN=OkVevo' }, { pemExists: true }), true)
  assert.equal(
    gcpWinSigningReady({ ...env, WIN_PUBLISHER_NAME: 'CN=OkVevo' }, { pemExists: true, eventName: 'pull_request' }),
    false
  )
})

test('evaluateMacSigningGate win_signing follows GCP materials not WIN_CSC', () => {
  const apple = {
    CSC_LINK: 'p12',
    CSC_KEY_PASSWORD: 'pw',
    APPLE_API_KEY: 'k',
    APPLE_API_KEY_ID: 'id',
    APPLE_API_ISSUER: 'iss'
  }
  const dark = evaluateMacSigningGate({ signMac: true, eventName: 'push', env: apple, pemExists: false })
  assert.equal(dark.ok, true)
  assert.equal(dark.winSigning, false)

  const gcp = {
    ...apple,
    GCP_WIF_PROVIDER: 'p',
    GCP_SIGNER_SA: 'sa',
    GCP_KMS_KEYRING: 'ring',
    WIN_PUBLISHER_NAME: 'CN=OkVevo'
  }
  const on = evaluateMacSigningGate({ signMac: true, eventName: 'push', env: gcp, pemExists: true })
  assert.equal(on.winSigning, true)
  assert.equal(REQUIRED_WIN_GCP_VARS.length, 4)
})
