import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P6.1 bots roster (Addendum 3 theme layer)', () => {
  it('okvevo.css styles bots-roster-pane and taller roster rows', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='bots-roster-pane']")
    expect(css).toContain("[data-slot='bots-roster'] [data-roster-key]")
    expect(css).toContain("[data-slot='bots-group-row']")
    expect(css).toContain('min-height: 56px')
    expect(css).toContain('--ui-row-active-background: var(--okvevo-surface-selected)')
    expect(css).toContain('background: var(--okvevo-surface-sunken)')
  })

  it('roster pane exposes bots-roster-pane slot; plugin width is 300px', () => {
    const pane = readFileSync(join(srcRoot, 'plugins/hermes-bots/roster-pane.tsx'), 'utf8')
    const plugin = readFileSync(join(srcRoot, 'plugins/hermes-bots/plugin.tsx'), 'utf8')
    expect(pane).toContain('data-slot="bots-roster-pane"')
    expect(plugin).toContain("width: '300px'")
  })

  it('bot rows keep data-roster-key for CSS targeting', () => {
    const row = readFileSync(join(srcRoot, 'plugins/hermes-bots/bot-row.tsx'), 'utf8')
    expect(row).toContain('data-roster-key={rosterKey}')
    expect(row).toContain('--ui-row-active-background')
  })
})
