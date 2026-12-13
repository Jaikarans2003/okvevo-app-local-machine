import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  TITLEBAR_FALLBACK_WINDOW_BUTTON_X,
  TITLEBAR_HEIGHT,
  titlebarButtonClass,
  titlebarHeaderBaseClass
} from './titlebar'

const here = dirname(fileURLToPath(import.meta.url))

describe('okvevo P5.4 titlebar chrome', () => {
  it('keeps Mac traffic-light fallback at 12pt and 34px band', () => {
    expect(TITLEBAR_FALLBACK_WINDOW_BUTTON_X).toBe(12)
    expect(TITLEBAR_HEIGHT).toBe(34)
  })

  it('titlebar button + panel header use OkVevo tokens', () => {
    expect(titlebarButtonClass).toContain('--okvevo-surface-hover')
    expect(titlebarButtonClass).toContain('--okvevo-text-tertiary')
    expect(titlebarHeaderBaseClass).toContain('--okvevo-surface-canvas')
    expect(titlebarHeaderBaseClass).toContain('--okvevo-line-subtle')
  })

  it('Windows/WSLg controls use OkVevo danger close (no hard-coded #c42b1c)', () => {
    const wslg = readFileSync(join(here, 'wslg-window-controls.tsx'), 'utf8')
    expect(wslg).toContain('--okvevo-state-danger')
    expect(wslg).toContain('--okvevo-surface-canvas')
    expect(wslg).not.toContain('#c42b1c')
    expect(wslg).not.toContain('text-muted-foreground')
  })

  it('Electron main still pins trafficLightPosition x=12', () => {
    const main = readFileSync(
      join(here, '../../../../../electron/main.ts'),
      'utf8'
    )

    expect(main).toMatch(/WINDOW_BUTTON_POSITION\s*=\s*\{\s*x:\s*12/)
  })
})
