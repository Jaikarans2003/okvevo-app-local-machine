/**
 * A2 — Capabilities page-tabs never intersect titlebar control zones and stay
 * window-centered (±2px) at 900 / 1280 / 1920 × sidebar open/closed.
 *
 *   npm run build
 *   HERMES_E2E_PYTHON=<repo>/.venv/bin/python npx playwright test e2e/okvevo/capabilities-tab-insets.spec.ts
 */
import type { ElectronApplication, Page } from '@playwright/test'

import { type MockBackendFixture, setupMockBackend, waitForAppReady } from '../fixtures'
import { expect, test } from '../test'

const WIDTHS = [900, 1280, 1920] as const

async function withMock(run: (page: Page, app: ElectronApplication) => Promise<void>): Promise<void> {
  let fx: MockBackendFixture | null = null

  process.env.OKVEVO_BUILD_CHANNEL = 'public'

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

async function openCapabilities(page: Page): Promise<void> {
  await page.evaluate(() => {
    location.hash = '#/capabilities'
  })
  await expect(page.locator('[data-slot="capabilities-page"]')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('[data-tour="page-tabs"]')).toBeVisible({ timeout: 15_000 })
}

async function setWindowWidth(app: ElectronApplication, width: number): Promise<void> {
  await app.evaluate(({ BrowserWindow }, w) => {
    const win = BrowserWindow.getAllWindows()[0]
    win?.setBounds({ x: 40, y: 40, width: w, height: 900 })
    win?.show()
  }, width)
}

async function setSidebarOpen(page: Page, open: boolean): Promise<void> {
  const toggle = page
    .locator('[data-titlebar-cluster="left"] button')
    .filter({ hasText: /sidebar/i })
    .or(page.getByRole('button', { name: /hide sidebar|show sidebar/i }))
    .first()

  if ((await toggle.count()) === 0) {
    return
  }

  const label = ((await toggle.getAttribute('aria-label')) || (await toggle.textContent()) || '').toLowerCase()
  const isHidden = /show sidebar/.test(label)
  const wantClick = open ? isHidden : !isHidden

  if (wantClick) {
    await toggle.click()
    await page.waitForTimeout(300)
  }
}

function boxesIntersect(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
): boolean {
  return !(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y)
}

test.describe('Capabilities tab insets (A2)', () => {
  for (const width of WIDTHS) {
    test(`tabs centered and clear of titlebar tools at ${width}px`, async () => {
      await withMock(async (page, app) => {
        await setWindowWidth(app, width)
        await openCapabilities(page)

        for (const sidebarOpen of [true, false]) {
          await setSidebarOpen(page, sidebarOpen)

          const tabs = page.locator('[data-slot="capabilities-page"] [data-tour="page-tabs"]')
          await expect(tabs).toBeVisible()

          // Compare in the same CSS-pixel space (zoom-safe). Window getBounds
          // includes chrome and disagrees with page coords under LOCKED_ZOOM.
          const geometry = await page.evaluate(() => {
            const el = document.querySelector(
              '[data-slot="capabilities-page"] [data-tour="page-tabs"]'
            )
            if (!(el instanceof HTMLElement)) {
              return null
            }
            const tab = el.getBoundingClientRect()
            const left = document
              .querySelector('[data-titlebar-cluster="left"]')
              ?.getBoundingClientRect()
            const right = document
              .querySelector('[data-titlebar-cluster="right"]')
              ?.getBoundingClientRect()
            return {
              tab: { x: tab.x, y: tab.y, width: tab.width, height: tab.height },
              windowCenter: window.innerWidth / 2,
              left: left
                ? { x: left.x, y: left.y, width: left.width, height: left.height }
                : null,
              right: right
                ? { x: right.x, y: right.y, width: right.width, height: right.height }
                : null
            }
          })
          expect(geometry).toBeTruthy()
          if (!geometry) {
            return
          }

          const tabCenter = geometry.tab.x + geometry.tab.width / 2
          expect(Math.abs(tabCenter - geometry.windowCenter)).toBeLessThanOrEqual(2)

          for (const side of ['left', 'right'] as const) {
            const clusterBox = geometry[side]
            if (!clusterBox || clusterBox.width === 0) {
              continue
            }
            expect(
              boxesIntersect(geometry.tab, clusterBox),
              `page-tabs intersect titlebar ${side} cluster (sidebarOpen=${sidebarOpen})`
            ).toBe(false)
          }
        }
      })
    })
  }
})
