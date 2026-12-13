/**
 * P9.4 — Ubuntu / Ubuntu Mono only (PROMPT Addendum 2B / progress P9.4).
 *
 * On every inventory screen: visible elements' computed font-family must start
 * with Ubuntu or Ubuntu Mono, and `document.fonts.check` confirms the bundled
 * faces loaded. Glyph-coverage fallbacks (emoji, CJK) may follow Ubuntu in the
 * stack; the primary family must still be Ubuntu*.
 *
 * Harness pattern matches P9.2/P9.3: OKVEVO_BUILD_CHANNEL=internal; one
 * scripted turn per NEW session; no second send in the same mock launch.
 *
 *   npm run build
 *   HERMES_E2E_PYTHON=<repo>/.venv/bin/python npx playwright test e2e/okvevo/ubuntu-fonts.spec.ts
 */
import type { Page } from '@playwright/test'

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

interface FontHit {
  tag: string
  family: string
  sample: string
}

async function go(page: Page, hash: string): Promise<void> {
  await page.keyboard.press('Escape').catch(() => undefined)
  await page.keyboard.press('Escape').catch(() => undefined)
  await page.evaluate(h => {
    window.location.hash = h
  }, hash)
  await page.waitForTimeout(700)
}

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

async function assertUbuntuFonts(label: string, page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready).catch(() => undefined)

  const loaded = await page.evaluate(() => ({
    ubuntu: document.fonts.check('16px Ubuntu'),
    mono: document.fonts.check('16px "Ubuntu Mono"')
  }))

  expect(loaded, `${label}: bundled Ubuntu faces not loaded`).toEqual({ ubuntu: true, mono: true })

  const bad = await page.evaluate(() => {
    const ok = /^(["']?)Ubuntu(\s+Mono)?\1(\s|,|$)/i
    const hits: FontHit[] = []
    const walk = document.body.querySelectorAll('*')

    for (const el of walk) {
      if (!(el instanceof HTMLElement)) {
        continue
      }

      const tag = el.tagName.toLowerCase()

      if (tag === 'script' || tag === 'style' || tag === 'svg' || tag === 'path' || tag === 'img') {
        continue
      }

      const style = window.getComputedStyle(el)

      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        continue
      }

      const rect = el.getBoundingClientRect()

      if (rect.width < 1 || rect.height < 1) {
        continue
      }

      const family = style.fontFamily.trim()

      if (!family || ok.test(family)) {
        continue
      }

      hits.push({
        tag,
        family: family.slice(0, 120),
        sample: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 60)
      })

      if (hits.length >= 12) {
        break
      }
    }

    return hits
  })

  expect(bad, `${label}: non-Ubuntu fonts:\n${bad.map(h => `  <${h.tag}> ${h.family} — ${h.sample}`).join('\n')}`).toEqual([])
}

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

test.describe.configure({ mode: 'serial', timeout: 900_000 })

test('ubuntu fonts on composer menus (no chat seed)', async () => {
  await withMock(async page => {
    await go(page, '#/')
    await assertUbuntuFonts('01-new-chat', page)

    const modelPill = page.locator('[data-slot="model-pill"], [aria-label*="model" i], button:has-text("Mock Model")').first()

    await modelPill.waitFor({ state: 'visible', timeout: 30_000 })
    await modelPill.click({ timeout: 15_000 })
    await assertUbuntuFonts('02-model-menu', page)
    await page.keyboard.press('Escape')

    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+K' : 'Control+K')
    await page.getByRole('dialog').first().waitFor({ timeout: 10_000 })
    await assertUbuntuFonts('06-command-palette', page)
    await page.keyboard.press('Escape')
  })
})

test('ubuntu fonts on inventory routes (no chat seed)', async () => {
  await withMock(async page => {
    await go(page, '#/')
    await page.getByRole('tab', { name: /^bots$/i }).or(page.getByText(/^bots$/i)).first().click({ timeout: 15_000 })
    await assertUbuntuFonts('12-bots', page)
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
      await assertUbuntuFonts(id, page)
    }
  })
})

test('ubuntu fonts on seeded reply', async () => {
  await withMock(async page => {
    await send(page, 'Font gate hello', () => page.getByText(/Font gate hello/).first().waitFor({ timeout: 60_000 }))
    await assertUbuntuFonts('07-session-reply', page)
  })
})

test('ubuntu fonts on first-run intro', async () => {
  let fx: NoProviderFixture | null = null

  try {
    fx = await setupNoProvider()
    const { page } = fx

    await page.getByText(/Hi,\s*I'm OkVevo/i).waitFor({ state: 'visible', timeout: 90_000 })
    await page.getByText(/^connecting$/i).waitFor({ state: 'hidden', timeout: 120_000 }).catch(() => undefined)
    await page.waitForTimeout(1_000)
    await assertUbuntuFonts('40-first-run', page)
  } finally {
    await fx?.cleanup()
  }
})

test('ubuntu fonts on boot failure', async () => {
  allowErrorBanners()
  let fx: DeadBackendFixture | null = null

  try {
    fx = await setupDeadBackend({ fakeError: true })
    const { page } = fx

    await waitForBootFailure(page, 120_000)
    await assertUbuntuFonts('41-boot-failure', page)
  } finally {
    await fx?.cleanup()
  }
})
