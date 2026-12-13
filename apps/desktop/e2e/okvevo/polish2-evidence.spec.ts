/**
 * Polish2 UI evidence — mock backend past first-run setup.
 */
import * as fs from 'node:fs'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Page } from '@playwright/test'

import { type MockBackendFixture, setupMockBackend, waitForAppReady } from '../fixtures'
import { expect, test } from '../test'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DESKTOP_ROOT = path.resolve(__dirname, '../..')
const REPO_ROOT = path.resolve(DESKTOP_ROOT, '../..')
const OUT = path.join(REPO_ROOT, 'docs/okvevo/ui-revamp/references/polish2-screens')
const SETUP_TEXT = 'Set up OkVevo Desktop'

fs.mkdirSync(OUT, { recursive: true })

async function shot(page: Page, name: string) {
  await expect(page.getByText(SETUP_TEXT)).toHaveCount(0)
  const file = path.join(OUT, `${name}.png`)
  await page.screenshot({ path: file, animations: 'disabled', caret: 'hide' })
  console.log('wrote', file)
}

async function openNav(page: Page, label: string) {
  const btn = page.locator(`[data-sidebar='menu-button']`).filter({ hasText: label }).first()
  await btn.click({ timeout: 10_000, force: true })
  await page.waitForTimeout(2000)
}

test.describe('polish2 evidence', () => {
  test.setTimeout(420_000)

  test('capture surfaces', async () => {
    process.env.OKVEVO_BUILD_CHANNEL = 'internal'
    let fx: MockBackendFixture | null = null

    try {
      fx = await setupMockBackend({
        extraConfig: 'approvals:\n  mode: "off"\n'
      })
      delete process.env.OKVEVO_BUILD_CHANNEL
      await waitForAppReady(fx, 180_000)
      const { page, app } = fx
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect(page.getByText(SETUP_TEXT)).toHaveCount(0)

      await app.evaluate(({ BrowserWindow }) => {
        const w = BrowserWindow.getAllWindows()[0]
        w?.setBounds({ x: 40, y: 40, width: 1440, height: 900 })
        w?.show()
      })

      await shot(page, '01-chat')

      for (const [label, name, ready] of [
        ['Capabilities', '02-capabilities', "[data-slot='capabilities-page']"],
        ['Messaging', '03-messaging', "[data-slot='messaging-page']"],
        ['Artifacts', '04-artifacts', "[data-slot='artifacts-page']"]
      ] as const) {
        try {
          await openNav(page, label)
          await page.locator(ready).first().waitFor({ state: 'attached', timeout: 20_000 }).catch(() => {})
          await shot(page, name)
        } catch (err) {
          console.warn(`${name} skipped`, err)
        }
      }

      try {
        await openNav(page, 'Bots')
        await page.waitForTimeout(1500)
        await shot(page, '05-bots')

        const create = page.getByRole('button', { name: /new bot/i }).first()

        if (await create.isVisible({ timeout: 2000 }).catch(() => false)) {
          await create.click({ force: true })
          await page.waitForTimeout(1200)
          await shot(page, '06-new-bot')
          await page.keyboard.press('Escape')
        }
      } catch (err) {
        console.warn('bots skipped', err)
      }

      try {
        const right = page.locator('[data-titlebar-cluster="right"] button').first()

        if (await right.isVisible().catch(() => false)) {
          await right.click({ force: true })
          await page.waitForTimeout(900)
        }

        await openNav(page, 'New session')
        await shot(page, '07-right-sidebar-files-terminal')
      } catch (err) {
        console.warn('right-sidebar skipped', err)
      }
    } finally {
      await fx?.cleanup()
    }
  })
})
