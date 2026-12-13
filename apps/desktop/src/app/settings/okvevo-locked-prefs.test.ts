// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/build-channel', () => ({
  isByokChromeVisible: () => true
}))

vi.mock('./settings-ui-policy', async () => {
  const actual = await vi.importActual('./settings-ui-policy')

  return {
    ...(actual as Record<string, unknown>),
    applyLockedDesktopPrefs: vi.fn()
  }
})

import { HIDDEN_CONFIG_KEYS } from './settings-ui-policy'

describe('okvevo-locked-prefs advanced trim (G13)', () => {
  beforeEach(async () => {
    vi.resetModules()
    await import('./okvevo-locked-prefs')
  })

  it('keeps only terminal backend fields on Advanced', async () => {
    const { SECTIONS: sections } = await import('./constants')
    const { CONFIG_SUBPAGES: subpages } = await import('./config-subpages')
    const advanced = sections.find(section => section.id === 'advanced')!

    expect(advanced.keys).toEqual(['terminal.backend', 'terminal.timeout'])
    expect(subpages.advanced).toEqual([{ id: 'terminal', labelKey: 'advancedTerminal' }])
    expect(HIDDEN_CONFIG_KEYS.has('toolsets')).toBe(true)
    expect(HIDDEN_CONFIG_KEYS.has('agent.tool_use_enforcement')).toBe(true)
  })
})
