import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P7.9 Other plugin surfaces (Kanban + Bots leftovers)', () => {
  it('okvevo.css themes kanban page, routines pane, and mcp-setup', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='kanban-page']")
    expect(css).toContain("[data-slot='kanban-board-switcher']")
    expect(css).toContain("[data-slot='kanban-statusbar-count']")
    expect(css).toContain("[data-slot='bots-routines']")
    expect(css).toContain("[data-slot='bots-mcp-setup']")
    expect(css).toContain('.kanban-arc--stale')
    expect(css).toContain('var(--okvevo-state-warning)')
    expect(css).toContain('var(--okvevo-surface-canvas)')
  })

  it('Kanban and Bots leftovers expose theme slots', () => {
    const board = readFileSync(join(srcRoot, 'plugins/kanban/board.tsx'), 'utf8')
    expect(board).toContain('data-slot="kanban-page"')

    const switcher = readFileSync(join(srcRoot, 'plugins/kanban/board-switcher.tsx'), 'utf8')
    expect(switcher).toContain('data-slot="kanban-board-switcher"')

    const plugin = readFileSync(join(srcRoot, 'plugins/kanban/plugin.tsx'), 'utf8')
    expect(plugin).toContain('data-slot="kanban-statusbar-count"')

    const cron = readFileSync(join(srcRoot, 'plugins/hermes-bots/cron.tsx'), 'utf8')
    expect(cron).toContain('data-slot="bots-routines"')

    const mcp = readFileSync(join(srcRoot, 'plugins/hermes-bots/mcp-setup.tsx'), 'utf8')
    expect(mcp).toContain('data-slot="bots-mcp-setup"')
    expect(mcp).not.toContain('data-slot="bots-pet"')
  })
})
