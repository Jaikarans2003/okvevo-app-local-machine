import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { OKVEVO_STATUSBAR_HIDDEN } from '@/app/settings/settings-ui-policy'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P5.10 statusbar chrome (Addendum 3 theme layer)', () => {
  it('StatusbarControls keeps data-slot=statusbar for CSS bridge', () => {
    const src = readFileSync(join(srcRoot, 'app/shell/statusbar-controls.tsx'), 'utf8')
    expect(src).toContain('data-slot="statusbar"')
  })

  it('okvevo.css bridges statusbar --ui-* tokens', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='statusbar']")
    expect(css).toContain('.okvevo-statusbar-menu')
    expect(css).toContain('--chrome-action-hover: var(--okvevo-surface-hover)')
  })

  it('G3/F2 CSS drops separators only (chip filter is locked prefs)', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toMatch(/\[data-slot='statusbar'\] hr/)
    expect(css).not.toMatch(/\[data-slot='statusbar'\] > div > \*\s*\{[^}]*display:\s*none/s)
  })

  it('F2 locks footer to approval-mode + version only (hides gateway-health and workspace-cwd)', () => {
    expect(OKVEVO_STATUSBAR_HIDDEN).toContain('gateway-health')
    expect(OKVEVO_STATUSBAR_HIDDEN).toContain('workspace-cwd')
    expect(OKVEVO_STATUSBAR_HIDDEN).not.toContain('approval-mode')
    expect(OKVEVO_STATUSBAR_HIDDEN).not.toContain('version-client')
  })
})
