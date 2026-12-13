import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P5.9 model menu chrome (Addendum 3 theme layer)', () => {
  it('model + effort menus carry scoped slots for CSS bridge (micro edit only)', () => {
    const pill = readFileSync(join(srcRoot, 'app/chat/composer/model-pill.tsx'), 'utf8')
    const effort = readFileSync(join(srcRoot, 'app/chat/composer/reasoning-pill.tsx'), 'utf8')
    expect(pill).toContain('okvevo-model-menu')
    expect(pill).toContain('data-slot="model-menu"')
    expect(effort).toContain('okvevo-model-menu')
    expect(effort).toContain('data-slot="model-menu-effort"')
  })

  it('okvevo.css remaps --ui-* globally and inside .okvevo-model-menu', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain('.okvevo-model-menu')
    expect(css).toContain('--ui-accent: var(--okvevo-accent)')
    expect(css).toContain('--ui-green: var(--okvevo-state-success)')
    expect(css).toContain('--chrome-action-hover: var(--okvevo-surface-hover)')
  })
})
