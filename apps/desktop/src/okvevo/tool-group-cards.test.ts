import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P8.2 Tool grouping + TOOL_CARDS (Addendum 3 theme layer)', () => {
  it('okvevo.css themes tool-run header, ticker, and tool-card chrome', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("--okvevo-text-muted:")
    expect(css).toContain("[data-slot='tool-block'][data-tool-group]")
    expect(css).toContain("[data-slot='tool-run-header']")
    expect(css).toContain("[data-slot='tool-ticker']")
    expect(css).toContain("[data-slot='tool-card']")
    expect(css).toContain("[data-tool-card='delegate_task']")
    expect(css).toContain("[data-tool-card='image_generate']")
    expect(css).toContain('var(--okvevo-radius-lg)')
    expect(css).toContain('--ui-widget-surface-background: var(--okvevo-surface-raised)')
  })

  it('ToolGroupSlot host keeps group attrs; header and ticker get slots', () => {
    const fallback = readFileSync(join(srcRoot, 'components/assistant-ui/tool/fallback.tsx'), 'utf8')
    expect(fallback).toContain('data-tool-group=""')
    expect(fallback).toContain('data-slot="tool-run-header"')
    expect(fallback).toContain('data-tool-live=')
    expect(fallback).toContain('ToolRunTicker')

    const ticker = readFileSync(join(srcRoot, 'components/assistant-ui/tool/run-ticker.tsx'), 'utf8')
    expect(ticker).toContain('data-slot="tool-ticker"')
  })

  it('TOOL_CARDS roots mark data-tool-card; status colors use OkVevo state tokens', () => {
    const messageParts = readFileSync(
      join(srcRoot, 'components/assistant-ui/thread/message-parts.tsx'),
      'utf8'
    )
    expect(messageParts).toContain('TOOL_CARDS')
    expect(messageParts).toContain('data-tool-card="image_generate"')

    const clarify = readFileSync(join(srcRoot, 'components/assistant-ui/clarify/core/shell.tsx'), 'utf8')
    expect(clarify).toContain('data-tool-card="clarify"')

    const delegate = readFileSync(join(srcRoot, 'components/assistant-ui/tool/delegate.tsx'), 'utf8')
    expect(delegate).toContain('data-tool-card="delegate_task"')
    expect(delegate).toContain('--okvevo-state-danger')
    expect(delegate).toContain('--okvevo-state-success')
    expect(delegate).not.toContain('text-emerald-600')
    expect(delegate).not.toContain('text-destructive')

    const catalog = readFileSync(
      join(srcRoot, 'components/assistant-ui/catalog-install-tool.tsx'),
      'utf8'
    )
    expect(catalog).toContain('data-tool-card="manage_catalog"')
    expect(catalog).toContain('--okvevo-state-success')
    expect(catalog).toContain('--okvevo-state-danger')
    expect(catalog).not.toContain('text-emerald-600')
    expect(catalog).not.toContain('text-destructive')

    const theme = readFileSync(
      join(srcRoot, 'components/assistant-ui/theme-picker/theme-tool.tsx'),
      'utf8'
    )
    expect(theme).toContain('data-tool-card="set_theme"')

    const setup = readFileSync(
      join(srcRoot, 'components/assistant-ui/setup-beat/setup-beat-tool.tsx'),
      'utf8'
    )
    expect(setup).toContain('data-tool-card="setup_beat"')

    const mcp = readFileSync(join(srcRoot, 'components/assistant-ui/mcp-setup-tool.tsx'), 'utf8')
    expect(mcp).toContain('data-tool-card="manage_connections"')

    const connector = readFileSync(join(srcRoot, 'components/assistant-ui/connector-tool.tsx'), 'utf8')
    expect(connector).toContain('data-tool-card="manage_connections"')
  })
})
