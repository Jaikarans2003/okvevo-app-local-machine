import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P7.6 Command palette (Addendum 3 theme layer)', () => {
  it('okvevo.css themes command-palette surface, input, and rows', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='command-palette']")
    expect(css).toContain("[data-slot='command-palette'] [data-slot='command-item']")
    expect(css).toContain('var(--okvevo-radius-lg)')
    expect(css).toContain('var(--okvevo-surface-overlay)')
    expect(css).toContain('min-height: 32px')
  })

  it('palette shell and Command override expose theme hooks', () => {
    const palette = readFileSync(join(srcRoot, 'app/command-palette/index.tsx'), 'utf8')
    expect(palette).toContain('data-slot="command-palette"')
    expect(palette).toContain('CommandPalette')
    expect(palette).toContain('HUD_SURFACE')

    const command = readFileSync(join(here, 'overrides/components/ui/command.tsx'), 'utf8')
    expect(command).toContain('data-slot="command"')
    expect(command).toContain('--okvevo-radius-lg')
    expect(command).toContain('--okvevo-surface-overlay')
  })
})
