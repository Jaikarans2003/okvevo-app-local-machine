import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'okvevo.css'), 'utf8')

describe('okvevo.css v4 polish', () => {
  it('G3/F2 drops statusbar separators (chips via locked prefs)', () => {
    expect(css).toMatch(/\[data-slot='statusbar'\] hr/)
    expect(css).not.toMatch(/\[data-slot='statusbar'\] > div > \*\s*\{[^}]*display:\s*none/s)
  })

  it('G4 exposes pane minimise chevrons and chat floor clearance', () => {
    expect(css).toContain('[data-tree-group] button[aria-label]')
    expect(css).toContain('opacity: 1 !important')
    expect(css).toContain("[data-pane-split]:has([data-session-anchor='workspace'])")
    expect(css).toContain('min-height: 64px')
  })

  it('B pins composer radius and max-height var', () => {
    expect(css).toMatch(/\[data-slot='composer-root'\][^{]*\{[^}]*border-radius:\s*22px/s)
    expect(css).toContain('--composer-input-max-height: min(50vh, 24rem)')
  })

  it('G5 elevates capabilities/messaging/artifacts like workspace card', () => {
    expect(css).toContain("[data-slot='messaging-page']")
    expect(css).toContain("[data-slot='artifacts-page']")
    expect(css).toMatch(/box-shadow:\s*var\(--okvevo-shadow-overlay\)/)
  })

  it('G10 restyles sidebar label dither glyphs', () => {
    expect(css).toContain('border-radius: 50%')
    expect(css).toContain('background-image: none !important')
  })

  it('G11 hides About version rows after company + version', () => {
    expect(css).toContain('#setting-field-about\\\\.updates ~ dl.grid > div:nth-child(n + 3)')
    expect(css).toContain("[data-slot='dialog-content'] dl.grid.rounded-lg.border > div:nth-child(n + 3)")
  })

  it('F1 exempts terminal from G1 opaque fill and forces Files/Terminal/Scheduled chevrons', () => {
    expect(css).toContain(":not(:has([data-tree-tab='terminal']))")
    expect(css).toContain(":has([data-tree-tab='files']) [data-zone-tabstrip] button[aria-label]")
    expect(css).toContain(":has([data-tree-tab='hermes-bots:routines']) [data-zone-tabstrip] button[aria-label]")
    expect(css).toContain("[data-zone-tabstrip] button.grid.size-5[aria-label]")
    expect(css).toContain("button[aria-label='Minimize']")
  })

  it('Files|Terminal tabstrip stays horizontal side-by-side', () => {
    expect(css).toContain("[data-tree-tab='files']):has([data-tree-tab='terminal'])")
    expect(css).toContain('flex-direction: row !important')
    expect(css).toContain('writing-mode: horizontal-tb !important')
  })

  it('F3 clears Capabilities header strip chrome', () => {
    expect(css).toContain("[data-slot='capabilities-page'] > .shrink-0")
    expect(css).toContain('border-bottom-color: transparent !important')
  })

  it('A2 Capabilities tab insets use fixed window centering + live titlebar vars', () => {
    expect(css).toContain("[data-slot='capabilities-page'] [data-tour='page-tabs']")
    expect(css).toContain('position: fixed')
    expect(css).toContain('left: 50%')
    expect(css).toContain('--titlebar-controls-left')
    expect(css).toContain('--titlebar-controls-width')
    expect(css).toContain('--titlebar-tools-right')
    expect(css).toContain('--titlebar-tools-width')
    expect(css).toContain('-webkit-app-region: drag')
    expect(css).toContain('-webkit-app-region: no-drag')
  })

  it('F8 anchors titlebar cluster into the card when supported', () => {
    expect(css).toContain('@supports (anchor-name: --okvevo-card)')
    expect(css).toContain('anchor-name: --okvevo-card')
    expect(css).toContain("[data-titlebar-cluster='right']")
    expect(css).toContain('position-anchor: --okvevo-card')
    expect(css).toContain('left: auto !important')
    expect(css).toContain('calc(anchor(right) + 14px)')
    expect(css).not.toContain('calc(anchor(right) - 14px)')
    expect(css).toContain('padding-top: 0.75rem !important')
  })

  it('polish2b hides artifact paths and page ghost panel header', () => {
    expect(css).toContain("[data-tour='artifact-card']")
    expect(css).toContain('.group\\/location')
    expect(css).toContain('[data-panel-header]')
    expect(css).toContain("[data-slot='capabilities-page']")
  })

  it('polish2 hides duplicate create-bot preview and Command Center', () => {
    expect(css).toContain("[data-slot='okvevo-avatar-picker']")
    expect(css).toContain("button[title='Open Command Center']")
  })
})
