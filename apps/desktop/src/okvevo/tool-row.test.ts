import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P8.1 Tool-call row (Addendum 3 theme layer)', () => {
  it('okvevo.css themes tool-block scaffold, open radius, and error-only danger', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='tool-block']")
    expect(css).toContain("[data-slot='tool-block'][data-tool-open]")
    expect(css).toContain("[data-slot='tool-block'][data-tool-status='error']")
    expect(css).toContain('min-height: 28px')
    expect(css).toContain('var(--okvevo-radius-xs)')
    expect(css).toContain('var(--okvevo-surface-raised)')
    expect(css).toContain('--conversation-scaffold-text: var(--okvevo-text-secondary)')
  })

  it('fallback tool row uses OkVevo status tokens and status attrs', () => {
    const fallback = readFileSync(join(srcRoot, 'components/assistant-ui/tool/fallback.tsx'), 'utf8')
    expect(fallback).toContain('data-slot="tool-block"')
    expect(fallback).toContain('data-tool-row')
    expect(fallback).toContain('data-tool-status=')
    expect(fallback).toContain('data-tool-pending=')
    expect(fallback).toContain('--okvevo-state-danger')
    expect(fallback).toContain('--okvevo-state-warning')
    expect(fallback).toContain('--okvevo-state-success')
    expect(fallback).toContain('ToolIcon')
    expect(fallback).toContain('GlyphSpinner')
    expect(fallback).toContain('view.durationLabel')
    expect(fallback).toContain('view.title')
    expect(fallback).not.toContain('text-emerald-600')
    expect(fallback).not.toContain('text-rose-600')
    expect(fallback).not.toContain('text-amber-600')
    expect(fallback).not.toContain('text-destructive')
  })
})
