import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P7.1 Capabilities (Addendum 3 theme layer)', () => {
  it('okvevo.css themes capabilities-page and catalog cards', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='capabilities-page']")
    expect(css).toContain("[data-slot='capabilities-connectors']")
    expect(css).toContain("[data-slot='capabilities-skills']")
    expect(css).toContain("[data-slot='capabilities-plugins']")
    expect(css).toContain("[data-slot='capabilities-toolsets']")
    expect(css).toContain('--ui-chat-bubble-background: var(--okvevo-surface-raised)')
    expect(css).toContain('border-radius: var(--okvevo-radius-lg)')
    expect(css).toContain('font-size: 1.25rem')
  })

  it('Capabilities shell and tabs expose slots (MCP lives under connectors)', () => {
    const index = readFileSync(join(srcRoot, 'app/capabilities/index.tsx'), 'utf8')
    expect(index).toContain('data-slot="capabilities-page"')
    expect(index).toContain('data-capabilities-tab={mode}')
    expect(index).toContain("'skills', 'plugins', 'connectors', 'toolsets'")

    const skills = readFileSync(join(srcRoot, 'app/capabilities/skills/skills-tab.tsx'), 'utf8')
    expect(skills).toContain('data-slot="capabilities-skills"')

    const plugins = readFileSync(join(srcRoot, 'app/capabilities/plugins/plugins-tab.tsx'), 'utf8')
    expect(plugins).toContain('data-slot="capabilities-plugins"')

    const connectors = readFileSync(join(srcRoot, 'app/capabilities/connectors/connectors-tab.tsx'), 'utf8')
    expect(connectors).toContain('data-slot="capabilities-connectors"')
    expect(connectors).toContain('useMcpServers')

    const toolsets = readFileSync(join(srcRoot, 'app/capabilities/toolsets/toolsets-tab.tsx'), 'utf8')
    expect(toolsets).toContain('data-slot="capabilities-toolsets"')
  })
})
