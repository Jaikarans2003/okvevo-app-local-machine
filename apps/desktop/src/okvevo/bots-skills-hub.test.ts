import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P6.8 skills hub (Addendum 3 theme layer)', () => {
  it('okvevo.css themes bots-skills-hub and iframe frame', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='bots-skills-hub']")
    expect(css).toContain("[data-slot='bots-skills-hub-frame']")
    expect(css).toContain('border-radius: var(--okvevo-radius-sm)')
    expect(css).toContain('background: var(--okvevo-surface-sunken)')
  })

  it('skills-hub exposes slots and loads OkVevo host, not Nous', () => {
    const hub = readFileSync(join(srcRoot, 'plugins/hermes-bots/skills-hub.tsx'), 'utf8')
    expect(hub).toContain('data-slot="bots-skills-hub"')
    expect(hub).toContain('data-slot="bots-skills-hub-frame"')
    expect(hub).toContain("HUB_ORIGIN = 'https://www.okvevo.com'")
    expect(hub).toContain("FALLBACK_HUB_ORIGIN = 'https://www.okvevo.com'")
    expect(hub).not.toMatch(/HUB_ORIGIN\s*=\s*'[^']*nousresearch/)
    expect(hub).not.toContain('borderRadius: 8')
  })
})
