import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P6.3 create-bot dialog (Addendum 3 theme layer)', () => {
  it('okvevo.css shares picker chrome with bots-create-dialog', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')

    expect(css).toContain("[data-slot='bots-create-dialog']")
    expect(css).toContain("[data-slot='bots-bot-profile'],\n[data-slot='bots-create-dialog']")
    expect(css).toContain('--tw-ring-width: 2px')
    expect(css).toContain('width: 28px')
  })

  it('create dialog keeps compact max-w-md shell (preview size Upstream hook)', () => {
    const dialog = readFileSync(join(srcRoot, 'plugins/hermes-bots/create-dialog.tsx'), 'utf8')

    expect(dialog).toContain("'max-w-md'")
    // Needs Karan / Upstream: data-slot="bots-create-dialog" + BotFace size={80} (still 56).
    expect(dialog).toContain('size={56}')
  })
})
