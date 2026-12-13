/**
 * P9.5 — accessibility gate (PROMPT §P9 / progress P9.5).
 *
 * - Keyboard-only walk through main shell flows with a visible focus ring
 *   (WCAG 2.4.7) that is not fully obscured (2.4.11).
 * - Interactive targets ≥ 24×24 CSS px (2.5.8) on the home + settings surfaces.
 * - `@axe-core/playwright` is not installed — skipped (PROMPT: only if present).
 * - Contrast is covered by `scripts/okvevo/check_contrast.mjs` (run in this gate).
 *
 * Harness: OKVEVO_BUILD_CHANNEL=internal; no chat seed (avoid getSnapshot crash).
 *
 *   HERMES_E2E_PYTHON=<repo>/.venv/bin/python npx playwright test e2e/okvevo/a11y.spec.ts
 */
import { execFileSync } from 'node:child_process'
import path from 'node:path'

import type { Page } from '@playwright/test'

import { type MockBackendFixture, setupMockBackend, waitForAppReady } from '../fixtures'
import { expect, test } from '../test'

// e2e/okvevo → e2e → desktop → apps → repo root
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..', '..')

async function go(page: Page, hash: string): Promise<void> {
  await page.keyboard.press('Escape').catch(() => undefined)
  await page.evaluate(h => {
    window.location.hash = h
  }, hash)
  await page.waitForTimeout(500)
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

/** Focused element must paint a visible ring and not sit entirely under another layer. */
async function assertFocusVisible(page: Page, label: string): Promise<void> {
  const info = await page.evaluate(() => {
    const el = document.activeElement

    if (!(el instanceof HTMLElement) || el === document.body) {
      return { ok: false, reason: 'no focused control' }
    }

    const style = window.getComputedStyle(el)
    const outlineW = Number.parseFloat(style.outlineWidth || '0')
    const outlineStyle = style.outlineStyle
    const boxShadow = style.boxShadow || 'none'
    const hasRing =
      (outlineStyle !== 'none' && outlineW >= 1) ||
      (boxShadow !== 'none' && boxShadow !== 'rgba(0, 0, 0, 0) 0px 0px 0px 0px')

    if (!hasRing) {
      // :focus-visible may live on a parent chrome (composer surface).
      let parent: HTMLElement | null = el.parentElement
      let parentRing = false

      while (parent && parent !== document.body) {
        const ps = window.getComputedStyle(parent)
        const ow = Number.parseFloat(ps.outlineWidth || '0')

        if ((ps.outlineStyle !== 'none' && ow >= 1) || (ps.boxShadow !== 'none' && ps.boxShadow.includes('rgb'))) {
          parentRing = true
          break
        }

        parent = parent.parentElement
      }

      if (!parentRing) {
        return { ok: false, reason: `no visible focus ring on <${el.tagName.toLowerCase()}>` }
      }
    }

    const rect = el.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const top = document.elementFromPoint(cx, cy)
    const obscured =
      top !== null &&
      top !== el &&
      !el.contains(top) &&
      !(top instanceof HTMLElement && top.contains(el))

    if (obscured) {
      return {
        ok: false,
        reason: `focus obscured by <${(top as Element).tagName.toLowerCase()}> at center`
      }
    }

    return { ok: true, reason: '' }
  })

  expect(info.ok, `${label}: ${info.reason}`).toBe(true)
}

async function assertMinTargets(page: Page, label: string): Promise<void> {
  const small = await page.evaluate(() => {
    const MIN = 24
    const out: { name: string; w: number; h: number }[] = []
    const nodes = document.querySelectorAll(
      'button, a[href], [role="button"], [role="tab"], [role="menuitem"], input, textarea, [contenteditable="true"]'
    )

    for (const node of nodes) {
      if (!(node instanceof HTMLElement)) {
        continue
      }

      const style = window.getComputedStyle(node)

      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        continue
      }

      const rect = node.getBoundingClientRect()

      if (rect.width < 1 || rect.height < 1) {
        continue
      }

      // Compare rounded CSS px so sub-pixel layout (23.6 → 24) does not false-fail.
      const w = Math.round(rect.width)
      const h = Math.round(rect.height)

      if (w < MIN || h < MIN) {
        const name =
          node.getAttribute('aria-label') ||
          node.getAttribute('title') ||
          node.innerText?.trim().slice(0, 40) ||
          node.tagName.toLowerCase()

        out.push({ name, w, h })
        if (out.length >= 10) {
          break
        }
      }
    }

    return out
  })

  expect(
    small,
    `${label}: targets under 24×24:\n${small.map(t => `  ${t.name} ${t.w}×${t.h}`).join('\n')}`
  ).toEqual([])
}

test.describe.configure({ mode: 'serial', timeout: 600_000 })

test('contrast script still passes', () => {
  execFileSync('node', [path.join(REPO_ROOT, 'scripts/okvevo/check_contrast.mjs')], {
    cwd: REPO_ROOT,
    stdio: 'pipe',
    encoding: 'utf8'
  })
})

test('keyboard pass: shell, settings, bots with visible unobscured focus', async () => {
  await withMock(async page => {
    await go(page, '#/')

    // Tab until something interactive owns focus, then assert the ring.
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      const tag = await page.evaluate(() => document.activeElement?.tagName?.toLowerCase() ?? 'body')

      if (tag !== 'body') {
        break
      }
    }

    await assertFocusVisible(page, 'home-tab')
    await assertMinTargets(page, 'home')

    // Open command palette via keyboard, then leave.
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+K' : 'Control+K')
    await page.getByRole('dialog').first().waitFor({ timeout: 10_000 })
    await page.keyboard.press('Tab')
    await assertFocusVisible(page, 'palette')
    await page.keyboard.press('Escape')
    await page.locator('[data-slot="command-palette"]').waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => undefined)

    await go(page, '#/settings')
    await page.locator('[data-overlay-surface]').waitFor({ timeout: 10_000 })
    // FocusScope autofocuses the first tabbable; Tab once more to exercise the trap.
    await page.keyboard.press('Tab')
    await assertFocusVisible(page, 'settings-tab')
    await assertMinTargets(page, 'settings')

    await go(page, '#/')
    await page.getByRole('tab', { name: /^bots$/i }).or(page.getByText(/^bots$/i)).first().focus()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(400)
    await page.keyboard.press('Tab')
    await assertFocusVisible(page, 'bots-tab')
    await assertMinTargets(page, 'bots')
  })
})
