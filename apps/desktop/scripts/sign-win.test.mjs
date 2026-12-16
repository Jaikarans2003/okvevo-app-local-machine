import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

import {
  JSIGN_ALIAS,
  JSIGN_JAR_SHA256,
  buildJsignArgv,
  hashIsSha256,
  isPackageSkip,
  jsignConfigured,
  sign,
  signingRequired
} from './sign-win.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))

test('jsign 7.6 SHA-256 pin is 64 hex chars', () => {
  assert.match(JSIGN_JAR_SHA256, /^[0-9A-F]{64}$/)
  assert.equal(JSIGN_ALIAS, 'okvevo-authenticode/cryptoKeyVersions/1')
})

test('no JSIGN_STORETYPE is a no-op', async () => {
  const env = { ...process.env }
  delete env.JSIGN_STORETYPE
  delete env.REQUIRE_SIGNING
  delete env.OKVEVO_REQUIRE_WIN_SIGN
  let spawned = 0
  await sign({ path: 'OkVevo.exe', hash: 'sha256' }, {
    env,
    spawn: () => {
      spawned += 1
      return { status: 0, stdout: '', stderr: '' }
    }
  })
  assert.equal(spawned, 0)
  assert.equal(jsignConfigured(env), false)
})

test('REQUIRE_SIGNING / OKVEVO_REQUIRE_WIN_SIGN throw when unconfigured', async () => {
  const env = { REQUIRE_SIGNING: '1' }
  await assert.rejects(() => sign({ path: 'OkVevo.exe', hash: 'sha256' }, { env }), /JSIGN_STORETYPE/)
  const env2 = { OKVEVO_REQUIRE_WIN_SIGN: '1' }
  await assert.rejects(() => sign({ path: 'OkVevo.exe', hash: 'sha256' }, { env: env2 }), /JSIGN_STORETYPE/)
  assert.equal(signingRequired({ REQUIRE_SIGNING: '1' }), true)
})

test('skips MSIX/appx packages without invoking java', async () => {
  const env = {
    JSIGN_STORETYPE: 'GOOGLECLOUD',
    JSIGN_JAR: '/tmp/jsign-7.6.jar',
    JSIGN_KEYSTORE: 'projects/p/locations/global/keyRings/r',
    JSIGN_STOREPASS: 'token-must-not-appear'
  }
  let spawned = 0
  for (const file of ['OkVevo.msix', 'a.APPX', 'x.msixbundle', 'y.appxbundle']) {
    assert.equal(isPackageSkip(file), true)
    await sign({ path: file, hash: 'sha256' }, {
      env,
      spawn: () => {
        spawned += 1
        return { status: 0 }
      }
    })
  }
  assert.equal(spawned, 0)
})

test('non-sha256 hash is skipped (never dual-sign)', async () => {
  const env = {
    JSIGN_STORETYPE: 'GOOGLECLOUD',
    JSIGN_JAR: '/tmp/jsign-7.6.jar',
    JSIGN_KEYSTORE: 'projects/p/locations/global/keyRings/r',
    JSIGN_STOREPASS: 'token-must-not-appear'
  }
  assert.equal(hashIsSha256('sha1'), false)
  let spawned = 0
  await sign({ path: 'OkVevo.exe', hash: 'sha1' }, {
    env,
    spawn: () => {
      spawned += 1
      return { status: 0 }
    }
  })
  assert.equal(spawned, 0)
})

test('jsign argv uses env:JSIGN_STOREPASS and never the token', () => {
  const env = {
    JSIGN_STORETYPE: 'GOOGLECLOUD',
    JSIGN_JAR: path.join(here, 'sign-win.mjs'),
    JSIGN_KEYSTORE: 'projects/p/locations/global/keyRings/okvevo',
    JSIGN_STOREPASS: 'super-secret-token',
    JSIGN_CERTFILE: path.join(os.tmpdir(), 'okvevo-chain.pem')
  }
  const { cmd, args } = buildJsignArgv({ files: ['OkVevo.exe'], env })
  assert.equal(cmd, 'java')
  assert.ok(args.includes('env:JSIGN_STOREPASS'))
  assert.ok(!args.includes('super-secret-token'))
  assert.ok(args.includes('RFC3161'))
  assert.ok(args.includes(JSIGN_ALIAS))
  assert.equal(args[args.indexOf('--storepass') + 1], 'env:JSIGN_STOREPASS')
})

test('jsign non-zero exit throws', async () => {
  const env = {
    JSIGN_STORETYPE: 'GOOGLECLOUD',
    JSIGN_JAR: path.join(here, 'sign-win.mjs'),
    JSIGN_KEYSTORE: 'projects/p/locations/global/keyRings/okvevo',
    JSIGN_STOREPASS: 'token',
    JSIGN_CERTFILE: path.join(os.tmpdir(), 'chain.pem')
  }
  await assert.rejects(
    () => sign({ path: 'OkVevo.exe', hash: 'sha256' }, {
      env,
      spawn: () => ({ status: 1, stderr: 'kms denied', stdout: '' })
    }),
    /jsign failed/
  )
})

test('hook does not import the orphan P12 helper', () => {
  const src = fs.readFileSync(path.join(here, 'sign-win.mjs'), 'utf8')
  assert.equal(src.includes("from './sign-windows.mjs'"), false)
})
