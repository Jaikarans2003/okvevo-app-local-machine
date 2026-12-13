/**
 * P9.3a — minimal repro for workspace getSnapshot / Maximum update depth crash.
 *
 * Harness-only: Karan verified the real staging app (packaged + real backend)
 * does not crash on "Hello" (2026-12-02). Kept as fixme so we still have the
 * failing mock-path signal for a post-launch investigation.
 *
 *   npm run build
 *   HERMES_E2E_PYTHON=<repo>/.venv/bin/python npx playwright test e2e/okvevo/repro-workspace-crash.spec.ts
 */
import type { Page } from '@playwright/test'

import { type MockBackendFixture, setupMockBackend, waitForAppReady } from '../fixtures'
import { expect, test } from '../test'

const CRASH_UI = /failed to render|Maximum update depth|getSnapshot should be cached/i
const CRASH_CONSOLE = /Maximum update depth exceeded|getSnapshot should be cached/i

function attachConsoleWatch(page: Page, hits: string[]): void {
  page.on('console', msg => {
    const text = msg.text()

    if (CRASH_CONSOLE.test(text)) {
      hits.push(text.slice(0, 240))
    }
  })
  page.on('pageerror', err => {
    const text = String(err?.message ?? err)

    if (CRASH_CONSOLE.test(text)) {
      hits.push(text.slice(0, 240))
    }
  })
}

test.describe.configure({ mode: 'serial', timeout: 300_000 })

test.fixme('workspace stays up after one Hello (no getSnapshot depth loop)', {
  annotation: {
    type: 'issue',
    description: 'harness-only crash; real app OK per Karan 2026-12-02',
  },
}, async () => {
  let fx: MockBackendFixture | null = null
  const consoleHits: string[] = []

  process.env.OKVEVO_BUILD_CHANNEL = 'internal'

  try {
    fx = await setupMockBackend({ extraConfig: 'approvals:\n  mode: manual\n' })
    delete process.env.OKVEVO_BUILD_CHANNEL
    await waitForAppReady(fx, 120_000)
    const { page } = fx

    attachConsoleWatch(page, consoleHits)

    const composer = page.locator('[contenteditable="true"]').first()

    await composer.click({ timeout: 30_000 })
    await composer.fill('Hello workspace crash repro')
    await page.keyboard.press('Enter')
    await page.getByText(/Hello workspace crash repro/).first().waitFor({ timeout: 60_000 })
    await page.waitForTimeout(8_000)

    const uiHits = await page.getByText(CRASH_UI).count()

    expect(uiHits, `workspace crash UI visible (${uiHits})`).toBe(0)
    expect(consoleHits, `console depth/getSnapshot hits:\n${consoleHits.join('\n')}`).toEqual([])
  } finally {
    delete process.env.OKVEVO_BUILD_CHANNEL
    await fx?.cleanup()
  }
})
