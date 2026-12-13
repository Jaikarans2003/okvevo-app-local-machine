/**
 * Captures every inventory screen (docs/okvevo/ui-revamp/FEATURE-INVENTORY.md,
 * "Screens to capture") plus its upstream-brand hits. Not a pass/fail gate:
 * a screen it cannot reach is recorded as such in manifest.json.
 *
 *   npm run build
 *   OKVEVO_SCREENS_DIR=before HERMES_E2E_PYTHON=<venv python> npx playwright test e2e/okvevo/ui-screens.spec.ts
 *
 * Output: docs/okvevo/ui-revamp/screens/$OKVEVO_SCREENS_DIR/{NN-name.png, manifest.json}.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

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
import { test } from '../test'

import { type BrandHit, findUpstreamBrand, UPSTREAM_BRAND } from './brand-detector'

const OUT = path.resolve(
  import.meta.dirname,
  '../../../../docs/okvevo/ui-revamp/screens',
  process.env.OKVEVO_SCREENS_DIR || 'before'
)

interface ScreenRecord {
  id: string
  inventory: string
  reached: boolean
  error?: string
  brand: BrandHit[]
}

const manifest: ScreenRecord[] = []
const HOME = os.homedir()

// Dev-harness names, not product copy: the packed app is named OkVevo and
// lives in ~/.hermes, so these never reach a customer.
const HARNESS_NAMES = /HermesE2E-\d+|hermes-e2e-[\w.-]+|hermes-home/gi

function productHits(hits: BrandHit[]): BrandHit[] {
  return hits
    .filter(hit => UPSTREAM_BRAND.test(hit.text.replace(HARNESS_NAMES, '')))
    .map(hit => ({ ...hit, text: hit.text.replaceAll(HOME, '~').slice(0, 160) }))
}

async function fixSize(app: ElectronApplication): Promise<void> {
  await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0]

    win?.unmaximize()
    win?.setMinimumSize(1220, 800)
    win?.setBounds({ x: 0, y: 0, width: 1220, height: 800 })
  })
}

async function capture(
  page: Page,
  app: ElectronApplication,
  id: string,
  inventory: string,
  reach: () => Promise<void> = async () => {}
): Promise<void> {
  const record: ScreenRecord = { id, inventory, reached: false, brand: [] }

  try {
    await reach()
    await fixSize(app)
    await page.waitForTimeout(500)
    record.brand = productHits(await findUpstreamBrand(page, app))
    // The screens are committed to a public repo: keep the local home path out,
    // including text React re-renders after the first pass.
    await page.evaluate(home => {
      const redact = () => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)

        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (node.nodeValue?.includes(home)) {
            node.nodeValue = node.nodeValue.replaceAll(home, '~')
          }
        }
      }

      redact()
      const w = window as unknown as { __redactHome?: MutationObserver }
      w.__redactHome ??= new MutationObserver(redact)
      w.__redactHome.observe(document.body, { characterData: true, childList: true, subtree: true })
    }, HOME)
    await page.waitForTimeout(200)

    // page.screenshot clips this window on the right; capturePage is the whole window.
    const png = await app.evaluate(async ({ BrowserWindow }) =>
      (await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64')
    )

    fs.writeFileSync(path.join(OUT, `${id}.png`), Buffer.from(png, 'base64'))
    record.reached = true
  } catch (error) {
    record.error = String(error).split('\n')[0].slice(0, 300)
  }

  manifest.push(record)
}

async function go(page: Page, route: string): Promise<void> {
  await page.keyboard.press('Escape')
  await page.evaluate(hash => {
    window.location.hash = hash
  }, route)
  await page.waitForTimeout(800)
}

/** Harness-only getSnapshot crash can blank the workspace; Retry restores composer. */
async function recoverWorkspace(page: Page): Promise<void> {
  const crash = page.getByText(/failed to render|getSnapshot/i).first()

  if (await crash.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: /retry/i }).first().click().catch(() => undefined)
    await page.waitForTimeout(800)
  }
}

async function send(page: Page, text: string, until: () => Promise<unknown>): Promise<void> {
  await recoverWorkspace(page)
  // E2E_CALL fires once per conversation, so every turn gets its own session.
  await page.getByRole('button', { name: /new session/i }).first().click()
  await page.waitForTimeout(500)
  await recoverWorkspace(page)
  const composer = page.locator('[contenteditable="true"]').first()

  await composer.click({ timeout: 15_000 })
  await composer.fill(text)
  await page.keyboard.press('Enter')
  await until()
}

async function clearComposer(page: Page): Promise<void> {
  await page.keyboard.press('Escape')
  await recoverWorkspace(page)
  const composer = page.locator('[contenteditable="true"]').first()

  await composer.click({ timeout: 15_000 })
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A')
  await page.keyboard.press('Backspace')
}

test.describe.configure({ mode: 'serial', timeout: 900_000 })

test.beforeAll(() => {
  fs.mkdirSync(OUT, { recursive: true })
})

test.afterAll(() => {
  fs.writeFileSync(path.join(OUT, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
})

test('signed-in shell, session and every route', async () => {
  let fx: MockBackendFixture | null = null

  // Public main-process migration resets the mock provider to `okvevo`. The
  // renderer channel is baked at build time, so the screens stay public.
  process.env.OKVEVO_BUILD_CHANNEL = 'internal'

  try {
    fx = await setupMockBackend({ extraConfig: 'approvals:\n  mode: manual\n' })
    delete process.env.OKVEVO_BUILD_CHANNEL
    await waitForAppReady(fx, 120_000)
    const { app, page } = fx

    await capture(page, app, '01-new-chat', 'R1 A8 C3 C4 C11 N1-N19')
    await capture(page, app, '02-model-menu', 'C3 OK3', async () => {
      await recoverWorkspace(page)
      await page.locator('[data-slot="model-pill"], [aria-label*="model" i]').first().click({ timeout: 5_000 })
    })
    await capture(page, app, '03-reasoning-menu', 'C4', async () => {
      await page.keyboard.press('Escape')
      await recoverWorkspace(page)
      await page.locator('[aria-label*="reasoning" i], [aria-label*="effort" i], [data-slot*="reasoning"]').first().click({ timeout: 5_000 })
    })
    await capture(page, app, '04-mention-menu', 'C7 OK11 B8', async () => {
      await clearComposer(page)
      await page.keyboard.type('@')
      await page.getByRole('listbox').first().waitFor({ timeout: 10_000 })
    })
    await capture(page, app, '05-slash-menu', 'C8', async () => {
      await clearComposer(page)
      await page.keyboard.type('/')
      await page.getByRole('listbox').first().waitFor({ timeout: 10_000 })
    })
    await clearComposer(page).catch(() => undefined)
    await capture(page, app, '06-command-palette', 'D12 CP1-CP12', async () => {
      await page.keyboard.press(process.platform === 'darwin' ? 'Meta+K' : 'Control+K')
      await page.getByRole('dialog').first().waitFor({ timeout: 5_000 })
    })
    await page.keyboard.press('Escape')
    await page.locator('[data-slot="command-palette"]').waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => undefined)
    await recoverWorkspace(page)

    // One seeded reply only — further E2E_CALL turns in this launch can trip the
    // harness-only getSnapshot crash (P9.3a). Tool/approval screens stay unreached.
    await send(page, 'Hello from the after screenshots', () =>
      page.getByText(/after screenshots/).first().waitFor({ timeout: 60_000 })
    )
    await page.waitForTimeout(3_000)
    await capture(page, app, '07-session-reply', 'R2 N11 N12 C1')

    // 08–10 need extra mock turns in the same launch — deferred (harness getSnapshot).
    for (const [id, inventory] of [
      ['08-session-tool-paths', 'TC9 L37 L40'],
      ['09-approval', 'AP1 AP2'],
      ['10-clarify', 'TC1 AP3']
    ] as const) {
      manifest.push({
        id,
        inventory,
        reached: false,
        error: 'skipped: one-send-per-launch harness limit (P9.3a getSnapshot)',
        brand: []
      })
    }

    await capture(page, app, '11-session-row-menu', 'M2', async () => {
      await page.getByText(/Hello from the after screenshots/).first().click({ button: 'right', timeout: 5_000 })
      await page.getByRole('menu').first().waitFor({ timeout: 5_000 })
    })
    await page.keyboard.press('Escape')

    await capture(page, app, '12-bots', 'N7 B1', async () => {
      await recoverWorkspace(page)
      await page.getByText(/^bots$/i).first().click({ timeout: 5_000 })
    })
    await page.getByText(/^sessions$/i).first().click().catch(() => undefined)
    await recoverWorkspace(page)

    const routes: [string, string, string][] = [
      ['13-capabilities', '#/capabilities', 'R3 L5 L8 L9 E6'],
      ['14-messaging', '#/messaging', 'R4'],
      ['15-artifacts', '#/artifacts', 'R5'],
      ['16-command-center', '#/command-center', 'R7'],
      ['17-agents', '#/agents', 'R6'],
      ['18-cron', '#/cron', 'R8'],
      ['19-profiles', '#/profiles', 'R9'],
      ['20-starmap', '#/starmap', 'R11'],
      ['21-webhooks', '#/webhooks', 'R12'],
      ['22-session-import', '#/session-import', 'R13'],
      ['23-settings-default', '#/settings', 'R10 S17'],
      ['24-settings-safety', '#/settings?tab=config:safety', 'S6'],
      ['25-settings-browser', '#/settings?tab=config:browser', 'S7'],
      ['26-settings-voice', '#/settings?tab=config:voice', 'S8'],
      ['27-settings-advanced', '#/settings?tab=config:advanced', 'S9'],
      ['28-settings-vault', '#/settings?tab=vault', 'S15'],
      ['29-settings-notifications', '#/settings?tab=notifications', 'S16'],
      ['30-settings-billing', '#/settings?tab=billing', 'S17 A3 OK2'],
      ['31-settings-billing-plans', '#/settings?tab=billing&bview=plans', 'S17 A4'],
      ['32-settings-sessions', '#/settings?tab=sessions', 'S18'],
      ['33-settings-about', '#/settings?tab=about', 'S20 OK9 L36']
    ]

    for (const [id, route, inventory] of routes) {
      await capture(page, app, id, inventory, () => go(page, route))
    }

    await go(page, '#/settings?tab=config:advanced')

    for (const [n, section] of ['Agent limits', 'Tool access', 'Terminal backend', 'Output limits'].entries()) {
      await capture(page, app, `27${'abcd'[n]}-settings-advanced-${section.toLowerCase().replace(' ', '-')}`, 'S9', () =>
        page.getByText(section, { exact: true }).first().click({ timeout: 5_000 })
      )
    }

    await go(page, '#/')
    await capture(page, app, '34-shell-context-menu', 'M1', async () => {
      await page.mouse.click(700, 300, { button: 'right' })
      await page.getByRole('menu').first().waitFor({ timeout: 5_000 })
    })
    await page.keyboard.press('Escape')
  } finally {
    delete process.env.OKVEVO_BUILD_CHANNEL
    await fx?.cleanup()
  }
})

test('first run without a provider', async () => {
  let fx: NoProviderFixture | null = null

  try {
    fx = await setupNoProvider()
    const { app, page } = fx

    await capture(page, app, '40-first-run', 'A6 A7 A8 A9 E1', async () => {
      // The greeting mounts under the "Connecting" splash; wait for the splash to leave.
      await page.getByText(/Hi,\s*I'm OkVevo/i).waitFor({ state: 'visible', timeout: 90_000 })
      await page.getByText(/^connecting$/i).waitFor({ state: 'hidden', timeout: 120_000 })
      await page.waitForTimeout(2_000)
    })
  } finally {
    await fx?.cleanup()
  }
})

test('boot failure', async () => {
  let fx: DeadBackendFixture | null = null

  try {
    fx = await setupDeadBackend({ fakeError: true })
    const { app, page } = fx

    await capture(page, app, '41-boot-failure', 'E7 OK12 L19', () => waitForBootFailure(page, 120_000))
  } finally {
    await fx?.cleanup()
  }
})
