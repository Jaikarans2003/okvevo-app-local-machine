/**
 * F11 — packed Layout v2/v3 gate (Simple + Advanced).
 *
 * Requires OKVEVO_E2E_EXECUTABLE (packed OkVevo binary). Isolated profile only.
 */
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'

import { _electron, type ElectronApplication, expect, type Page, test } from '@playwright/test'

const DESKTOP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MODE_KEY = 'hermes.desktop.interfaceMode.v1'

function createSandbox(label: string) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `okvevo-f11-${label}-`))
  const home = path.join(root, 'home')
  const hermesHome = path.join(home, '.hermes')
  const userDataDir = path.join(root, 'user-data')
  fs.mkdirSync(hermesHome, { recursive: true })
  fs.mkdirSync(userDataDir, { recursive: true })
  fs.writeFileSync(
    path.join(userDataDir, 'window-state.json'),
    JSON.stringify({ x: 40, y: 40, width: 1109, height: 727, isMaximized: false })
  )
  fs.writeFileSync(
    path.join(hermesHome, 'config.yaml'),
    'onboarding:\n  run: false\nnous:\n  guest: false\napprovals:\n  mode: "off"\n'
  )

  return { root, home, hermesHome, userDataDir }
}

function cleanupSandbox(root: string) {
  for (let i = 0; i < 8; i++) {
    try {
      fs.rmSync(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 })

      return
    } catch {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400)
    }
  }
}

function buildEnv(sandbox: ReturnType<typeof createSandbox>) {
  const env: Record<string, string> = {}

  for (const [key, value] of Object.entries(process.env)) {
    if (!value || /^_?HERMES_/.test(key) || key === 'VIRTUAL_ENV') {continue}

    if (/(_API_KEY|_TOKEN|_SECRET|_PASSWORD|_CREDENTIALS|_ACCESS_KEY|_PRIVATE_KEY|_BASE_URL)$/.test(key)) {continue}
    env[key] = value
  }

  return {
    ...env,
    HOME: sandbox.home,
    HERMES_HOME: sandbox.hermesHome,
    HERMES_DESKTOP_USER_DATA_DIR: sandbox.userDataDir,
    HERMES_DESKTOP_IGNORE_EXISTING: '1',
    HERMES_DESKTOP_ISOLATED_BACKEND: '1',
    HERMES_DESKTOP_APP_NAME: `OkVevoF11-${path.basename(sandbox.root)}`,
    HERMES_DESKTOP_SKIP_QUIT_CONFIRM: '1',
    HERMES_DESKTOP_SKIP_PROTOCOL_REGISTRATION: '1',
    HERMES_DESKTOP_CDP_PORT: 'off',
    GIT_NO_LAZY_FETCH: '1'
  }
}

async function waitInteractive(page: Page, timeout = 180_000) {
  const composer = page
    .locator('[data-slot="composer-root"], [data-slot="composer-surface"], [data-slot="composer-rich-input"]')
    .first()

  await composer.waitFor({ state: 'visible', timeout })
  await page.waitForTimeout(1200)
}

async function seedMode(page: Page, mode: 'simple' | 'advanced') {
  await page.evaluate(
    ({ key, mode: m }) => {
      if (m === 'advanced') {localStorage.removeItem(key)}
      else {localStorage.setItem(key, 'basic')}
    },
    { key: MODE_KEY, mode }
  )
  await page.reload({ waitUntil: 'domcontentloaded' })
  await waitInteractive(page)
}

async function assertLayoutV3(page: Page, mode: 'simple' | 'advanced') {
  const workspace = page.locator('[data-tree-group]:has([data-tree-tab="workspace"])').first()
  await expect(workspace).toBeVisible({ timeout: 30_000 })

  const card = await workspace.evaluate(el => {
    const s = getComputedStyle(el)

    return {
      startStart: s.borderStartStartRadius,
      endStart: s.borderEndStartRadius,
      background: s.backgroundColor,
      border: s.borderTopColor,
      zIndex: s.zIndex
    }
  })

  expect(card.startStart, `${mode} card radius`).not.toBe('0px')
  expect(card.endStart, `${mode} card radius`).not.toBe('0px')
  expect(card.zIndex === 'auto' || Number(card.zIndex) >= 1).toBe(true)

  // F0: do not require grp-main
  const groups = await page.locator('[data-tree-group]').evaluateAll(els =>
    els.map(el => el.getAttribute('data-tree-group') || '')
  )

  expect(groups.length).toBeGreaterThan(0)

  // F3/F4: Sessions|Bots strip hidden
  const sessionsStrip = page.locator('[data-zone-tabstrip]:has([data-tree-tab="sessions"])')

  if ((await sessionsStrip.count()) > 0) {
    await expect(sessionsStrip.first()).toBeHidden()
  }

  // F5: right panel closed by default
  const rightOpen = await page.evaluate(() => document.body.getAttribute('data-right-sidebar-open'))
  expect(rightOpen === 'true').toBe(false)

  // F7: composer gray border stable on focus
  const composer = page.locator('[data-slot="composer-surface"], [data-slot="composer-root"]').first()
  await expect(composer).toBeVisible()
  const before = await composer.evaluate(el => getComputedStyle(el).borderTopColor)
  await composer.click({ trial: true }).catch(() => undefined)
  await page.locator('[data-slot="composer-rich-input"]').first().click({ timeout: 5_000 }).catch(() => undefined)
  const after = await composer.evaluate(el => getComputedStyle(el).borderTopColor)
  expect(after).toBe(before)

  // F8: transparent pane tab accent
  const accent = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--pane-tab-active-accent').trim()
  )

  expect(accent === '' || accent === 'transparent' || accent === 'rgba(0, 0, 0, 0)').toBe(true)

  // F2 glass keep ≈ 25% keep at intensity 75 → keep 25; var may be keep %
  const glass = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--translucency-glass-keep').trim()
  )

  // intensity 75 → keep 25%; accept either form if set
  if (glass) {
    expect(glass).toMatch(/25%|0\.25|25/)
  }

  // F6: titlebar has sidebar controls
  const titlebar = page.locator('[data-titlebar-cluster="left"], [data-titlebar-cluster="right"]')
  await expect(titlebar.first()).toBeVisible()
}

async function runMode(executable: string, mode: 'simple' | 'advanced') {
  const sandbox = createSandbox(mode)
  let app: ElectronApplication | undefined

  try {
    app = await _electron.launch({
      args: ['--disable-gpu', '--no-sandbox'],
      env: buildEnv(sandbox),
      executablePath: executable,
      timeout: 120_000
    })
    const page = await app.firstWindow({ timeout: 120_000 })
    await waitInteractive(page)
    await seedMode(page, mode)
    await assertLayoutV3(page, mode)
    const vp = page.viewportSize()

    // Real window ~1109×727 (seeded); allow zoom variance
    if (vp) {
      expect(vp.width).toBeGreaterThanOrEqual(1000)
      expect(vp.height).toBeGreaterThanOrEqual(650)
    }
  } finally {
    await app?.close().catch(() => undefined)
    cleanupSandbox(sandbox.root)
  }
}

test.describe('packed Layout v3 (F11)', () => {
  test('Simple mode pane-id card + strip + composer', async () => {
    const executable = process.env.OKVEVO_E2E_EXECUTABLE || ''

    if (!executable || !fs.existsSync(executable)) {
      throw new Error('OKVEVO_E2E_EXECUTABLE must be the packed OkVevo binary')
    }

    await runMode(executable, 'simple')
  })

  test('Advanced mode pane-id card + strip + composer', async () => {
    const executable = process.env.OKVEVO_E2E_EXECUTABLE || ''

    if (!executable || !fs.existsSync(executable)) {
      throw new Error('OKVEVO_E2E_EXECUTABLE must be the packed OkVevo binary')
    }

    await runMode(executable, 'advanced')
  })
})
