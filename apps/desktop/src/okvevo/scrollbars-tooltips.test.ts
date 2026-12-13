import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))

describe('P7.8 Scrollbars and tooltips (DESIGN §8)', () => {
  it('okvevo.css remaps scrollbar thumb and 10px/6px geometry', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain('--dt-scrollbar-thumb: var(--okvevo-text-primary)')
    expect(css).toContain('width: 10px')
    expect(css).toContain('border: 2px solid transparent')
    expect(css).toContain('var(--okvevo-text-primary) 18%')
    expect(css).toContain('var(--okvevo-text-primary) 30%')
    expect(css).toContain("[data-slot='tooltip-content'].tooltip-bubble")
    expect(css).toContain('font-size: 0.75rem')
    expect(css).toContain('padding: 6px 8px')
  })

  it('Tip override keeps 500ms/300ms and accent bubble', () => {
    const tip = readFileSync(join(here, 'overrides/components/ui/tooltip.tsx'), 'utf8')
    expect(tip).toContain('const TIP_DELAY_MS = 500')
    expect(tip).toContain('const TIP_SKIP_DELAY_MS = 300')
    expect(tip).toContain('--okvevo-accent')
    expect(tip).toContain('--okvevo-text-on-accent')
    expect(tip).toContain('text-[0.75rem]')
    expect(tip).toContain('data-slot="tooltip-content"')

    const tipCss = readFileSync(join(here, 'overrides/components/ui/tooltip.css'), 'utf8')
    expect(tipCss).toContain('var(--okvevo-radius-xs)')
    expect(tipCss).toContain('scale(0.96)')
    expect(tipCss).toContain('var(--okvevo-dur-fast)')
  })
})
