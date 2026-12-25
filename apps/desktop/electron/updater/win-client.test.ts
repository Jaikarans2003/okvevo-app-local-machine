import { afterEach, describe, expect, it, vi } from 'vitest'

const { client } = vi.hoisted(() => ({
  client: {
    autoDownload: true,
    autoInstallOnAppQuit: true,
    autoRunAppAfterInstall: false,
    channel: '',
    allowPrerelease: true,
    allowDowngrade: true,
    on: vi.fn(),
    setFeedURL: vi.fn(),
    checkForUpdates: vi.fn(async () => null)
  }
}))

vi.mock('electron-updater', () => ({
  default: {
    NsisUpdater: class {
      constructor() {
        return client
      }
    },
    MacUpdater: class {
      constructor() {
        throw new Error('Windows must not use MacUpdater')
      }
    }
  }
}))

import { createWinStrategy } from './win-client'

afterEach((): void => {
  vi.clearAllMocks()
})

function deps(feedBaseUrl = ''): Parameters<typeof createWinStrategy>[0] {
  return {
    feedBaseUrl,
    appVersion: '1.0.83',
    log: vi.fn(),
    emitProgress: vi.fn(),
    beforeInstall: vi.fn(),
    onInstallFailure: vi.fn()
  }
}

describe('Windows NSIS client wiring', () => {
  it('reads latest.yml from the published feed and forbids implicit installs or downgrades', async () => {
    const strategy = createWinStrategy(deps('https://releases.okvevo.com/okvevo/staging'))
    expect(client.setFeedURL).toHaveBeenCalledWith({
      provider: 'generic',
      url: 'https://releases.okvevo.com/okvevo/staging/'
    })
    expect(client.autoDownload).toBe(false)
    expect(client.autoInstallOnAppQuit).toBe(false)
    expect(client.autoRunAppAfterInstall).toBe(true)
    expect(client.allowDowngrade).toBe(false)
    await expect(strategy.check()).rejects.toThrow('not active')
  })

  it('refuses a plain-http feed', () => {
    expect(() => createWinStrategy(deps('http://untrusted.example'))).toThrow('HTTPS')
  })
})
