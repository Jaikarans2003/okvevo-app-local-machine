import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P6.5 group chat (Addendum 3 theme layer)', () => {
  it('okvevo.css themes bots-group-chat, details 290, avatar stack, room composer', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')

    expect(css).toContain("[data-slot='bots-group-chat']")
    expect(css).toContain("[data-slot='bots-group-details']")
    expect(css).toContain('width: 290px')
    expect(css).toContain('[data-avatar-stack] > span')
    expect(css).toContain("[data-slot='room-composer-surface']")
    expect(css).toContain("[data-slot='bots-group-header']")
    expect(css).toContain("[data-slot='bots-group-row']")
  })

  it('workspace, legacy view, row, and details expose group slots', () => {
    const workspace = readFileSync(join(srcRoot, 'plugins/hermes-bots/canonical-group-workspace.tsx'), 'utf8')
    const legacy = readFileSync(join(srcRoot, 'plugins/hermes-bots/group-chat-view.tsx'), 'utf8')
    const row = readFileSync(join(srcRoot, 'plugins/hermes-bots/canonical-group-row.tsx'), 'utf8')
    const details = readFileSync(join(srcRoot, 'plugins/hermes-bots/canonical-group-details.tsx'), 'utf8')

    expect(workspace).toContain('data-slot="bots-group-chat"')
    expect(legacy).toContain('data-slot="bots-group-chat"')
    expect(row).toContain('data-slot="bots-group-row"')
    expect(details).toContain('data-slot="bots-group-details"')
    // Needs Karan / Upstream: group-room-ui data-slot="bots-group-header"
  })
})
