import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P6.6 bot DMs (Addendum 3 — data distinction, same layout)', () => {
  it('okvevo.css themes DM preview on roster rows', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain('[data-roster-key][data-bot-dm] [data-bot-dm-preview]')
    expect(css).toContain('font: var(--okvevo-type-caption)')
    expect(css).toContain("[data-slot='bots-canonical-chat-empty']")
    expect(css).toContain("[data-slot='bots-roster']")
  })

  it('bot-row marks bot-to-bot DM previews without a separate layout shell', () => {
    const row = readFileSync(join(srcRoot, 'plugins/hermes-bots/bot-row.tsx'), 'utf8')
    expect(row).toContain('data-bot-dm={fromBot || undefined}')
    expect(row).toContain('data-bot-dm-preview={fromBot || undefined}')
    expect(row).toContain('A2A_PREFIX_RE')
    expect(row).toContain('previewKind')
  })
})
