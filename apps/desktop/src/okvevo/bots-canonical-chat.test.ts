import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P6.4 canonical bot chat (Addendum 3 theme layer)', () => {
  it('okvevo.css themes bots-canonical-chat-empty and reuses thread viewport', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='bots-canonical-chat-empty']")
    expect(css).toContain("[data-slot='aui_thread-viewport']")
    expect(css).toContain('font: var(--okvevo-type-chat)')
    expect(css).toContain("[data-slot='composer-root']")
  })

  it('chat-empty exposes bots-canonical-chat-empty slot and 96px face', () => {
    const empty = readFileSync(join(srcRoot, 'plugins/hermes-bots/chat-empty.tsx'), 'utf8')
    expect(empty).toContain('data-slot="bots-canonical-chat-empty"')
    expect(empty).toContain('FACE_SIZE = 96')
    expect(empty).not.toContain('data-slot="bot_chat_empty"')
  })
})
