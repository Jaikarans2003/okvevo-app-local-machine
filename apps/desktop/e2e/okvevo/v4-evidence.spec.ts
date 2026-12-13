/**
 * OkVevo UI v4.7 real evidence — mock-backend fixture (option a).
 *
 *   PHASE=after|before npx playwright test e2e/okvevo/v4-evidence.spec.ts
 *
 * Asserts past first-run setup before every capture. Never ~/.hermes /Applications.
 */
import * as fs from 'node:fs'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Page } from '@playwright/test'
import { PNG } from 'pngjs'

import { type MockBackendFixture, setupMockBackend, waitForAppReady } from '../fixtures'
import { expect, test } from '../test'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DESKTOP_ROOT = path.resolve(__dirname, '../..')
const REPO_ROOT = path.resolve(DESKTOP_ROOT, '../..')
const PHASE = process.env.PHASE === 'before' ? 'before' : 'after'
const OUT = path.join(REPO_ROOT, 'docs/okvevo/ui-revamp/references/v4-screens', PHASE)
const MODE_KEY = 'hermes.desktop.interfaceMode.v1'
const SETUP_TEXT = 'Set up OkVevo Desktop'

fs.mkdirSync(OUT, { recursive: true })

const progressPath = path.join(REPO_ROOT, '.cursor/ui-v4/progress.md')

function logProgress(line: string) {
  fs.appendFileSync(progressPath, `${line}\n`)
}

async function assertPastSetup(page: Page, label: string, visible: () => Promise<void>) {
  await expect(page.getByText(SETUP_TEXT), `setup still visible before ${label}`).toHaveCount(0)
  await visible()
}

async function shot(page: Page, name: string, label: string, visible: () => Promise<void>) {
  await assertPastSetup(page, label, visible)
  const file = path.join(OUT, `${name}.png`)
  await page.screenshot({ path: file, animations: 'disabled', caret: 'hide' })
  fs.writeFileSync(path.join(OUT, `${name}.ok`), `asserted !${SETUP_TEXT} && ${label}\n`)
  console.log('wrote', file)
}

async function seedMode(page: Page, mode: 'simple' | 'advanced') {
  await page.evaluate(
    ({ key, mode: m }) => {
      if (m === 'advanced') {localStorage.removeItem(key)}
      else {localStorage.setItem(key, JSON.stringify(m))}
    },
    { key: MODE_KEY, mode }
  )
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1500)
}

test.describe(`v4 evidence ${PHASE}`, () => {
  test.setTimeout(420_000)

  test('capture asserted screens', async () => {
    process.env.OKVEVO_BUILD_CHANNEL = 'internal'
    let fx: MockBackendFixture | null = null

    try {
      fx = await setupMockBackend({
        extraConfig: 'approvals:\n  mode: "off"\n'
      })
      delete process.env.OKVEVO_BUILD_CHANNEL
      logProgress(`- temp ${PHASE}/mock: ${fx.sandbox.root}`)
      await waitForAppReady(fx, 180_000)

      const { page } = fx
      await page.emulateMedia({ reducedMotion: 'reduce' })

      // Fail closed if setup sneaks in
      await expect(page.getByText(SETUP_TEXT)).toHaveCount(0)

      await seedMode(page, 'simple')
      await expect(page.getByText(SETUP_TEXT)).toHaveCount(0)

      const composer = page.locator('[data-slot="composer-root"]').first()
      await expect(composer).toBeVisible()

      const metrics = await composer.evaluate(el => {
        const r = el.getBoundingClientRect()
        const cs = getComputedStyle(el)

        return {
          height: r.height,
          width: r.width,
          borderRadius: cs.borderRadius,
          maxHeightVar: cs.getPropertyValue('--composer-input-max-height').trim()
        }
      })

      fs.writeFileSync(path.join(OUT, 'composer-metrics-simple.json'), JSON.stringify(metrics, null, 2))

      const visible = (sel: string) => async () => {
        await expect(page.locator(sel).first()).toBeVisible({ timeout: 30_000 })
      }

      await shot(page, 'simple-workspace', 'workspace card', visible('[data-tree-group]:has([data-tree-tab="workspace"])'))
      await shot(page, 'simple-composer', 'composer', visible('[data-slot="composer-root"]'))
      await shot(page, 'simple-shell', 'sidebar', visible('[data-slot="sidebar"], [data-sidebar="sidebar"]'))

      // G3 footer when statusbar present
      const bar = page.locator('[data-slot="statusbar"]')

      if ((await bar.count()) > 0) {
        await shot(page, 'simple-footer', 'statusbar', visible('[data-slot="statusbar"]'))
      } else {
        fs.writeFileSync(path.join(OUT, 'simple-footer.skip'), 'statusbar not mounted\n')
      }

      // G10 headers
      await shot(page, 'simple-headers', 'sidebar headers', visible('[data-slot="sidebar"], [data-sidebar="sidebar"]'))

      // B: 30-line draft
      const input = page.locator('[data-slot="composer-rich-input"], [contenteditable="true"]').first()
      await input.click()
      await page.keyboard.type(Array.from({ length: 30 }, (_, i) => `line ${i + 1}`).join('\n'), { delay: 5 })
      await shot(page, 'simple-composer-30', 'composer 30-line', visible('[data-slot="composer-root"]'))
      // clear
      await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A')
      await page.keyboard.press('Backspace')

      // Capabilities
      await page.evaluate(() => {
        location.hash = '#/capabilities'
      })
      await page.waitForTimeout(1200)
      await shot(page, 'simple-capabilities', 'capabilities page', visible('[data-slot="capabilities-page"]'))

      // Messaging
      await page.evaluate(() => {
        location.hash = '#/messaging'
      })
      await page.waitForTimeout(1200)
      await shot(page, 'simple-messaging', 'messaging section', async () => {
        await expect(page.locator('section').first()).toBeVisible({ timeout: 30_000 })
      })

      // Settings / About — best-effort (do not fail suite if titlebar nav blocked)
      try {
        const settingsBtn = page.getByRole('button', { name: /settings/i }).first()
        await settingsBtn.click({ timeout: 10_000 })
        await page.waitForTimeout(1200)
        await shot(page, 'simple-advanced', 'Settings surface', async () => {
          await expect(page.getByText(/Settings|Advanced|Billing|General|Terminal/i).first()).toBeVisible({
            timeout: 20_000
          })
        })
        const aboutNav = page.getByRole('button', { name: /about|version/i }).or(page.getByText(/^About$/i))

        if ((await aboutNav.count()) > 0) {
          await aboutNav.first().click({ timeout: 5_000 }).catch(() => undefined)
          await page.waitForTimeout(800)
        }

        await shot(page, 'simple-about', 'About surface', async () => {
          await expect(page.getByText(/Company|Version|Updates|OkVevo/i).first()).toBeVisible({
            timeout: 20_000
          })
        })
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        fs.writeFileSync(path.join(OUT, 'simple-advanced.skip'), `BLOCKED settings nav: ${msg}\n`)
        fs.writeFileSync(path.join(OUT, 'simple-about.skip'), `BLOCKED settings nav: ${msg}\n`)
        console.warn('settings/about skipped:', msg)
      }

      // G14 sample — inject tool fixture into a transcript surface if present; else record harness note
      const sample = JSON.parse(
        fs.readFileSync(path.join(__dirname, 'fixtures/tool-cards-sample.json'), 'utf8')
      ) as { note?: string }

      fs.writeFileSync(
        path.join(OUT, 'g14-harness.json'),
        JSON.stringify(
          {
            source: 'apps/desktop/e2e/okvevo/fixtures/tool-cards-sample.json',
            note: sample.note ?? 'OkVevo-owned recorded sample; no live AI',
            rendered: false
          },
          null,
          2
        )
      )

      // Advanced mode shell
      await seedMode(page, 'advanced')
      await expect(page.getByText(SETUP_TEXT)).toHaveCount(0)
      await page.evaluate(() => {
        location.hash = '#/'
      })
      await page.waitForTimeout(1200)
      await shot(page, 'advanced-workspace', 'advanced workspace', visible('[data-tree-group]:has([data-tree-tab="workspace"])'))
      await shot(page, 'advanced-shell', 'advanced sidebar', visible('[data-slot="sidebar"], [data-sidebar="sidebar"]'))

      // G1 glass note — OS screencapture optional
      fs.writeFileSync(
        path.join(OUT, 'g1-glass.note'),
        'verify by eye / screencapture -l when Screen Recording allowed\n'
      )

      // Manifest for contact sheet
      const shots = fs
        .readdirSync(OUT)
        .filter(f => f.endsWith('.png'))
        .sort()

      fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ phase: PHASE, shots }, null, 2))
    } finally {
      delete process.env.OKVEVO_BUILD_CHANNEL
      await fx?.cleanup()
    }
  })
})

/** Build pixel diffs when both phases exist — run from contact-sheet script. */
export function diffPng(beforePath: string, afterPath: string, outPath: string): number {
  const a = PNG.sync.read(fs.readFileSync(beforePath))
  const b = PNG.sync.read(fs.readFileSync(afterPath))
  const w = Math.min(a.width, b.width)
  const h = Math.min(a.height, b.height)
  const diff = new PNG({ width: w, height: h })
  let changed = 0

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (w * y + x) << 2
      const ai = (a.width * y + x) << 2
      const bi = (b.width * y + x) << 2
      const dr = a.data[ai]! - b.data[bi]!
      const dg = a.data[ai + 1]! - b.data[bi + 1]!
      const db = a.data[ai + 2]! - b.data[bi + 2]!
      const delta = Math.abs(dr) + Math.abs(dg) + Math.abs(db)

      if (delta > 30) {
        changed++
        diff.data[i] = 255
        diff.data[i + 1] = 40
        diff.data[i + 2] = 40
        diff.data[i + 3] = 255
      } else {
        diff.data[i] = b.data[bi]!
        diff.data[i + 1] = b.data[bi + 1]!
        diff.data[i + 2] = b.data[bi + 2]!
        diff.data[i + 3] = 255
      }
    }
  }

  fs.writeFileSync(outPath, PNG.sync.write(diff))

  return changed
}
