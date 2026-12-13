import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P7.10 Empty / loading / error states sweep', () => {
  it('okvevo.css themes sidebar empties, panel empty, loader, and error card', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='sidebar-blank']")
    expect(css).toContain("[data-slot='sidebar-pinned-empty']")
    expect(css).toContain("[data-slot='sidebar-load-error']")
    expect(css).toContain("[data-slot='sidebar-session-skeletons']")
    expect(css).toContain("[data-slot='sidebar-storage-corrupt']")
    expect(css).toContain("[data-slot='panel-empty']")
    expect(css).toContain("[data-slot='page-loader']")
    expect(css).toContain("[data-slot='aui_error-card']")
    expect(css).toContain('var(--okvevo-state-danger)')
    expect(css).toContain('var(--okvevo-radius-sm)')
  })

  it('inventory empty/loading/error hosts expose OkVevo slots', () => {
    const section = readFileSync(join(srcRoot, 'app/chat/sidebar/section-states.tsx'), 'utf8')
    expect(section).toContain('data-slot="sidebar-blank"')
    expect(section).toContain('data-slot="sidebar-pinned-empty"')
    expect(section).toContain('data-slot="sidebar-load-error"')
    expect(section).toContain('data-slot="sidebar-session-skeletons"')
    expect(section).toContain('data-slot="sidebar-storage-corrupt"')
    expect(section).not.toMatch(/hermes sessions recover/i)
    expect(section).not.toMatch(/nousresearch\.com/i)

    const panel = readFileSync(join(here, 'overrides/app/overlays/panel.tsx'), 'utf8')
    expect(panel).toContain('data-slot="panel-empty"')

    const loader = readFileSync(join(srcRoot, 'components/page-loader.tsx'), 'utf8')
    expect(loader).toContain('data-slot="page-loader"')
    expect(loader).toContain('--okvevo-accent')

    const empty = readFileSync(join(here, 'overrides/components/ui/empty-state.tsx'), 'utf8')
    expect(empty).toContain('data-slot="empty-state"')
    const error = readFileSync(join(here, 'overrides/components/ui/error-state.tsx'), 'utf8')
    expect(error).toContain('data-slot="error-banner"')
    expect(error).toContain('data-slot="error-state"')
  })
})
