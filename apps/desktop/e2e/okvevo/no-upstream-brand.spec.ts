/**
 * P9.3 — no upstream brand / banned icon fonts (PROMPT §P9 / §1 rules 3–4).
 *
 * Walks inventory screens, then seeds tool/approval/clarify in **separate**
 * mock launches (one scripted turn per NEW session; a second send / long idle
 * in the same mock launch crashes the workspace tile — harness-only).
 *
 *   npm run build
 *   HERMES_E2E_PYTHON=<repo>/.venv/bin/python npx playwright test e2e/okvevo/no-upstream-brand.spec.ts
 */
import os from 'node:os'

import type { ElectronApplication, Page } from '@playwright/test'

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

import { type BrandHit, findUpstreamBrand, UPSTREAM_BRAND } from './brand-detector'

const HOME = os.homedir()
// hermes-home = createSandbox() data dir (fixtures.ts) — not user-facing product copy.
const HARNESS_NAMES = /HermesE2E-\d+|hermes-e2e-[\w.-]+|hermes-home/gi
const SEED_PROMPT = /E2E_CALL\(/i
/** Wire protocol handle — allowed in UI; Matrix `@hermes:` placeholders are rewritten. */
const WIRE_HANDLE = /@hermes\b/gi

function productHits(hits: BrandHit[]): BrandHit[] {
  return hits
    .filter(hit => {
      const scrubbed = hit.text.replace(HARNESS_NAMES, '').replace(WIRE_HANDLE, '@okvevo')

      if (SEED_PROMPT.test(scrubbed)) {
        return false
      }

      // Dev-only source_check toast (worktree `.hermes/bin/hermes`); never ships.
      if (/Command failed:.*source_check/i.test(scrubbed) || /source_check/i.test(scrubbed)) {
        return false
      }

      return UPSTREAM_BRAND.test(scrubbed)
    })
    .map(hit => ({
      ...hit,
      text: hit.text.replaceAll(HOME, '~').replace(HARNESS_NAMES, '[harness]').slice(0, 160)
    }))
}

async function go(page: Page, hash: string): Promise<void> {
  await page.keyboard.press('Escape').catch(() => undefined)
  await page.keyboard.press('Escape').catch(() => undefined)
  await page.evaluate(h => {
    window.location.hash = h
  }, hash)
  await page.waitForTimeout(700)
}

async function clearComposer(page: Page): Promise<void> {
  await page.keyboard.press('Escape').catch(() => undefined)
  const composer = page.locator('[contenteditable="true"]').first()

  await composer.click({ timeout: 10_000 })
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A')
  await page.keyboard.press('Backspace')
}

function approvalCard(page: Page) {
  return page
    .locator('[data-approval-run], [data-approval-deny]')
    .filter({ visible: true })
    .or(page.getByRole('button', { name: /^reject$/i }).filter({ visible: true }))
    .first()
}

/** E2E_CALL fires once per conversation — every scripted turn gets a NEW session. */
async function send(page: Page, text: string, until: () => Promise<unknown>): Promise<void> {
  await go(page, '#/')
  await page.getByRole('button', { name: /new session/i }).first().click()
  await page.waitForTimeout(500)
  const composer = page.locator('[contenteditable="true"]').first()

  await composer.waitFor({ state: 'visible', timeout: 60_000 })
  await composer.click({ timeout: 30_000 })
  await composer.fill(text)
  await page.keyboard.press('Enter')
  await until()
}

async function assertClean(label: string, page: Page, app: ElectronApplication): Promise<void> {
  // Ephemeral harness toasts (source_check, etc.) can linger; clear before scan.
  await page.evaluate(() => {
    for (const btn of Array.from(document.querySelectorAll('[data-slot="toast"] button, [data-toast-kind] button'))) {
      const el = btn as HTMLButtonElement
      if (/close|dismiss|×|✕/i.test(`${el.getAttribute('aria-label') ?? ''} ${el.textContent ?? ''}`)) {
        el.click()
      }
    }
  }).catch(() => undefined)
  await page.waitForTimeout(200)

  const hits = productHits(await findUpstreamBrand(page, app))

  expect(hits, `${label}: upstream brand still visible:\n${hits.map(h => `  [${h.source}] ${h.text}`).join('\n')}`).toEqual([])

  const banned = await page.evaluate(() => ({
    tabler: document.querySelectorAll('.tabler-icon').length,
    codicon: document.querySelectorAll('.codicon').length,
    lucide: document.querySelectorAll('.lucide').length
  }))

  expect(banned, `${label}: banned icon classes ${JSON.stringify(banned)}`).toEqual({
    tabler: 0,
    codicon: 0,
    lucide: 0
  })
}

async function withMock(run: (page: Page, app: ElectronApplication) => Promise<void>): Promise<void> {
  let fx: MockBackendFixture | null = null

  process.env.OKVEVO_BUILD_CHANNEL = 'internal'

  try {
    fx = await setupMockBackend({ extraConfig: 'approvals:\n  mode: manual\n' })
    delete process.env.OKVEVO_BUILD_CHANNEL
    await waitForAppReady(fx, 120_000)
    await run(fx.page, fx.app)
  } finally {
    delete process.env.OKVEVO_BUILD_CHANNEL
    await fx?.cleanup()
  }
}

test.describe.configure({ mode: 'serial', timeout: 900_000 })

test('no upstream brand on composer menus (no chat seed)', async () => {
  await withMock(async (page, app) => {
    await go(page, '#/')
    await assertClean('01-new-chat', page, app)

    const modelPill = page.locator('[data-slot="model-pill"], [aria-label*="model" i], button:has-text("Mock Model")').first()

    await modelPill.waitFor({ state: 'visible', timeout: 30_000 })
    await modelPill.click({ timeout: 15_000 })
    await assertClean('02-model-menu', page, app)
    await page.keyboard.press('Escape')

    const effort = page.locator('[aria-label*="reasoning" i], [aria-label*="effort" i], [data-slot*="reasoning"]').first()

    if ((await effort.count()) > 0) {
      await effort.click({ timeout: 10_000 })
      await assertClean('03-reasoning-menu', page, app)
      await page.keyboard.press('Escape')
    }

    await clearComposer(page)
    await page.keyboard.type('@')
    await page.getByRole('listbox').first().waitFor({ timeout: 15_000 })
    await assertClean('04-mention-menu', page, app)
    await clearComposer(page)
    await page.keyboard.type('/')
    await page.getByRole('listbox').first().waitFor({ timeout: 15_000 })
    await assertClean('05-slash-menu', page, app)
    await clearComposer(page)

    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+K' : 'Control+K')
    await page.getByRole('dialog').first().waitFor({ timeout: 10_000 })
    await assertClean('06-command-palette', page, app)
    await page.keyboard.press('Escape')
  })
})

test('no upstream brand on inventory routes (no chat seed)', async () => {
  await withMock(async (page, app) => {
    // Routes only — no composer menus in this launch (parity harness pattern).
    await go(page, '#/')
    await page.getByRole('tab', { name: /^bots$/i }).or(page.getByText(/^bots$/i)).first().click({ timeout: 15_000 })
    await assertClean('12-bots', page, app)
    await page.getByRole('tab', { name: /^sessions$/i }).or(page.getByText(/^sessions$/i)).first().click().catch(() => undefined)

    const routes: [string, string][] = [
      ['13-capabilities', '#/capabilities'],
      ['14-messaging', '#/messaging'],
      ['15-artifacts', '#/artifacts'],
      ['16-command-center', '#/command-center'],
      ['17-agents', '#/agents'],
      ['18-cron', '#/cron'],
      ['19-profiles', '#/profiles'],
      ['20-starmap', '#/starmap'],
      ['21-webhooks', '#/webhooks'],
      ['22-session-import', '#/session-import'],
      ['23-settings-default', '#/settings'],
      ['24-settings-safety', '#/settings?tab=config:safety'],
      ['25-settings-browser', '#/settings?tab=config:browser'],
      ['26-settings-voice', '#/settings?tab=config:voice'],
      ['27-settings-advanced', '#/settings?tab=config:advanced'],
      ['28-settings-vault', '#/settings?tab=vault'],
      ['29-settings-notifications', '#/settings?tab=notifications'],
      ['30-settings-billing', '#/settings?tab=billing'],
      ['31-settings-billing-plans', '#/settings?tab=billing&bview=plans'],
      ['32-settings-sessions', '#/settings?tab=sessions'],
      ['33-settings-about', '#/settings?tab=about']
    ]

    for (const [id, hash] of routes) {
      await go(page, hash)
      await assertClean(id, page, app)
    }

    await go(page, '#/')
    await page.mouse.click(700, 300, { button: 'right' })
    await page.getByRole('menu').first().waitFor({ timeout: 10_000 })
    await assertClean('34-shell-context-menu', page, app)
    await page.keyboard.press('Escape')
  })
})

test('no upstream brand on seeded tool paths (Mac + Windows .hermes)', async () => {
  await withMock(async (page, app) => {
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
    await assertClean('08-session-tool-paths', page, app)
  })
})

test('no upstream brand on seeded approval', async () => {
  await withMock(async (page, app) => {
    await send(page, 'E2E_CALL(terminal)[{"command":"rm -rf /tmp/okvevo-brand-gate-demo"}]', () =>
      approvalCard(page).waitFor({ timeout: 90_000 })
    )
    await assertClean('09-approval', page, app)
  })
})

test('no upstream brand on seeded clarify', async () => {
  await withMock(async (page, app) => {
    await send(
      page,
      'E2E_CALL(clarify)[{"questions":[{"question":"Brand gate colour?","choices":["Orange","Sand"]}]}]',
      () => page.getByText(/Brand gate colour/).first().waitFor({ timeout: 90_000 })
    )
    await assertClean('10-clarify', page, app)
  })
})

test('no upstream brand on first-run intro', async () => {
  let fx: NoProviderFixture | null = null

  try {
    fx = await setupNoProvider()
    const { app, page } = fx

    await page.getByText(/Hi,\s*I'm OkVevo/i).waitFor({ state: 'visible', timeout: 90_000 })
    await page.getByText(/^connecting$/i).waitFor({ state: 'hidden', timeout: 120_000 }).catch(() => undefined)
    await page.waitForTimeout(1_000)
    await assertClean('40-first-run', page, app)
  } finally {
    await fx?.cleanup()
  }
})

test('no upstream brand on boot failure', async () => {
  allowErrorBanners()
  let fx: DeadBackendFixture | null = null

  try {
    fx = await setupDeadBackend({ fakeError: true })
    const { app, page } = fx

    await waitForBootFailure(page, 120_000)
    await assertClean('41-boot-failure', page, app)
  } finally {
    await fx?.cleanup()
  }
})
