import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

const desktop = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const config = path.join(desktop, 'electron-builder.config.cjs')

function loadWinSign(env) {
  const src = `
    const c = require(${JSON.stringify(config)});
    process.stdout.write(JSON.stringify(c.win.sign || null));
  `
  const result = spawnSync(process.execPath, ['-e', src], {
    env: { ...process.env, ...env, AZURE_SIGN_ENDPOINT: '', AZURE_CLIENT_ID: '' },
    encoding: 'utf8'
  })
  assert.equal(result.status, 0, result.stderr)
  return JSON.parse(result.stdout)
}

test('windowsSigning is empty when jsign is not configured (dark gate)', () => {
  assert.equal(loadWinSign({ JSIGN_STORETYPE: '', WIN_PUBLISHER_NAME: '' }), null)
})

test('windowsSigning uses sign-win.mjs sha256 only when JSIGN_STORETYPE is set', () => {
  const sign = loadWinSign({ JSIGN_STORETYPE: 'GOOGLECLOUD', WIN_PUBLISHER_NAME: 'CN=OkVevo' })
  assert.equal(sign.type, 'signtool')
  assert.equal(sign.sign, './scripts/sign-win.mjs')
  assert.deepEqual(sign.signingHashAlgorithms, ['sha256'])
  assert.equal(sign.publisherName, 'CN=OkVevo')
  assert.equal(sign.signExts, undefined)
})
