import electronUpdater from 'electron-updater'

import { channelPublicBase } from './channel-protocol'
import { WinStrategy, type WinStrategyDeps } from './win'

export interface WinClientDeps extends Omit<WinStrategyDeps, 'updater'> {
  feedBaseUrl: string
  log: (message: string) => void
}

export function createWinStrategy(deps: WinClientDeps): WinStrategy {
  const updater = new electronUpdater.NsisUpdater()

  updater.autoDownload = false
  updater.autoInstallOnAppQuit = false
  updater.autoRunAppAfterInstall = true
  updater.allowDowngrade = false
  updater.on('error', error => deps.log(`Windows updater: ${error.message}`))

  if (deps.feedBaseUrl) {
    const base = channelPublicBase(deps.feedBaseUrl)
    updater.setFeedURL({ provider: 'generic', url: `${base}/` })
  }

  return new WinStrategy({ ...deps, updater })
}
