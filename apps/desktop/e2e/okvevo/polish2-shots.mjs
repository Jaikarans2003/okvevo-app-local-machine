/**
 * Polish2 UI evidence — launch dist Electron (not /Applications), shoot key surfaces.
 *
 *   node e2e/okvevo/polish2-shots.mjs
 */
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'

import { _electron } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DESKTOP_ROOT = path.resolve(__dirname, '../..')
const REPO_ROOT = path.resolve(DESKTOP_ROOT, '../..')
const OUT_DIR = path.join(REPO_ROOT, 'docs/okvevo/ui-revamp/references/polish2-screens')
const distDir = path.join(DESKTOP_ROOT, 'dist')
const electronMain = path.join(distDir, 'electron-main.mjs')

if (!fs.existsSync(electronMain)) {
  console.error(`Missing ${electronMain} — run npm run build first`)
  process.exit(1)
}

fs.mkdirSync(OUT_DIR, { recursive: true })

function createSandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'okvevo-polish2-'))
  const home = path.join(root, 'home')
  const hermesHome = path.join(home, '.hermes')
  const userDataDir = path.join(root, 'user-data')
  fs.mkdirSync(hermesHome, { recursive: true })
  fs.mkdirSync(userDataDir, { recursive: true })
  fs.writeFileSync(
    path.join(userDataDir, 'window-state.json'),
    JSON.stringify({ x: 40, y: 40, width: 1440, height: 900, isMaximized: false })
  )
  fs.writeFileSync(path.join(userDataDir, 'zoom-state.json'), JSON.stringify({ zoomLevel: 0 }))
  fs.writeFileSync(
    path.join(hermesHome, 'config.yaml'),
    'onboarding:\n  run: false\nnous:\n  guest: false\napprovals:\n  mode: "off"\n'
  )
  return { root, home, hermesHome, userDataDir }
}

function buildEnv(sandbox) {
  const env = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (!value || /^_?HERMES_/.test(key) || key === 'VIRTUAL_ENV') continue
    if (/(_API_KEY|_TOKEN|_SECRET|_PASSWORD|_CREDENTIALS|_ACCESS_KEY|_PRIVATE_KEY|_BASE_URL)$/.test(key)) continue
    env[key] = value
  }
  return {
    ...env,
    HOME: sandbox.home,
    HERMES_HOME: sandbox.hermesHome,
    HERMES_DESKTOP_USER_DATA_DIR: sandbox.userDataDir,
    HERMES_DESKTOP_IGNORE_EXISTING: '1',
    HERMES_DESKTOP_ISOLATED_BACKEND: '1',
    HERMES_DESKTOP_APP_NAME: `OkVevoPolish2-${path.basename(sandbox.root)}`,
    HERMES_DESKTOP_SKIP_QUIT_CONFIRM: '1',
    HERMES_DESKTOP_SKIP_PROTOCOL_REGISTRATION: '1',
    HERMES_DESKTOP_CDP_PORT: 'off',
    HERMES_DESKTOP_HERMES_ROOT: REPO_ROOT,
    GIT_NO_LAZY_FETCH: '1'
  }
}

async function shot(page, name) {
  const dest = path.join(OUT_DIR, `${name}.png`)
  await page.screenshot({ path: dest, fullPage: false, timeout: 15_000, animations: 'disabled' }).catch(async err => {
    console.warn('screenshot retry', name, err.message)
    await page.screenshot({ path: dest, fullPage: false, timeout: 10_000, animations: 'disabled', caret: 'hide' })
  })
  console.log('wrote', dest)
}

async function clickNav(page, label) {
  const item = page.getByRole('button', { name: label, exact: true }).or(page.getByText(label, { exact: true })).first()
  await item.click({ timeout: 15_000 }).catch(() => {})
  await page.waitForTimeout(900)
}

async function main() {
  const sandbox = createSandbox()
  const candidates = [
    process.env.ELECTRON_PATH,
    path.join(DESKTOP_ROOT, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),
    path.join(REPO_ROOT, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')
  ].filter(Boolean)
  const binary = candidates.find(p => fs.existsSync(p))
  if (!binary) {
    console.error('Electron binary not found', candidates)
    process.exit(1)
  }

  console.log('launching', binary, 'cwd', DESKTOP_ROOT)
  const app = await _electron.launch({
    executablePath: binary,
    args: [DESKTOP_ROOT, '--disable-gpu', '--no-sandbox'],
    cwd: DESKTOP_ROOT,
    env: buildEnv(sandbox),
    timeout: 180_000
  })

  try {
    const page = await app.firstWindow({ timeout: 120_000 })
    await page.waitForLoadState('domcontentloaded', { timeout: 120_000 })
    await page.waitForTimeout(4000)

    await shot(page, '01-chat')

    // Mic fan: hover dictation control — wake-word ear must not appear
    const mic = page.getByLabel('Voice dictation').or(page.getByLabel('Voice controls')).first()
    if (await mic.isVisible().catch(() => false)) {
      await mic.hover({ timeout: 5_000 }).catch(() => {})
      await page.waitForTimeout(700)
      await shot(page, '01b-mic-fan-no-wake-word')
      await page.mouse.move(0, 0).catch(() => {})
    }

    await clickNav(page, 'Capabilities')
    await shot(page, '02-capabilities')

    await clickNav(page, 'Messaging')
    await shot(page, '03-messaging')

    await clickNav(page, 'Artifacts')
    await shot(page, '04-artifacts')

    await clickNav(page, 'Bots')
    await shot(page, '05-bots')

    // Try open New bot if visible
    const newBot = page.getByRole('button', { name: /New bot|Create bot|\+/i }).first()
    if (await newBot.isVisible().catch(() => false)) {
      await newBot.click().catch(() => {})
      await page.waitForTimeout(1200)
      await shot(page, '06-new-bot')
      await page.keyboard.press('Escape').catch(() => {})
    }

    // Open right sidebar (Files|Terminal) — prefer chat surface first
    await clickNav(page, 'New session')
    await page.waitForTimeout(1200)
    const rightToggle = page.locator('[data-titlebar-cluster="right"] button').first()
    if (await rightToggle.isVisible().catch(() => false)) {
      await rightToggle.click({ timeout: 5_000 }).catch(() => {})
      await page.waitForTimeout(1200)
    }
    await shot(page, '07-right-sidebar-files-terminal')
  } finally {
    await app.close().catch(() => {})
    fs.rmSync(sandbox.root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
