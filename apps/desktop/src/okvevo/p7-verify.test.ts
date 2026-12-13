import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')
const css = readFileSync(join(here, 'okvevo.css'), 'utf8')

/** Inventory-facing P7 theme slots (FEATURE-INVENTORY + P7.1–P7.10). */
const P7_SLOTS = [
  'capabilities-page',
  'capabilities-skills',
  'capabilities-plugins',
  'capabilities-connectors',
  'capabilities-toolsets',
  'settings-page',
  'settings-billing',
  'sign-in-notice',
  'boot-connecting',
  'install-overlay',
  'onboarding-overlay',
  'boot-failure',
  'command-palette',
  'notification-stack',
  'toast',
  'tooltip-content',
  'kanban-page',
  'kanban-board-switcher',
  'kanban-statusbar-count',
  'bots-routines',
  'bots-mcp-setup',
  'sidebar-blank',
  'sidebar-pinned-empty',
  'sidebar-load-error',
  'sidebar-session-skeletons',
  'sidebar-storage-corrupt',
  'panel-empty',
  'page-loader',
  'empty-state',
  'error-state',
  'error-banner',
  'aui_error-card'
] as const

describe('P7.11 Verify — inventory slots stay wired', () => {
  it('okvevo.css themes every P7 inventory slot', () => {
    for (const slot of P7_SLOTS) {
      expect(css, slot).toContain(`[data-slot='${slot}']`)
    }
    expect(css).toContain('--dt-scrollbar-thumb: var(--okvevo-text-primary)')
    expect(css).toContain("data-sign-in-dialog")
  })

  it('P7 host files still expose the theme slots', () => {
    const hosts: Array<[string, string]> = [
      ['app/capabilities/index.tsx', 'capabilities-page'],
      ['app/settings/index.tsx', 'settings-page'],
      ['components/free-tier/notice-strip.tsx', 'sign-in-notice'],
      ['components/gateway-connecting-overlay.tsx', 'boot-connecting'],
      ['components/desktop-install-overlay.tsx', 'install-overlay'],
      ['components/onboarding/index.tsx', 'onboarding-overlay'],
      ['components/boot-failure-overlay.tsx', 'boot-failure'],
      ['app/command-palette/index.tsx', 'command-palette'],
      ['components/notifications.tsx', 'notification-stack'],
      ['plugins/kanban/board.tsx', 'kanban-page'],
      ['plugins/hermes-bots/cron.tsx', 'bots-routines'],
      ['plugins/hermes-bots/mcp-setup.tsx', 'bots-mcp-setup'],
      ['app/chat/sidebar/section-states.tsx', 'sidebar-blank'],
      ['components/page-loader.tsx', 'page-loader'],
      ['okvevo/overrides/app/overlays/panel.tsx', 'panel-empty'],
      ['okvevo/overrides/components/ui/empty-state.tsx', 'empty-state'],
      ['okvevo/overrides/components/ui/error-state.tsx', 'error-state'],
      ['components/assistant-ui/thread/assistant-message.tsx', 'aui_error-card']
    ]

    for (const [rel, slot] of hosts) {
      const src = readFileSync(join(srcRoot, rel), 'utf8')
      expect(src, rel).toContain(`data-slot="${slot}"`)
    }

    const signIn = readFileSync(join(srcRoot, 'components/free-tier/sign-in-dialog.tsx'), 'utf8')
    expect(signIn).toContain('data-sign-in-dialog')
  })
})
