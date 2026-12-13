/**
 * OkVevo UI v4 BEFORE/AFTER packed evidence (plan v4.6).
 *
 *   PHASE=before|after OKVEVO_E2E_EXECUTABLE=…/OkVevo \
 *     node e2e/okvevo/v4-evidence-collect.mjs
 *
 * Launch ONLY from build-folder executable. Never /Applications.
 * Fresh temp HERMES_* dirs each run; never ~/.hermes.
 */
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'

import { _electron } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DESKTOP_ROOT = path.resolve(__dirname, '../..')
const REPO_ROOT = path.resolve(DESKTOP_ROOT, '../..')
const PHASE = process.env.PHASE === 'after' ? 'after' : 'before'
const OUT_DIR = path.join(REPO_ROOT, 'docs/okvevo/ui-revamp/references/v4-screens', PHASE)
const MODE_KEY = 'hermes.desktop.interfaceMode.v1'

const executable =
  process.env.OKVEVO_E2E_EXECUTABLE ||
  path.join(DESKTOP_ROOT, 'release/mac-arm64/OkVevo.app/Contents/MacOS/OkVevo')

if (!fs.existsSync(executable)) {
  console.error(`Missing packed binary: ${executable}`)
  process.exit(1)
}

fs.mkdirSync(OUT_DIR, { recursive: true })

function createSandbox(label) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `okvevo-v4-${label}-`))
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

function cleanupSandbox(root) {
  try {
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 })
  } catch {
    console.warn(`[cleanup] left temp dir ${root}`)
  }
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
    HERMES_DESKTOP_APP_NAME: `OkVevoV4Evidence-${path.basename(sandbox.root)}`,
    HERMES_DESKTOP_SKIP_QUIT_CONFIRM: '1',
    HERMES_DESKTOP_SKIP_PROTOCOL_REGISTRATION: '1',
    HERMES_DESKTOP_CDP_PORT: 'off',
    GIT_NO_LAZY_FETCH: '1'
  }
}

async function waitInteractive(page, timeout = 180_000) {
  const composer = page
    .locator('[data-slot="composer-root"], [data-slot="composer-surface"], [data-slot="composer-rich-input"]')
    .first()
  await composer.waitFor({ state: 'visible', timeout })
  await page.waitForTimeout(1500)
}

async function seedMode(page, mode) {
  await page.evaluate(
    ({ key, mode: m }) => {
      if (m === 'advanced') localStorage.removeItem(key)
      else localStorage.setItem(key, JSON.stringify(m))
    },
    { key: MODE_KEY, mode }
  )
}

async function shot(page, name) {
  const file = path.join(OUT_DIR, `${name}.png`)
  await page.screenshot({
    path: file,
    animations: 'disabled',
    caret: 'hide',
    fullPage: false
  })
  console.log('wrote', file)
}

async function measureComposer(page) {
  return page.locator('[data-slot="composer-root"]').first().evaluate(el => {
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return {
      height: r.height,
      width: r.width,
      borderRadius: cs.borderRadius,
      maxHeightVar: cs.getPropertyValue('--composer-input-max-height').trim()
    }
  })
}

async function runMode(mode) {
  const sandbox = createSandbox(`${PHASE}-${mode}`)
  const progressPath = path.join(REPO_ROOT, '.cursor/ui-v4/progress.md')
  fs.appendFileSync(progressPath, `\n- temp ${PHASE}/${mode}: ${sandbox.root}\n`)

  const app = await _electron.launch({
    executablePath: executable,
    args: [],
    env: buildEnv(sandbox),
    timeout: 180_000
  })

  try {
    const page = await app.firstWindow()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await waitInteractive(page)
    await seedMode(page, mode)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await waitInteractive(page)

    const metrics = await measureComposer(page)
    fs.writeFileSync(path.join(OUT_DIR, `composer-metrics-${mode}.json`), JSON.stringify(metrics, null, 2))

    await shot(page, `${mode}-workspace`)
    await shot(page, `${mode}-composer`)

    // Statusbar / sidebar
    await shot(page, `${mode}-shell`)

    // Capabilities
    await page.goto('hermes://app/#/capabilities').catch(() => page.evaluate(() => (location.hash = '#/capabilities')))
    await page.waitForTimeout(1200)
    await shot(page, `${mode}-capabilities`)

    // About
    await page.evaluate(() => {
      location.hash = '#/settings/about'
    })
    await page.waitForTimeout(1200)
    await shot(page, `${mode}-about`)
  } finally {
    await app.close().catch(() => {})
    cleanupSandbox(sandbox.root)
  }
}

const preexisting = (
  await (async () => {
    try {
      const { execFileSync } = await import('node:child_process')
      return execFileSync('pgrep', ['-fl', 'OkVevo|Hermes'], { encoding: 'utf8' })
    } catch {
      return ''
    }
  })()
).trim()
fs.writeFileSync(path.join(OUT_DIR, 'preexisting-pids.txt'), preexisting || '(none)')

await runMode('simple')
await runMode('advanced')
console.log(`v4 evidence ${PHASE} complete → ${OUT_DIR}`)
