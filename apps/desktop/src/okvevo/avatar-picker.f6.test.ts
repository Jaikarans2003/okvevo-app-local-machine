import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { OBA_COLOR_HEX, OBA_COLOR_SWATCHES } from './oba-face'

describe('F6 avatar colours', () => {
  it('ships exactly 9 swatches in the signed-off order', () => {
    expect(OBA_COLOR_SWATCHES.map(s => s.hex)).toEqual([
      '#ff6d1f',
      '#e4ddd8',
      '#2b2b2b',
      '#2c5a55',
      '#a8422f',
      '#c9962e',
      '#5c6d4a',
      '#6b4a35',
      '#4a5a63'
    ])
    expect(OBA_COLOR_HEX).toEqual(OBA_COLOR_SWATCHES.map(s => s.hex))
    expect(OBA_COLOR_SWATCHES.map(s => s.name)).toEqual([
      'Orange',
      'Off-white',
      'Dark charcoal grey',
      'Teal',
      'Rust',
      'Ochre',
      'Olive',
      'Brown',
      'Slate'
    ])
  })

  it('uses brand tokens for the first three colours', () => {
    // --okvevo-accent, --okvevo-text-primary, --okvevo-surface-canvas
    expect(OBA_COLOR_SWATCHES[0]).toEqual({ name: 'Orange', hex: '#ff6d1f' })
    expect(OBA_COLOR_SWATCHES[1]).toEqual({ name: 'Off-white', hex: '#e4ddd8' })
    expect(OBA_COLOR_SWATCHES[2]).toEqual({ name: 'Dark charcoal grey', hex: '#2b2b2b' })
  })

  it('picker is an APG radiogroup with no free color input', () => {
    const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'avatar-picker.tsx'), 'utf8')
    expect(src).not.toMatch(/type=["']color["']/)
    expect(src).toContain('role="radiogroup"')
    expect(src).toContain('OBA_COLOR_SWATCHES')
    expect(src).toContain('name="oba-color"')
  })

  it('reports WCAG 1.4.11 contrast for Off-white and Charcoal on raised tile', () => {
    // Tile bg --okvevo-surface-raised #333333
    const raised = { r: 0x33, g: 0x33, b: 0x33 }

    const contrast = (hex: string) => {
      const n = Number.parseInt(hex.slice(1), 16)
      const rgb = { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }

      const lin = (c: number) => {
        const s = c / 255

        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      }

      const L = (c: { r: number; g: number; b: number }) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
      const a = L(rgb)
      const b = L(raised)
      const lighter = Math.max(a, b)
      const darker = Math.min(a, b)

      return (lighter + 0.05) / (darker + 0.05)
    }

    const offWhite = contrast('#e4ddd8')
    const charcoal = contrast('#2b2b2b')
    // Off-white on raised must clear 3:1; charcoal on raised is known-fail — report only.
    expect(offWhite).toBeGreaterThanOrEqual(3)
    expect(charcoal).toBeLessThan(3)
  })
})
