/**
 * OkVevo UI-CONTRACT visual suite — six public screens, hard per-OS baselines.
 *
 * Update baselines only with:
 *   npx playwright test e2e/okvevo-ui-contract.spec.ts --update-snapshots
 *
 * See docs/okvevo/UI-CONTRACT.md.
 */
import {
  type MockBackendFixture,
  type NoProviderFixture,
  setupMockBackend,
  setupNoProvider,
  waitForAppReady
} from './fixtures'
import { expect, test } from './test'
import { assertContractScreenshot } from './visual-snapshot'

const MASK = [
  '[data-slot="credit-balance"]',
  '[data-slot="statusbar-credits"]',
  'time',
  '[data-testid="session-timestamp"]'
]

test.describe('OkVevo UI contract (public screens)', () => {
  // Boot + six screens on cold CI runners (Mac/Windows) needs headroom past
  // Playwright's 90s default — waitForAppReady alone allows 120s.
  test.describe.configure({ timeout: 180_000 })

  test.describe('signed-in shell', () => {
    let fixture: MockBackendFixture | null = null

    test.beforeAll(async () => {
      fixture = await setupMockBackend()
      await waitForAppReady(fixture, 120_000)
    })

    test.afterAll(async () => {
      await fixture?.cleanup()
      fixture = null
    })

    test('chat', async () => {
      await assertContractScreenshot(fixture!.page, {
        name: 'contract-chat',
        app: fixture!.app,
        mask: MASK
      })
      await expect(fixture!.page.locator('[data-slot="composer-disclaimer"]')).toBeVisible()
    })

    test('bots', async () => {
      const page = fixture!.page
      // Layout v3 F4: Sessions|Bots strip CSS-hidden; invoke sidebar Bots handler
      // (hidden zone copies / icon-rail make role clicks flaky).
      await page.locator('[data-tour="sidebar-nav-bots"]').evaluateAll(els => {
        const buttons = els.map(el => el.closest('button')).filter((b): b is HTMLButtonElement => Boolean(b))
        const laidOut = buttons.find(b => b.getClientRects().length > 0)
        const btn = laidOut ?? buttons[0]

        if (!btn) {throw new Error('sidebar-nav-bots: no button ancestor')}
        btn.click()
      })
      await page.locator('[data-slot="bots-roster-pane"]').first().waitFor({
        state: 'visible',
        timeout: 15_000
      })
      await page.waitForTimeout(400)
      await assertContractScreenshot(page, { name: 'contract-bots', app: fixture!.app, mask: MASK })
    })

    test('model menu', async () => {
      const page = fixture!.page
      const model = page.locator('[data-slot="model-pill"], [aria-label*="model" i]').first()

      if (await model.count()) {await model.click()}
      await page.waitForTimeout(400)
      await assertContractScreenshot(page, { name: 'contract-model-menu', app: fixture!.app, mask: MASK })
      await page.keyboard.press('Escape')
    })

    test('settings', async () => {
      const page = fixture!.page
      const settings = page.getByRole('button', { name: /settings/i }).first()

      if (await settings.count()) {await settings.click()}
      await page.waitForTimeout(400)
      await assertContractScreenshot(page, { name: 'contract-settings', app: fixture!.app, mask: MASK })
      await page.keyboard.press('Escape')
    })

    test('about', async () => {
      const page = fixture!.page
      // Trigger the native About panel when the bridge exposes it; otherwise
      // snapshot the shell chrome that still carries product branding.
      await page.evaluate(async () => {
        const desktop = (window as unknown as { hermesDesktop?: { showAbout?: () => void } }).hermesDesktop
        desktop?.showAbout?.()
      })
      await page.waitForTimeout(400)
      await assertContractScreenshot(page, { name: 'contract-about', app: fixture!.app, mask: MASK })
    })
  })

  test.describe('sign-in / onboarding', () => {
    let fixture: NoProviderFixture | null = null

    test.afterAll(async () => {
      await fixture?.cleanup()
      fixture = null
    })

    test('sign-in', async () => {
      fixture = await setupNoProvider()
      const page = fixture.page
      // Public OkVevo skips Hermes provider onboarding (BYOK chrome hidden).
      // The unsigned empty intro ("Hi, I'm OkVevo") is the contract sign-in surface.
      // Greeting mounts under the CONNECTING splash — wait for the splash to leave
      // (same pattern as ui-screens / ubuntu-fonts first-run captures).
      await page.getByText(/Hi,\s*I'm OkVevo/i).waitFor({ state: 'visible', timeout: 90_000 })
      const continueWithout = page.getByRole('button', { name: /continue without setup/i })
      try {
        await continueWithout.waitFor({ state: 'visible', timeout: 45_000 })
        await continueWithout.click()
      } catch {
        // Splash may dismiss on its own when boot finishes without the slow-setup CTA.
      }
      await page.getByText(/^connecting$/i).waitFor({ state: 'hidden', timeout: 120_000 })
      await page.locator('[data-slot="boot-connecting"]').waitFor({ state: 'hidden', timeout: 15_000 }).catch(() => undefined)
      await page.locator('[data-slot="aui_intro"]').waitFor({ state: 'visible', timeout: 30_000 })
      await page.waitForTimeout(1_000)
      await assertContractScreenshot(page, {
        name: 'contract-sign-in',
        app: fixture.app,
        mask: MASK
      })
    })
  })
})

