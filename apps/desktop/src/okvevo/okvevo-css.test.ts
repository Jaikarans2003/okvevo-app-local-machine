import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
const main = readFileSync(join(here, '../main.tsx'), 'utf8')

describe('okvevo.css', () => {
  it('defines the DESIGN accent and surface tokens', () => {
    expect(css).toContain('--okvevo-accent: #ff6d1f')
    expect(css).toContain('--okvevo-surface-canvas: #2b2b2b')
    expect(css).toContain('--okvevo-radius-lg: 16px')
  })

  it('bundles Ubuntu @font-face from local woff2', () => {
    expect(css).toContain("font-family: 'Ubuntu'")
    expect(css).toContain("font-family: 'Ubuntu Mono'")
    expect(css).toContain("url('./fonts/Ubuntu-Regular.woff2')")
    expect(css).toContain("url('./fonts/UbuntuMono-Regular.woff2')")
    expect(css).toContain('--okvevo-font-sans: \'Ubuntu\'')
  })

  it('overrides rendered stacks away from Collapse / JetBrains / system UI', () => {
    expect(css).toContain('--dt-font-sans: var(--okvevo-font-sans-stack)')
    expect(css).toContain('--dt-font-mono: var(--okvevo-font-mono-stack)')
    expect(css).toMatch(/\.wordmark\s*\{[^}]*okvevo-font-sans-stack/s)
    expect(css).not.toMatch(/\.wordmark\s*\{[^}]*Collapse/s)
  })

  it('is imported in main.tsx immediately after styles.css', () => {
    const styles = main.indexOf("import './styles.css'")
    const okvevo = main.indexOf("import './okvevo/okvevo.css'")
    expect(styles).toBeGreaterThanOrEqual(0)
    expect(okvevo).toBeGreaterThan(styles)
    const between = main.slice(styles + "import './styles.css'".length, okvevo)
    expect(between).not.toMatch(/\bimport\b/)
  })

  it('pins composer-root shell tokens and v4 radius / max-height', () => {
    expect(css).toContain("[data-slot='composer-root']")
    expect(css).toContain('--okvevo-shell-radius: var(--okvevo-radius-lg)')
    expect(css).toContain('--composer-fill: color-mix(in srgb, var(--okvevo-surface-raised)')
    expect(css).toContain('--composer-input-max-height: min(50vh, 24rem)')
    expect(css).toMatch(/\[data-slot='composer-root'\][^{]*\{[^}]*border-radius:\s*22px/s)
  })

  it('pins message list type-chat / turn gap and user bubble raw radius-lg', () => {
    expect(css).toContain("[data-slot='aui_thread-viewport']")
    expect(css).toContain('--conversation-text-base-size: 0.9375rem')
    expect(css).toContain('--conversation-turn-gap: 1rem')
    expect(css).toContain('--composer-width: 45rem')
    expect(css).toContain('.composer-human-message.standalone-glass')
    expect(css).toMatch(/\.composer-human-message\.standalone-glass\s*\{[^}]*--okvevo-shell-radius:\s*var\(--okvevo-radius-lg\)/s)
  })

  it('restyles intro splash with website accent (not #ff6f20)', () => {
    expect(css).toContain('.intro-splash-name')
    expect(css).toContain('.intro-splash-caret')
    expect(css).toContain('var(--okvevo-accent)')
    expect(css).toContain('var(--okvevo-accent-warm)')
    expect(css).toContain('var(--okvevo-text-bright)')
    expect(css).toContain('--okvevo-accent-warm: #ffd36a')
    expect(css).toContain('--okvevo-text-bright: #ffffff')
    expect(css).not.toMatch(/\.intro-splash-name\s*\{[^}]*#ffd36a/s)
    expect(css).not.toMatch(/\.intro-splash-rest\s*\{[^}]*#ffffff/s)
    expect(css).not.toMatch(/\.intro-splash-caret\s*\{[^}]*#ff6f20/s)
  })

  it('bridges model-menu catalog --ui-* to OkVevo tokens', () => {
    expect(css).toContain('.okvevo-model-menu')
    expect(css).toContain("[data-slot='model-menu']")
    expect(css).toContain('--ui-accent: var(--okvevo-accent)')
  })

  it('bridges statusbar --ui-* / chrome tokens', () => {
    expect(css).toContain("[data-slot='statusbar']")
    expect(css).toContain('.okvevo-statusbar-menu')
  })

  it('glass-guard: does not overpaint sidebar surface opaque under hermes-glass', () => {
    expect(css).toContain(':root[data-hermes-glass]')
    expect(css).toMatch(
      /:root\[data-hermes-glass\]\s*\{[^}]*--ui-sidebar-surface-background:\s*transparent/s
    )
    expect(css).toMatch(
      /:root\[data-hermes-glass\]\s+\[data-slot='bots-roster-pane'\]\s*\{[^}]*background:\s*transparent/s
    )
  })
})

