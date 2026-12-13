import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, test, vi } from 'vitest'
import notarize, {
  notarizeArtifact,
  redactCommandArgs,
  resolveNotaryAuth,
  runCommand
} from './notarize.mjs'

const submissionId = '00000000-0000-4000-8000-000000000001'

function fixture() {
  const root = mkdtempSync(path.join(os.tmpdir(), 'okvevo-notary-test-'))
  mkdirSync(path.join(root, 'OkVevo.app'))
  const key = path.join(root, 'api-key.p8')
  writeFileSync(key, 'test credential path only')
  return {
    root,
    key,
    context: {
      electronPlatformName: 'darwin',
      appOutDir: root,
      packager: { appInfo: { productFilename: 'OkVevo' } }
    },
    cleanup: () => rmSync(root, { recursive: true, force: true })
  }
}

test('Apple ID credential auth, precedence, and fail-closed missing credentials', () => {
  const f = fixture()
  try {
    const apiEnv = { APPLE_API_KEY: f.key, APPLE_API_KEY_ID: 'test-key', APPLE_API_ISSUER: 'test-issuer' }
    const appleIdEnv = {
      APPLE_ID: 'dev@okvevo.com',
      APPLE_APP_SPECIFIC_PASSWORD: 'xxxx-yyyy-zzzz-wwww',
      APPLE_TEAM_ID: 'Z6MM9GH677'
    }

    const fromAppleId = resolveNotaryAuth(appleIdEnv, vi.fn())
    expect(fromAppleId?.auth).toEqual([
      '--apple-id', 'dev@okvevo.com',
      '--password', 'xxxx-yyyy-zzzz-wwww',
      '--team-id', 'Z6MM9GH677'
    ])

    const fromApiOverAppleId = resolveNotaryAuth({ ...appleIdEnv, ...apiEnv }, vi.fn())
    expect(fromApiOverAppleId?.auth).toEqual([
      '--key', f.key, '--key-id', 'test-key', '--issuer', 'test-issuer'
    ])

    const fromProfileOverAll = resolveNotaryAuth(
      { ...appleIdEnv, ...apiEnv, APPLE_NOTARY_PROFILE: 'prof' },
      vi.fn()
    )
    expect(fromProfileOverAll?.auth).toEqual(['--keychain-profile', 'prof'])

    expect(resolveNotaryAuth({}, vi.fn())).toBeNull()
    expect(() => resolveNotaryAuth({ OKVEVO_REQUIRE_NOTARIZE: '1' }, vi.fn()))
      .toThrow(/APPLE_API_KEY.*APPLE_ID/)
  } finally {
    f.cleanup()
  }
})

test('runCommand redacts --password in thrown error messages', async () => {
  const secret = 'super-secret-app-password-1234'
  expect(redactCommandArgs(['notarytool', 'submit', '--password', secret, '--team-id', 'Z6MM9GH677']))
    .toEqual(['notarytool', 'submit', '--password', '[REDACTED]', '--team-id', 'Z6MM9GH677'])
  expect(redactCommandArgs([`--password=${secret}`])).toEqual(['--password=[REDACTED]'])

  const err = await runCommand(process.execPath, [
    '-e', 'process.stderr.write("boom"); process.exitCode = 1', '--password', secret
  ]).catch(e => e)
  expect(err).toBeInstanceOf(Error)
  expect(err.message).toContain('--password [REDACTED]')
  expect(err.message).not.toContain(secret)
})

test('notarize honors OKVEVO_NOTARIZE_TIMEOUT_MINUTES=60 with Apple ID credentials', async () => {
  const f = fixture()
  try {
    const calls = []
    const run = vi.fn(async (command, args) => {
      calls.push([command, ...args])
      if (command === 'ditto') writeFileSync(args.at(-1), 'archive fixture')
      if (args[0] === 'notarytool') return { stdout: JSON.stringify({ id: submissionId, status: 'Accepted' }) }
      return { stdout: '', stderr: '' }
    })
    await notarize(f.context, {
      run,
      sleep: async () => {},
      log: vi.fn(),
      now: () => 0,
      env: {
        APPLE_ID: 'dev@okvevo.com',
        APPLE_APP_SPECIFIC_PASSWORD: 'app-pw',
        APPLE_TEAM_ID: 'Z6MM9GH677',
        OKVEVO_NOTARIZE_TIMEOUT_MINUTES: '60'
      }
    })
    const submit = calls.find(c => c[1] === 'notarytool' && c[2] === 'submit')
    expect(submit).toEqual(expect.arrayContaining([
      '--wait', '--apple-id', 'dev@okvevo.com', '--password', 'app-pw', '--team-id', 'Z6MM9GH677',
      '--timeout', '3600s'
    ]))
  } finally {
    f.cleanup()
  }
})

test('notarizeArtifact signs DMG with --timestamp, notarizes, staples, and rebuilds blockmap', async () => {
  const f = fixture()
  try {
    const dmgPath = path.join(f.root, 'OkVevo-0.1.1-mac-arm64.dmg')
    writeFileSync(dmgPath, 'fake dmg bytes')
    const calls = []
    const run = vi.fn(async (command, args) => {
      calls.push([command, ...args])
      if (args[0] === 'notarytool') return { stdout: JSON.stringify({ id: submissionId, status: 'Accepted' }) }
      return { stdout: '', stderr: '' }
    })
    const log = vi.fn()
    const rebuildBlockMap = vi.fn(async (file, outFile) => {
      calls.push(['rebuildBlockMap', file, outFile])
      return { sha512: 'final-sha512', size: 98765, blockMapSize: 432 }
    })
    const event = {
      file: dmgPath,
      packager: { codeSigningInfo: { value: Promise.resolve({ keychainFile: '/tmp/ci.keychain' }) } },
      updateInfo: { sha512: 'stale', size: 1, blockMapSize: 1 }
    }
    const env = {
      APPLE_ID: 'dev@okvevo.com',
      APPLE_APP_SPECIFIC_PASSWORD: 'app-pw',
      APPLE_TEAM_ID: 'Z6MM9GH677',
      OKVEVO_REQUIRE_NOTARIZE: '1'
    }

    await notarizeArtifact(event, {
      run,
      env,
      sleep: async () => {},
      log,
      now: () => 0,
      platform: 'darwin',
      resolveIdentity: async () => ({ identity: 'ABCDEF1234567890ABCDEF1234567890ABCDEF12', keychain: '/tmp/ci.keychain' }),
      rebuildBlockMap
    })

    expect(calls.map(c => c[0])).toEqual(['codesign', 'xcrun', 'xcrun', 'rebuildBlockMap'])
    expect(calls[0]).toEqual([
      'codesign', '--force', '--sign', 'ABCDEF1234567890ABCDEF1234567890ABCDEF12',
      '--timestamp', '--keychain', '/tmp/ci.keychain', dmgPath
    ])
    expect(calls[1]).toEqual(expect.arrayContaining([
      'xcrun', 'notarytool', 'submit', dmgPath, '--wait',
      '--apple-id', 'dev@okvevo.com', '--password', 'app-pw', '--team-id', 'Z6MM9GH677',
      '--timeout', '3600s'
    ]))
    expect(calls[2]).toEqual(['xcrun', 'stapler', 'staple', '-v', dmgPath])
    expect(calls[3]).toEqual(['rebuildBlockMap', dmgPath, `${dmgPath}.blockmap`])
    expect(log).toHaveBeenCalledWith(`[notarize] DMG stapled: ${path.basename(dmgPath)}`)
    expect(event.updateInfo).toEqual({ sha512: 'final-sha512', size: 98765, blockMapSize: 432 })
  } finally {
    f.cleanup()
  }
})

test('notarizeArtifact skips cleanly on unsigned builds and non-DMG artifacts', async () => {
  const f = fixture()
  try {
    const dmgPath = path.join(f.root, 'OkVevo-0.1.1-mac-arm64.dmg')
    const zipPath = path.join(f.root, 'OkVevo-0.1.1-mac-arm64.zip')
    writeFileSync(dmgPath, 'fake dmg')
    writeFileSync(zipPath, 'fake zip')
    const run = vi.fn()
    const rebuildBlockMap = vi.fn()

    await notarizeArtifact({ file: zipPath, packager: {} }, {
      run, env: { APPLE_NOTARY_PROFILE: 'p' }, log: vi.fn(), platform: 'darwin', rebuildBlockMap
    })
    await notarizeArtifact({ file: dmgPath, packager: {} }, {
      run, env: {}, log: vi.fn(), platform: 'darwin', rebuildBlockMap
    })
    expect(run).not.toHaveBeenCalled()
    expect(rebuildBlockMap).not.toHaveBeenCalled()

    await expect(notarizeArtifact({ file: dmgPath, packager: {} }, {
      run,
      env: { APPLE_NOTARY_PROFILE: 'p', OKVEVO_REQUIRE_NOTARIZE: '1' },
      log: vi.fn(),
      platform: 'darwin',
      resolveIdentity: async () => ({ identity: null, keychain: null }),
      rebuildBlockMap
    })).rejects.toThrow(/no Developer ID Application identity/)
  } finally {
    f.cleanup()
  }
})
