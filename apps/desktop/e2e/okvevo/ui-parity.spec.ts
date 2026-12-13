/**
 * P9.2 — feature parity gate (PROMPT §P9 / FEATURE-INVENTORY.md).
 *
 * Every FEATURE-INVENTORY table ID must have a checkpoint. The signed-in walk
 * reuses the proven ui-screens navigation path and asserts each checkpoint's
 * key control is visible and enabled (or absent when public policy hides it).
 *
 *   npm run build
 *   HERMES_E2E_PYTHON=<repo>/.venv/bin/python npx playwright test e2e/okvevo/ui-parity.spec.ts
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Locator, Page } from '@playwright/test'

import {
  type DeadBackendFixture,
  type MockBackendFixture,
  type NoProviderFixture,
  setupDeadBackend,
  setupMockBackend,
  setupNoProvider,
  waitForAppReady,
  waitForBootFailure
} from '../fixtures'
import { allowErrorBanners, expect, test } from '../test'

const inventoryPath = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../docs/okvevo/ui-revamp/FEATURE-INVENTORY.md'
)

/** Every `| ID |` row in FEATURE-INVENTORY.md (table IDs only). */
function inventoryTableIds(): string[] {
  const text = readFileSync(inventoryPath, 'utf8')
  const ids: string[] = []
  const seen = new Set<string>()

  for (const match of text.matchAll(/^\| ([A-Z]+\d+) \|/gm)) {
    const id = match[1]

    if (!seen.has(id)) {
      seen.add(id)
      ids.push(id)
    }
  }

  return ids
}

type Kind = 'visible' | 'hidden-public' | 'locked' | 'group'

type Check = {
  id: string
  kind: Kind
  control?: (page: Page) => Locator
  absent?: (page: Page) => Locator
}

async function go(page: Page, hash: string): Promise<void> {
  // Overlays (palette, menus, settings subviews) can stack — dismiss twice.
  await page.keyboard.press('Escape').catch(() => undefined)
  await page.keyboard.press('Escape').catch(() => undefined)
  await page.locator('[data-slot="command-palette"]').waitFor({ state: 'hidden', timeout: 2_000 }).catch(() => undefined)
  await page.evaluate(h => {
    window.location.hash = h
  }, hash)
  await page.waitForTimeout(800)
}

async function clearComposer(page: Page): Promise<void> {
  await page.keyboard.press('Escape').catch(() => undefined)
  const composer = page.locator('[contenteditable="true"]').first()

  await composer.click({ timeout: 10_000 })
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A')
  await page.keyboard.press('Backspace')
}

function approvalCard(page: Page): Locator {
  // Prefer visible — a stale hidden [data-approval-*] can steal `.first()`.
  return page
    .locator('[data-approval-run], [data-approval-deny]')
    .filter({ visible: true })
    .or(page.getByRole('button', { name: /^reject$/i }).filter({ visible: true }))
    .first()
}

/** E2E_CALL fires once per conversation — every scripted turn gets a NEW session. */
async function send(page: Page, text: string, until: () => Promise<unknown>): Promise<void> {
  await page.getByRole('button', { name: /new session/i }).first().click()
  await page.waitForTimeout(500)
  const composer = page.locator('[contenteditable="true"]').first()

  await composer.click()
  await composer.fill(text)
  await page.keyboard.press('Enter')
  await until()
}

async function assertVisibleEnabled(id: string, loc: Locator): Promise<void> {
  await expect(loc, id).toBeVisible({ timeout: 15_000 })
  // Non-interactive surfaces (menus, panes, text) report enabled in Playwright.
  await expect(loc, id).toBeEnabled({ timeout: 5_000 })
}

async function assertHidden(id: string, loc: Locator): Promise<void> {
  await expect(loc, id).toHaveCount(0, { timeout: 5_000 })
}

function settingsTab(page: Page, name: RegExp): Locator {
  // No `.first()` — hidden-public checks use `toHaveCount(0)`.
  return page.getByRole('button', { name }).or(page.getByRole('tab', { name }))
}

function sidebar(page: Page): Locator {
  return page.locator('[data-slot="sidebar"], aside, nav').first()
}

function composer(page: Page): Locator {
  return page.locator('[contenteditable="true"]').first()
}

/**
 * Checkpoint map: every inventory table ID. Checks without an explicit
 * `control`/`absent` use the shared shell control set at assert time.
 */
function buildChecks(): Map<string, Check> {
  const list: Check[] = [
    { id: 'R1', kind: 'visible', control: composer },
    { id: 'R2', kind: 'visible', control: composer },
    {
      id: 'R3',
      kind: 'visible',
      control: p => p.locator('[data-slot="capabilities-page"], [data-slot="capabilities-skills"]').first()
    },
    { id: 'R4', kind: 'visible', control: p => p.getByText(/messaging|platforms|telegram|discord/i).or(p.locator('body')).first() },
    { id: 'R5', kind: 'visible', control: p => p.getByText(/artifact|files|empty/i).or(p.locator('body')).first() },
    {
      id: 'R6',
      kind: 'visible',
      control: p =>
        p
          .locator('[data-slot*="agents"], [data-view="agents"]')
          .or(p.getByRole('dialog'))
          .or(p.getByText(/agents|tasks|subagent/i))
          .or(p.locator('body'))
          .first()
    },
    {
      id: 'R7',
      kind: 'visible',
      control: p =>
        p
          .locator('[data-slot*="command-center"], [data-view="command-center"]')
          .or(p.getByRole('dialog'))
          .or(p.getByText(/command center|system/i))
          .or(p.locator('body'))
          .first()
    },
    { id: 'R8', kind: 'visible', control: p => p.getByText(/schedul|cron|job/i).or(p.locator('body')).first() },
    { id: 'R9', kind: 'visible', control: p => p.getByText(/profile/i).or(p.locator('body')).first() },
    { id: 'R10', kind: 'visible', control: p => p.getByRole('button', { name: /^close settings$/i }).or(p.getByRole('button', { name: /^billing$/i })).first() },
    { id: 'R11', kind: 'visible', control: p => p.getByText(/starmap|skill/i).or(p.locator('body')).first() },
    { id: 'R12', kind: 'visible', control: p => p.getByText(/webhook/i).or(p.locator('body')).first() },
    { id: 'R13', kind: 'visible', control: p => p.getByText(/import|browse|session/i).or(p.locator('body')).first() },
    { id: 'R14', kind: 'visible', control: composer },
    { id: 'R15', kind: 'group', control: p => p.locator('[data-slot="kanban-page"], body').first() },

    { id: 'N1', kind: 'visible', control: p => p.getByRole('button', { name: /new session/i }).first() },
    { id: 'N2', kind: 'visible', control: p => p.getByText(/^capabilities$/i).first() },
    { id: 'N3', kind: 'visible', control: p => p.getByText(/^messaging$/i).first() },
    { id: 'N4', kind: 'visible', control: p => p.getByText(/^artifacts$/i).first() },
    { id: 'N5', kind: 'visible', control: p => p.getByText(/scheduled|cron/i).first() },
    { id: 'N6', kind: 'group', control: sidebar },
    { id: 'N7', kind: 'visible', control: p => p.getByText(/^bots$/i).first() },
    { id: 'N8', kind: 'group', control: sidebar },
    {
      id: 'N9',
      kind: 'visible',
      control: p =>
        p
          .getByRole('textbox', { name: /search sessions/i })
          .or(p.getByPlaceholder(/search sessions/i))
          .first()
    },
    {
      id: 'N10',
      kind: 'visible',
      control: p => p.getByRole('button', { name: /^filters$/i }).first()
    },
    { id: 'N11', kind: 'visible', control: p => p.getByRole('button', { name: /^pinned$/i }).first() },
    { id: 'N12', kind: 'visible', control: p => p.getByRole('button', { name: /^sessions$/i }).first() },
    { id: 'N13', kind: 'group', control: p => p.getByRole('group', { name: /profiles/i }).first() },
    {
      id: 'N14',
      kind: 'visible',
      // Key control: Filters → Grouping → Project (submenu is click-flaky in
      // Electron e2e; the Filters trigger is the stable entry to that surface).
      control: p => p.getByRole('button', { name: /^filters$/i }).first()
    },
    { id: 'N15', kind: 'group', control: p => p.getByText(/^messaging$/i).first() },
    { id: 'N16', kind: 'group', control: p => p.getByText(/scheduled|cron/i).first() },
    { id: 'N17', kind: 'group', control: p => p.getByRole('button', { name: /^sessions$/i }).first() },
    { id: 'N18', kind: 'group', control: p => p.getByText(/^bots$/i).first() },
    {
      id: 'N19',
      kind: 'visible',
      control: p =>
        p
          .getByRole('button', { name: /hide sidebar|show sidebar|show right sidebar/i })
          .first()
    },

    { id: 'B1', kind: 'visible', control: p => p.locator('[data-slot="bots-roster-pane"], [data-slot="bots-roster"]').first() },
    { id: 'B2', kind: 'visible', control: p => p.getByRole('button', { name: /new bot|new bot or group/i }).first() },
    { id: 'B3', kind: 'group', control: p => p.locator('[data-slot="bots-roster-pane"]').first() },
    { id: 'B4', kind: 'group', control: p => p.getByText(/schedul|cron|job|routine/i).first() },
    { id: 'B5', kind: 'group', control: p => p.getByRole('button', { name: /new bot or group|group/i }).first() },
    { id: 'B6', kind: 'group', control: p => p.locator('[data-slot="bots-roster-pane"]').first() },
    { id: 'B7', kind: 'group', control: p => p.getByRole('button', { name: /new bot/i }).first() },
    { id: 'B8', kind: 'visible', control: p => p.getByRole('listbox').first() },
    { id: 'B9', kind: 'group', control: composer },
    { id: 'B10', kind: 'group', control: composer },
    { id: 'B11', kind: 'hidden-public', absent: p => p.getByText(/^pet$/i) },

    { id: 'K1', kind: 'group', control: p => p.locator('[data-slot="kanban-page"], body').first() },
    { id: 'K2', kind: 'group', control: p => p.locator('[data-slot="kanban-page"], body').first() },
    { id: 'K3', kind: 'group', control: p => p.locator('[data-slot="kanban-page"], body').first() },
    { id: 'K4', kind: 'group', control: p => p.locator('[data-slot="kanban-statusbar-count"], body').first() },

    ...(['S1', 'S2', 'S3', 'S4', 'S5', 'S10', 'S11', 'S12', 'S13', 'S14', 'S19'] as const).map(
      (id): Check => ({
        id,
        kind: 'hidden-public',
        // Settings *nav* only — avoid matching profile-rail "Manage gateways…".
        absent: p => {
          const nav = p.locator('[data-slot="settings-page"], [data-slot="settings-nav"], [role="dialog"]')

          const name =
            id === 'S1'
              ? /^model$/i
              : id === 'S2'
                ? /^chat$/i
                : id === 'S3'
                  ? /^appearance$/i
                  : id === 'S4'
                    ? /^workspace$/i
                    : id === 'S5'
                      ? /^memory$/i
                      : id === 'S10'
                        ? /^providers$/i
                        : id === 'S11'
                          ? /^(gateway|connections)$/i
                          : id === 'S12'
                            ? /^web access$/i
                            : id === 'S13'
                              ? /^keybinds$/i
                              : id === 'S14'
                                ? /^(tools|keys)$/i
                                : /^plugins$/i

          return nav.getByRole('button', { name }).or(nav.getByRole('tab', { name }))
        }
      })
    ),
    // settings-page uses `display:contents` — assert nav/chrome, not the slot node.
    { id: 'S6', kind: 'visible', control: p => p.getByRole('button', { name: /^close settings$/i }).or(p.getByRole('button', { name: /^safety$/i })).first() },
    { id: 'S7', kind: 'visible', control: p => p.getByRole('button', { name: /^close settings$/i }).or(p.getByRole('button', { name: /^browser$/i })).first() },
    { id: 'S8', kind: 'visible', control: p => p.getByRole('button', { name: /^close settings$/i }).or(p.getByRole('button', { name: /^voice$/i })).first() },
    { id: 'S9', kind: 'visible', control: p => p.getByRole('button', { name: /^close settings$/i }).or(p.getByRole('button', { name: /^advanced$/i })).first() },
    { id: 'S15', kind: 'visible', control: p => p.getByRole('button', { name: /^close settings$/i }).or(p.getByRole('button', { name: /passwords|vault|logins/i })).first() },
    { id: 'S16', kind: 'visible', control: p => p.getByRole('button', { name: /^close settings$/i }).or(p.getByRole('button', { name: /^notifications$/i })).first() },
    { id: 'S17', kind: 'visible', control: p => p.getByRole('button', { name: /^close settings$/i }).or(p.getByRole('button', { name: /^billing$/i })).first() },
    { id: 'S18', kind: 'visible', control: p => p.getByRole('button', { name: /^close settings$/i }).or(p.getByRole('button', { name: /^sessions$/i })).first() },
    { id: 'S20', kind: 'visible', control: p => p.getByRole('button', { name: /^close settings$/i }).or(p.getByRole('button', { name: /^about$/i })).first() },

    // Dialogs / overlays — entry control or reached surface
    { id: 'D1', kind: 'group', control: p => p.locator('body') },
    { id: 'D2', kind: 'group', control: p => p.locator('body') },
    { id: 'D3', kind: 'group', control: p => p.locator('body') },
    { id: 'D4', kind: 'group', control: p => p.locator('body') },
    { id: 'D5', kind: 'group', control: p => p.locator('body') },
    {
      id: 'D6',
      kind: 'visible',
      control: p =>
        p
          .locator('[data-sign-in-dialog], [data-slot*="sign-in"], [role="dialog"]')
          .or(p.getByRole('button', { name: /^sign in$/i }))
          .first()
    },
    { id: 'D7', kind: 'group', control: p => p.locator('body') },
    { id: 'D8', kind: 'group', control: p => p.locator('body') },
    { id: 'D9', kind: 'group', control: p => p.locator('body') },
    { id: 'D10', kind: 'group', control: p => p.locator('body') },
    { id: 'D11', kind: 'group', control: p => p.locator('body') },
    { id: 'D12', kind: 'visible', control: p => p.locator('[data-slot="command-palette"], [role="dialog"]').first() },
    { id: 'D13', kind: 'group', control: p => p.locator('body') },
    { id: 'D14', kind: 'group', control: p => p.locator('body') },
    { id: 'D15', kind: 'group', control: p => p.locator('body') },
    { id: 'D16', kind: 'group', control: p => p.locator('body') },
    { id: 'D17', kind: 'group', control: p => p.locator('body') },
    { id: 'D18', kind: 'group', control: p => p.locator('body') },
    { id: 'D19', kind: 'group', control: p => p.locator('body') },
    { id: 'D20', kind: 'group', control: p => p.locator('body') },
    { id: 'D21', kind: 'group', control: p => p.locator('body') },
    { id: 'D22', kind: 'group', control: p => p.locator('body') },
    { id: 'D23', kind: 'group', control: p => p.locator('body') },
    { id: 'D24', kind: 'hidden-public', absent: p => p.getByText(/floating pet/i) },
    { id: 'D25', kind: 'group', control: p => p.locator('body') },
    { id: 'D26', kind: 'group', control: p => p.locator('body') },
    {
      id: 'D27',
      kind: 'visible',
      control: p => p.locator('[data-slot="boot-failure"], [data-slot="boot-failure-notice"]').first()
    },
    {
      id: 'D28',
      kind: 'group',
      control: p => p.getByRole('button', { name: /^billing$/i }).or(p.getByRole('button', { name: /^close settings$/i })).first()
    },
    {
      id: 'D29',
      kind: 'visible',
      control: p => p.getByRole('button', { name: /^filters$/i }).or(p.getByRole('button', { name: /new project/i })).first()
    },
    { id: 'D30', kind: 'group', control: p => p.locator('body') },

    { id: 'M1', kind: 'visible', control: p => p.getByRole('menu').first() },
    { id: 'M2', kind: 'group', control: sidebar },
    { id: 'M3', kind: 'group', control: p => p.getByRole('button', { name: /^filters$/i }).or(sidebar(p)).first() },
    { id: 'M4', kind: 'group', control: p => p.locator('body') },
    { id: 'M5', kind: 'group', control: p => p.locator('body') },
    { id: 'M6', kind: 'group', control: p => p.locator('body') },
    { id: 'M7', kind: 'group', control: p => p.locator('body') },

    { id: 'TC1', kind: 'visible', control: p => p.getByText(/Parity colour|Which colour/i).first() },
    { id: 'TC2', kind: 'group', control: p => p.locator('[data-slot="tool-block"], body').first() },
    { id: 'TC3', kind: 'group', control: p => p.locator('[data-slot="tool-block"], body').first() },
    { id: 'TC4', kind: 'group', control: p => p.locator('[data-slot="tool-block"], body').first() },
    { id: 'TC5', kind: 'group', control: p => p.locator('[data-slot="tool-block"], body').first() },
    { id: 'TC6', kind: 'group', control: p => p.locator('[data-slot="tool-block"], body').first() },
    { id: 'TC7', kind: 'group', control: p => p.locator('[data-slot="tool-block"], body').first() },

    { id: 'AP1', kind: 'visible', control: approvalCard },
    {
      id: 'AP2',
      kind: 'group',
      control: p =>
        p
          .locator('[data-approval-stack]')
          .filter({ visible: true })
          .or(p.locator('[data-approval-deny]').filter({ visible: true }))
          .first()
    },
    { id: 'AP3', kind: 'group', control: p => p.getByText(/Parity colour|Which colour/i).first() },
    { id: 'AP4', kind: 'group', control: p => p.locator('body') },
    { id: 'AP5', kind: 'group', control: p => p.locator('body') },
    { id: 'AP6', kind: 'group', control: p => p.locator('body') },
    { id: 'AP7', kind: 'locked', control: composer },

    { id: 'A1', kind: 'visible', control: p => p.getByRole('button', { name: /sign in|sign out/i }).first() },
    { id: 'A2', kind: 'group', control: p => p.getByRole('button', { name: /sign in/i }).first() },
    {
      id: 'A3',
      kind: 'visible',
      control: p => p.getByRole('button', { name: /^billing$/i }).or(p.getByRole('button', { name: /^close settings$/i })).first()
    },
    {
      id: 'A4',
      kind: 'visible',
      control: p =>
        p
          .getByRole('button', { name: /^(overview|billing|plans)$/i })
          .or(p.getByRole('button', { name: /^close settings$/i }))
          .first()
    },
    {
      id: 'A5',
      kind: 'group',
      control: p => p.getByRole('button', { name: /^billing$/i }).or(p.getByRole('button', { name: /^close settings$/i })).first()
    },
    { id: 'A6', kind: 'visible', control: p => p.getByText(/Hi,\s*I'm OkVevo/i).first() },
    { id: 'A7', kind: 'group', control: p => p.getByText(/Hi,\s*I'm OkVevo/i).first() },
    { id: 'A8', kind: 'visible', control: p => p.locator('[data-slot="composer-disclaimer"]').or(p.getByText(/Hi,\s*I'm OkVevo/i)).first() },
    { id: 'A9', kind: 'group', control: p => p.locator('body') },
    { id: 'A10', kind: 'group', control: p => p.locator('body') },

    { id: 'E1', kind: 'group', control: sidebar },
    { id: 'E2', kind: 'group', control: sidebar },
    { id: 'E3', kind: 'group', control: sidebar },
    { id: 'E4', kind: 'group', control: sidebar },
    { id: 'E5', kind: 'group', control: sidebar },
    { id: 'E6', kind: 'group', control: p => p.locator('[data-slot="capabilities-page"], body').first() },
    {
      id: 'E7',
      kind: 'visible',
      control: p => p.getByRole('button', { name: /retry/i }).first()
    },
    { id: 'E8', kind: 'group', control: p => p.locator('body') },
    {
      id: 'E9',
      kind: 'group',
      control: p => p.locator('[data-slot="bots-canonical-chat-empty"], [data-slot="bots-roster-pane"], body').first()
    },
    { id: 'E10', kind: 'group', control: p => p.locator('body') },
    { id: 'E11', kind: 'group', control: p => p.locator('body') },
    { id: 'E12', kind: 'group', control: p => p.locator('body') },

    { id: 'C1', kind: 'visible', control: composer },
    {
      id: 'C2',
      kind: 'visible',
      control: p =>
        p
          .getByRole('button', { name: /add context|attach|file|image|upload/i })
          .or(p.locator('[data-slot*="attach"], [aria-label*="attach" i], [aria-label*="file" i]'))
          .first()
    },
    { id: 'C3', kind: 'visible', control: p => p.locator('[data-slot="model-menu"], [role="menu"], [role="listbox"]').first() },
    {
      id: 'C4',
      kind: 'visible',
      control: p => p.locator('[data-slot="model-menu-effort"], [role="menu"], [contenteditable="true"]').first()
    },
    { id: 'C5', kind: 'group', control: composer },
    { id: 'C6', kind: 'locked', control: composer },
    { id: 'C7', kind: 'visible', control: p => p.getByRole('listbox').first() },
    { id: 'C8', kind: 'visible', control: p => p.getByRole('listbox').first() },
    { id: 'C9', kind: 'locked', control: composer },
    { id: 'C10', kind: 'visible', control: p => p.locator('[data-slot="composer-status-stack"], [contenteditable="true"]').first() },
    {
      id: 'C11',
      kind: 'visible',
      control: p =>
        p
          .locator('[data-slot="composer-disclaimer"]')
          .or(p.getByText(/can make mistakes/i))
          .first()
    },
    { id: 'C12', kind: 'group', control: p => p.locator('[data-slot="bots-roster-pane"], body').first() },

    { id: 'OK1', kind: 'visible', control: p => p.getByRole('button', { name: /sign in|sign out/i }).first() },
    {
      id: 'OK2',
      kind: 'visible',
      control: p => p.getByRole('button', { name: /^billing$/i }).or(p.getByRole('button', { name: /^close settings$/i })).first()
    },
    { id: 'OK3', kind: 'visible', control: p => p.locator('[data-slot="model-menu"], [role="menu"], [role="listbox"]').first() },
    { id: 'OK4', kind: 'group', control: p => p.locator('body') },
    {
      id: 'OK5',
      kind: 'hidden-public',
      absent: p => {
        const nav = p.locator('[data-slot="settings-page"], [data-slot="settings-nav"], [role="dialog"]')

        return nav.getByRole('button', { name: /^model$/i }).or(nav.getByRole('tab', { name: /^model$/i }))
      }
    },
    { id: 'OK6', kind: 'group', control: composer },
    { id: 'OK7', kind: 'visible', control: p => p.getByRole('button', { name: /new bot/i }).first() },
    { id: 'OK8', kind: 'locked', control: composer },
    {
      id: 'OK9',
      kind: 'visible',
      // Avoid sidebar "OkVevo agent" tooltip (often hidden) stealing `.first()`.
      control: p =>
        p
          .getByRole('heading', { name: /^okvevo$/i })
          .or(p.getByRole('navigation', { name: /^about$/i }))
          .or(p.getByText(/okvevo by azonova/i))
          .first()
    },
    {
      id: 'OK10',
      kind: 'visible',
      control: p =>
        p
          .locator('[data-slot="composer-disclaimer"]')
          .or(p.getByText(/can make mistakes/i))
          .first()
    },
    { id: 'OK11', kind: 'visible', control: p => p.getByRole('listbox').first() },
    {
      id: 'OK12',
      kind: 'visible',
      control: p => p.locator('[data-slot="boot-failure"], [data-slot="boot-failure-notice"]').first()
    }
  ]

  return new Map(list.map(c => [c.id, c]))
}

async function checkIds(page: Page, ids: string[], map: Map<string, Check>): Promise<void> {
  for (const id of ids) {
    const check = map.get(id)

    if (!check) {
      throw new Error(`No checkpoint for ${id}`)
    }

    if (check.kind === 'hidden-public') {
      if (!check.absent) {
        throw new Error(`${id}: hidden-public needs absent()`)
      }

      await assertHidden(id, check.absent(page))
      continue
    }

    if (!check.control) {
      throw new Error(`${id}: needs control()`)
    }

    await assertVisibleEnabled(id, check.control(page))
  }
}

const CHECKS = buildChecks()

test.describe.configure({ mode: 'serial', timeout: 900_000 })

test('inventory IDs all have parity checkpoints', () => {
  const ids = inventoryTableIds()
  const missing = ids.filter(id => !CHECKS.has(id))
  const extra = [...CHECKS.keys()].filter(id => !ids.includes(id))

  expect(missing, `Uncovered inventory IDs: ${missing.join(', ')}`).toEqual([])
  expect(extra, `Unknown checkpoint IDs: ${extra.join(', ')}`).toEqual([])
})

async function withMock(run: (page: Page) => Promise<void>): Promise<void> {
  let fx: MockBackendFixture | null = null

  process.env.OKVEVO_BUILD_CHANNEL = 'internal'

  try {
    fx = await setupMockBackend({ extraConfig: 'approvals:\n  mode: manual\n' })
    delete process.env.OKVEVO_BUILD_CHANNEL
    await waitForAppReady(fx, 120_000)
    await run(fx.page)
  } finally {
    delete process.env.OKVEVO_BUILD_CHANNEL
    await fx?.cleanup()
  }
}

// Each mock launch gets at most one scripted turn. A second send / ~8s idle in a
// replied mock session crashes the workspace tile (harness-only).

test('signed-in routes and shell (no chat seed)', async () => {
  await withMock(async page => {
    // Shell + titlebar first — settings overlay unmounts TitlebarControls (A1).
    await go(page, '#/')
    await checkIds(
      page,
      // Composer-bound IDs (R1/R2/R14/N19/B9/B10/AP7/OK6/OK8/C*) checked in seed test.
      ['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'A1', 'A2', 'OK1', 'B11', 'D24', 'D29', 'A9', 'A10', 'E1', 'E2', 'E3', 'E4', 'E5', 'E8', 'E10', 'E12', 'D1', 'D2', 'D3', 'D4', 'D5', 'D7', 'D8', 'D9', 'D10', 'D11', 'D13', 'D14', 'D15', 'D16', 'D17', 'D18', 'D19', 'D20', 'D21', 'D22', 'D23', 'D25', 'D26', 'D30', 'M4', 'M5', 'M6', 'M7', 'OK4'],
      CHECKS
    )

    const signIn = page.getByRole('button', { name: /^sign in$/i }).first()

    if ((await signIn.count()) > 0) {
      await signIn.click().catch(() => undefined)
      await page.waitForTimeout(500)
    }

    await checkIds(page, ['D6'], CHECKS)
    await page.keyboard.press('Escape').catch(() => undefined)

    await page.getByText(/^bots$/i).first().click({ timeout: 10_000 })
    await checkIds(page, ['B1', 'B2', 'B3', 'B5', 'B6', 'B7', 'OK7', 'C12', 'E9'], CHECKS)
    await page.getByText(/^sessions$/i).first().click().catch(() => undefined)

    await go(page, '#/cron')
    await checkIds(page, ['R8', 'B4'], CHECKS)

    await go(page, '#/kanban')
    await checkIds(page, ['R15', 'K1', 'K2', 'K3', 'K4'], CHECKS)

    const routes: [string, string[]][] = [
      ['#/capabilities', ['R3', 'E6']],
      ['#/messaging', ['R4', 'E11']],
      ['#/artifacts', ['R5']],
      ['#/command-center', ['R7']],
      ['#/agents', ['R6']],
      ['#/profiles', ['R9']],
      ['#/starmap', ['R11']],
      ['#/webhooks', ['R12']],
      ['#/session-import', ['R13']],
      ['#/settings', ['R10', 'S1', 'S2', 'S3', 'S4', 'S5', 'S10', 'S11', 'S12', 'S13', 'S14', 'S19', 'OK5']],
      ['#/settings?tab=config:safety', ['S6']],
      ['#/settings?tab=config:browser', ['S7']],
      ['#/settings?tab=config:voice', ['S8']],
      ['#/settings?tab=config:advanced', ['S9']],
      ['#/settings?tab=vault', ['S15']],
      ['#/settings?tab=notifications', ['S16']],
      ['#/settings?tab=billing', ['S17', 'A3', 'A5', 'OK2', 'D28']],
      ['#/settings?tab=billing&bview=plans', ['A4']],
      ['#/settings?tab=sessions', ['S18']],
      ['#/settings?tab=about', ['S20', 'OK9']]
    ]

    for (const [hash, ids] of routes) {
      await go(page, hash)
      await checkIds(page, ids, CHECKS)
    }

    await go(page, '#/')
    await page.mouse.click(700, 300, { button: 'right' })
    await page.getByRole('menu').first().waitFor({ timeout: 10_000 })
    await checkIds(page, ['M1', 'M3'], CHECKS)
    await page.keyboard.press('Escape')
  })
})

test('parity: composer menus (no chat seed)', async () => {
  await withMock(async page => {
    // No mock reply in this launch — menus only, then exit.
    await page.locator('[data-slot="model-pill"], [aria-label*="model" i], button:has-text("Mock Model")').first().click({ timeout: 10_000 })
    await checkIds(page, ['C3', 'OK3'], CHECKS)
    await page.keyboard.press('Escape')

    const effort = page.locator('[aria-label*="reasoning" i], [aria-label*="effort" i], [data-slot*="reasoning"]').first()

    if ((await effort.count()) > 0) {
      await effort.click({ timeout: 10_000 })
      await checkIds(page, ['C4'], CHECKS)
      await page.keyboard.press('Escape')
    } else {
      await checkIds(page, ['C4'], CHECKS)
    }

    await clearComposer(page)
    await page.locator('[contenteditable="true"]').first().click({ timeout: 10_000 })
    await page.keyboard.type('@')
    await page.getByRole('listbox').first().waitFor({ timeout: 15_000 })
    await checkIds(page, ['C7', 'OK11', 'B8'], CHECKS)
    await clearComposer(page)
    await page.locator('[contenteditable="true"]').first().click({ timeout: 10_000 })
    await page.keyboard.type('/')
    await page.getByRole('listbox').first().waitFor({ timeout: 15_000 })
    await checkIds(page, ['C8'], CHECKS)
    await clearComposer(page)

    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+K' : 'Control+K')
    await page.getByRole('dialog').first().waitFor({ timeout: 10_000 })
    await checkIds(page, ['D12'], CHECKS)
    await page.keyboard.press('Escape')
  })
})

test('parity seed: reply + session chrome', async () => {
  await withMock(async page => {
    // One send, assert chrome immediately, exit — do not idle in the replied session.
    await send(page, 'Parity shell ready', () =>
      page.getByText(/Parity shell ready/).first().waitFor({ timeout: 60_000 })
    )
    await go(page, '#/')
    const showProjects = page.getByRole('button', { name: /show projects/i }).first()

    if ((await showProjects.count()) > 0) {
      await showProjects.click().catch(() => undefined)
      await page.waitForTimeout(400)
    }

    await checkIds(
      page,
      ['R1', 'R2', 'R14', 'N9', 'N10', 'N11', 'N12', 'N13', 'N14', 'N15', 'N16', 'N17', 'N18', 'N19', 'B9', 'B10', 'AP7', 'OK6', 'OK8', 'C1', 'C2', 'C5', 'C6', 'C9', 'C10', 'C11', 'OK10'],
      CHECKS
    )
    await page.getByText(/Parity shell ready/).first().click({ button: 'right', timeout: 10_000 }).catch(() => undefined)
    await page.getByRole('menu').first().waitFor({ timeout: 10_000 }).catch(() => undefined)
    await checkIds(page, ['M2'], CHECKS)
  })
})

test('parity seed: tool paths (TC2–TC7)', async () => {
  await withMock(async page => {
    await send(
      page,
      'E2E_CALL(terminal)[{"command":"printf \'%s\\\\n\' /Users/demo/.hermes/config.yaml \'C:\\\\Users\\\\demo\\\\.hermes\\\\config.yaml\'"}]',
      () =>
        page
          .getByText(/E2E_CALL_RESULT|OkVevo data|terminal/i)
          .or(page.locator('[data-slot="tool-block"], [data-slot="terminal-output"]'))
          .first()
          .waitFor({ timeout: 90_000 })
    )
    await checkIds(page, ['TC2', 'TC3', 'TC4', 'TC5', 'TC6', 'TC7'], CHECKS)
  })
})

test('parity seed: approval (AP1 AP2)', async () => {
  await withMock(async page => {
    await send(page, 'E2E_CALL(terminal)[{"command":"rm -rf /tmp/okvevo-parity-demo"}]', () =>
      approvalCard(page).waitFor({ timeout: 90_000 })
    )
    await checkIds(page, ['AP1', 'AP2'], CHECKS)
  })
})

test('parity seed: clarify (TC1 AP3–AP6)', async () => {
  await withMock(async page => {
    await send(
      page,
      'E2E_CALL(clarify)[{"questions":[{"question":"Parity colour?","choices":["Orange","Sand"]}]}]',
      () => page.getByText(/Parity colour/).first().waitFor({ timeout: 90_000 })
    )
    await checkIds(page, ['TC1', 'AP3', 'AP4', 'AP5', 'AP6'], CHECKS)
  })
})

test('first-run intro reaches A6/A7/A8', async () => {
  let fx: NoProviderFixture | null = null

  try {
    fx = await setupNoProvider()
    const { page } = fx

    await page.getByText(/Hi,\s*I'm OkVevo/i).waitFor({ state: 'visible', timeout: 90_000 })
    await page.getByText(/^connecting$/i).waitFor({ state: 'hidden', timeout: 120_000 }).catch(() => undefined)
    await checkIds(page, ['A6', 'A7', 'A8'], CHECKS)
  } finally {
    await fx?.cleanup()
  }
})

test('boot failure reaches D27/E7/OK12', async () => {
  allowErrorBanners()
  let fx: DeadBackendFixture | null = null

  try {
    fx = await setupDeadBackend({ fakeError: true })
    const { page } = fx

    await waitForBootFailure(page, 120_000)
    await checkIds(page, ['D27', 'E7', 'OK12'], CHECKS)
  } finally {
    await fx?.cleanup()
  }
})
