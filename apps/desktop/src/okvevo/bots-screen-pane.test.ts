import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P6.7 screen pane (Addendum 3 theme layer)', () => {
  it('okvevo.css themes bots-screen-pane, toolbar, hero, portal', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='bots-screen-pane']")
    expect(css).toContain("[data-slot='bots-screen-toolbar']")
    expect(css).toContain("[data-slot='bots-screen-hero']")
    expect(css).toContain("[data-slot='bots-screen-portal']")
    expect(css).toContain('border-radius: var(--okvevo-radius-lg)')
  })

  it('screen hosts expose bots-screen-* slots', () => {
    const pane = readFileSync(join(srcRoot, 'plugins/hermes-bots/screen-pane.tsx'), 'utf8')
    const hero = readFileSync(join(srcRoot, 'plugins/hermes-bots/screen-hero.tsx'), 'utf8')
    const portal = readFileSync(join(srcRoot, 'plugins/hermes-bots/screen-portal.tsx'), 'utf8')
    expect(pane).toContain('data-slot="bots-screen-pane"')
    expect(pane).toContain('data-slot="bots-screen-toolbar"')
    expect(hero).toContain('data-slot="bots-screen-hero"')
    expect(portal).toContain('data-slot="bots-screen-portal"')
  })
})
