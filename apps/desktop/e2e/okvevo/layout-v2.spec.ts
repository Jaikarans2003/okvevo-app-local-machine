/**
 * Layout v2 smoke — radii / strip / reduced-motion still / sash tokens.
 *
 * Full visual judge runs separately. This gate catches regressions that
 * unit CSS tests cannot see (Playwright DOM + reducedMotion).
 *
 *   npm run build
 *   HERMES_E2E_PYTHON=<repo>/.venv/bin/python npx playwright test e2e/okvevo/layout-v2.spec.ts
 */
import type { Page } from '@playwright/test'

import { type MockBackendFixture, setupMockBackend, waitForAppReady } from '../fixtures'
import { expect, test } from '../test'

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

test.describe('Layout v2', () => {
  test('main zone has start-edge radii; sash hover is not orange accent', async () => {
    await withMock(async page => {
      await page.waitForTimeout(500)

      // Pane-id locator (F0) — works in Simple (random g-…) and Advanced (grp-*).
      const main = page.locator('[data-tree-group]:has([data-tree-tab="workspace"])').first()

      await expect(main).toBeVisible({ timeout: 30_000 })

      const radii = await main.evaluate(el => {
        const s = getComputedStyle(el)

        return {
          startStart: s.borderStartStartRadius,
          endStart: s.borderEndStartRadius,
          sashHover: getComputedStyle(document.documentElement).getPropertyValue('--ui-sash-hover-border').trim()
        }
      })

      expect(radii.startStart).not.toBe('0px')
      expect(radii.endStart).not.toBe('0px')
      expect(radii.sashHover).not.toMatch(/#ff6d1f|#ff6f20/i)

      // 5.1 elevated opaque card (pane-id)
      const card = await main.evaluate(el => {
        const s = getComputedStyle(el)

        return { bg: s.backgroundColor, z: s.zIndex, border: s.borderTopWidth }
      })

      expect(card.border).not.toBe('0px')
      expect(card.z === 'auto' || Number(card.z) >= 1).toBe(true)

      // L3: left = sidebar + account + settings; right = HUD + right-sidebar (no layout/flip).
      const left = await page.locator('[data-titlebar-cluster="left"] button').evaluateAll(els =>
        els.map(e => (e.getAttribute('aria-label') || e.textContent || '').toLowerCase())
      )

      const right = await page.locator('[data-titlebar-cluster="right"] button').evaluateAll(els =>
        els.map(e => (e.getAttribute('aria-label') || e.textContent || '').toLowerCase())
      )

      const blob = [...left, ...right].join(' ')

      expect(blob).not.toMatch(/layout editor|flip pane/)
      expect(left.some(l => /sidebar/.test(l))).toBe(true)
      expect(left.some(l => /sign in|sign out/.test(l))).toBe(true)
      expect(left.some(l => /settings/.test(l))).toBe(true)
      expect(right.some(r => /hud/.test(r))).toBe(true)
      expect(right.some(r => /right sidebar|preview|files/.test(r) || /sidebar/.test(r))).toBe(true)
    })
  })

  test('reduced motion serves intro still', async () => {
    await withMock(async page => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.waitForTimeout(500)

      const img = page.locator('[data-slot="aui_intro"] img').first()

      if ((await img.count()) === 0) {
        test.skip(true, 'empty intro not on screen (session already has history)')

        return
      }

      await expect
        .poll(async () => img.evaluate(el => (el as HTMLImageElement).currentSrc), { timeout: 10_000 })
        .toMatch(/okvevo-intro-still/i)
    })
  })
})
