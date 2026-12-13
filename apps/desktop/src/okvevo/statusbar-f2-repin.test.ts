// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/build-channel', () => ({
  isByokChromeVisible: () => false,
  helperWindowSkipsZoom: () => true
}))

describe('F2 statusbar product pin survives sync prune', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.resetModules()
  })

  it('re-pins gateway-health + workspace-cwd when hidden set drifts to Hermes defaults', async () => {
    await import('@/app/settings/okvevo-locked-prefs')
    const { $statusbarHiddenIds, STATUSBAR_HIDDEN_BY_DEFAULT } = await import('@/store/statusbar-prefs')
    const { OKVEVO_STATUSBAR_HIDDEN } = await import('@/app/settings/settings-ui-policy')

    expect($statusbarHiddenIds.get()).toEqual([...OKVEVO_STATUSBAR_HIDDEN])
    expect($statusbarHiddenIds.get()).toContain('gateway-health')
    expect($statusbarHiddenIds.get()).toContain('workspace-cwd')

    // Simulate ui-preferences prune restoring Hermes defaults (no gateway-health).
    $statusbarHiddenIds.set([...STATUSBAR_HIDDEN_BY_DEFAULT])
    await new Promise<void>(resolve => queueMicrotask(resolve))

    expect($statusbarHiddenIds.get()).toEqual([...OKVEVO_STATUSBAR_HIDDEN])
    expect(STATUSBAR_HIDDEN_BY_DEFAULT).not.toContain('gateway-health')
    expect(window.localStorage.getItem('hermes.desktop.statusbarHidden.v2')).toContain('gateway-health')
  })
})
