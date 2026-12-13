import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { menuMotionClass, menuSurfaceClass } from './menu'

const here = dirname(fileURLToPath(import.meta.url))

describe('okvevo P5.2 overlay primitives', () => {
  it('menu surface uses OkVevo overlay tokens', () => {
    expect(menuSurfaceClass).toContain('--okvevo-surface-overlay')
    expect(menuSurfaceClass).toContain('--okvevo-radius-lg')
    expect(menuMotionClass).toContain('zoom-in-95')
  })

  it('Tip delay is 500ms and tooltip bubble uses accent', () => {
    const tip = readFileSync(join(here, 'tooltip.tsx'), 'utf8')
    const css = readFileSync(join(here, 'tooltip.css'), 'utf8')
    expect(tip).toContain('const TIP_DELAY_MS = 500')
    expect(tip).toContain('--okvevo-accent')
    expect(css).toContain('--okvevo-radius-xs')
    expect(css).toContain('scale(0.96)')
  })

  it('Dialog overlay uses OkVevo scrim', () => {
    const dialog = readFileSync(join(here, 'dialog.tsx'), 'utf8')
    expect(dialog).toContain('--okvevo-scrim')
    expect(dialog).toContain('--okvevo-shadow-dialog')
    expect(dialog).not.toContain('shadow-nous')
  })
})
