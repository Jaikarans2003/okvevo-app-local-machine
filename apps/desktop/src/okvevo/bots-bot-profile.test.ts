import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P6.2 bot profile (Addendum 3 theme layer)', () => {
  it('okvevo.css styles bots-bot-profile shape ring and swatches', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='bots-bot-profile']")
    expect(css).toContain("[data-slot='bots-create-dialog']")
    expect(css).toContain('--tw-ring-width: 2px')
    expect(css).toContain('width: 28px')
    expect(css).toContain('background: var(--okvevo-surface-sunken)')
  })

  it('edit profile dialog exposes bots-bot-profile slot and DESIGN card width', () => {
    const dialog = readFileSync(join(srcRoot, 'plugins/hermes-bots/edit-profile-dialog.tsx'), 'utf8')
    expect(dialog).toContain('data-slot="bots-bot-profile"')
    expect(dialog).toContain("'max-w-md'")
    expect(dialog).toContain('size={64}')
  })
})
