/**
 * Layout v3 before/after packed evidence (Addendum 5.2 §2 + 5.3 §1).
 *
 * Usage:
 *   PHASE=before OKVEVO_E2E_EXECUTABLE=…/OkVevo node e2e/okvevo/v3-evidence-collect.mjs
 *   PHASE=after  OKVEVO_E2E_EXECUTABLE=…/OkVevo node e2e/okvevo/v3-evidence-collect.mjs
 *
 * Always uses fresh temp HERMES_DESKTOP_USER_DATA_DIR + HERMES_HOME.
 * Never touches ~/.hermes or the developer's Electron profile.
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
const OUT_DIR = path.join(REPO_ROOT, 'docs/okvevo/ui-revamp/v3-evidence', PHASE)
const MD_PATH = path.join(REPO_ROOT, 'docs/okvevo/ui-revamp/V3-EVIDENCE.md')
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
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `okvevo-v3-${label}-`))
  const home = path.join(root, 'home')
  const hermesHome = path.join(home, '.hermes')
  const userDataDir = path.join(root, 'user-data')
  fs.mkdirSync(hermesHome, { recursive: true })
  fs.mkdirSync(userDataDir, { recursive: true })
  fs.writeFileSync(
    path.join(userDataDir, 'window-state.json'),
    JSON.stringify({ x: 40, y: 40, width: 1109, height: 727, isMaximized: false })
  )
  fs.writeFileSync(path.join(userDataDir, 'zoom-state.json'), JSON.stringify({ zoomLevel: 0 }))
  fs.writeFileSync(
    path.join(hermesHome, 'config.yaml'),
    'onboarding:\n  run: false\nnous:\n  guest: false\napprovals:\n  mode: "off"\n'
  )
  return { root, home, hermesHome, userDataDir }
}

function cleanupSandbox(root) {
  for (let i = 0; i < 8; i++) {
    try {
      fs.rmSync(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 })
      return
    } catch {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500)
    }
  }
  console.warn(`[cleanup] left temp dir ${root} (backend still writing)`)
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
    HERMES_DESKTOP_APP_NAME: `OkVevoV3Evidence-${path.basename(sandbox.root)}`,
    HERMES_DESKTOP_SKIP_QUIT_CONFIRM: '1',
    HERMES_DESKTOP_SKIP_PROTOCOL_REGISTRATION: '1',
    HERMES_DESKTOP_CDP_PORT: 'off',
    GIT_NO_LAZY_FETCH: '1'
  }
}

async function waitInteractive(page, timeout = 180_000) {
  const composer = page.locator('[data-slot="composer-root"], [data-slot="composer-surface"], [data-slot="composer-rich-input"]').first()
  await composer.waitFor({ state: 'visible', timeout })
  // Give layout lock microtask + mode restore a beat.
  await page.waitForTimeout(1500)
}

async function seedMode(page, mode) {
  await page.evaluate(
    ({ key, mode: m }) => {
      if (m === 'advanced') localStorage.removeItem(key)
      else localStorage.setItem(key, m)
    },
    { key: MODE_KEY, mode }
  )
  await page.reload({ waitUntil: 'domcontentloaded' })
  await waitInteractive(page)
}

async function collectDom(page) {
  return page.evaluate(() => {
    const cs = el => (el ? getComputedStyle(el) : null)
    const groups = [...document.querySelectorAll('[data-tree-group]')].map(el => ({
      id: el.getAttribute('data-tree-group'),
      tag: el.tagName
    }))
    const strips = [...document.querySelectorAll('[data-zone-tabstrip]')].map(el => {
      const tabs = [...el.querySelectorAll('[data-tree-tab]')]
      const contents = [...el.querySelectorAll('span.contents')]
      return {
        id: el.getAttribute('data-zone-tabstrip'),
        tabCount: tabs.length,
        tabIds: tabs.map(t => t.getAttribute('data-tree-tab')),
        contentsSpans: contents.length,
        visibility: cs(el)?.visibility,
        display: cs(el)?.display,
        height: el.getBoundingClientRect().height
      }
    })
    const boot = document.querySelector('[data-slot="boot-connecting"]')
    const decode = boot?.querySelector('[class*="Decode"], [data-slot*="decode"]') || boot
    const glassKeep = getComputedStyle(document.documentElement).getPropertyValue('--translucency-glass-keep').trim()
    const glassIntensity = getComputedStyle(document.documentElement).getPropertyValue('--translucency-glass-intensity').trim()
    const rightOpen =
      document.documentElement.getAttribute('data-file-browser-open') ||
      document.body.getAttribute('data-file-browser-open') ||
      null
    const collapsed = [...document.querySelectorAll('[data-tree-side], [data-collapsed], [data-side]')]
      .slice(0, 20)
      .map(el => ({
        attrs: Object.fromEntries([...el.attributes].map(a => [a.name, a.value]).filter(([n]) => /side|collapse|open|file|terminal/i.test(n)))
      }))
    const titlebarIcons = [...document.querySelectorAll('[data-slot="titlebar"] svg, [data-slot="titlebar-controls"] svg, header svg')]
      .slice(0, 40)
      .map(svg => {
        const title = svg.querySelector('title')?.textContent || ''
        const btn = svg.closest('button')
        return {
          aria: btn?.getAttribute('aria-label') || btn?.title || title,
          pathCount: svg.querySelectorAll('path').length,
          looksQuestion: /question|help|\?/i.test(title + (btn?.getAttribute('aria-label') || ''))
        }
      })
    const composerSurface = document.querySelector('[data-slot="composer-surface"]')
    const composerCs = cs(composerSurface)
    const focusProbe = document.querySelector('[data-slot="composer-rich-input"]')
    const wordmark = document.querySelector('.wordmark')
    const wordmarkCs = cs(wordmark)
    const userBubbleVar = getComputedStyle(document.querySelector('[data-slot="aui_thread-viewport"]') || document.documentElement)
      .getPropertyValue('--dt-user-bubble')
      .trim()
    const paneAccent = getComputedStyle(document.documentElement).getPropertyValue('--pane-tab-active-accent').trim()
    const createDialog = document.querySelector('[data-slot="bots-create-dialog"], [role="dialog"]')
    const dialogText = createDialog?.textContent?.slice(0, 500) || ''
    const avatarTabs = [...document.querySelectorAll('[role="tab"], [data-slot*="avatar"], button')]
      .filter(el => /generate|upload|pet|randomize|auto/i.test(el.textContent || ''))
      .slice(0, 20)
      .map(el => (el.textContent || '').trim().slice(0, 40))

    const workspaceZone = document.querySelector('[data-tree-tab="workspace"]')?.closest('[data-tree-group]')
    const sessionsZone = document.querySelector('[data-tree-tab="sessions"]')?.closest('[data-tree-group]')
    const botsZone = document.querySelector('[data-tree-tab="hermes-bots:pane"]')?.closest('[data-tree-group]')

    return {
      groups,
      strips,
      bootConnectingPresent: Boolean(boot),
      bootText: (boot?.textContent || '').slice(0, 200),
      decodePresent: Boolean(decode && /CONNECTING|connecting/i.test(boot?.textContent || '')),
      glassKeep,
      glassIntensity,
      rightOpen,
      collapsedSample: collapsed,
      titlebarIcons,
      composerBorderColor: composerCs?.borderColor || null,
      composerOutline: composerCs?.outline || null,
      wordmarkTransform: wordmarkCs?.textTransform || null,
      wordmarkOverflow: wordmarkCs?.overflow || null,
      wordmarkText: (wordmark?.textContent || '').slice(0, 80),
      userBubbleVar,
      paneAccent,
      dialogText,
      avatarTabs,
      workspaceGroupId: workspaceZone?.getAttribute('data-tree-group') || null,
      sessionsGroupId: sessionsZone?.getAttribute('data-tree-group') || null,
      botsGroupId: botsZone?.getAttribute('data-tree-group') || null,
      hasGrpMain: Boolean(document.querySelector('[data-tree-group="grp-main"]')),
      hasGrpSessions: Boolean(document.querySelector('[data-tree-group="grp-sessions"]')),
      focusVisibleRuleLikely: Boolean(
        [...document.styleSheets].some(sheet => {
          try {
            return [...(sheet.cssRules || [])].some(r => String(r.selectorText || '').includes(':focus-visible'))
          } catch {
            return false
          }
        })
      ),
      viewport: { w: window.innerWidth, h: window.innerHeight }
    }
  })
}

async function tryOpenCreateBot(page) {
  // Best-effort: open Bots then Create if UI is reachable.
  const botsTab = page.locator('[data-tree-tab="hermes-bots:pane"]').first()
  if (await botsTab.count()) {
    await botsTab.click({ timeout: 5000 }).catch(() => {})
    await page.waitForTimeout(800)
  }
  const createBtn = page.getByRole('button', { name: /new bot|create|add bot|\+/i }).first()
  if (await createBtn.count()) {
    await createBtn.click({ timeout: 5000 }).catch(() => {})
    await page.waitForTimeout(800)
  }
}

async function runMode(mode) {
  const sandbox = createSandbox(mode)
  const env = buildEnv(sandbox)
  console.log(`[${PHASE}/${mode}] launch`, executable)
  console.log(`[${PHASE}/${mode}] HERMES_HOME=${sandbox.hermesHome}`)
  console.log(`[${PHASE}/${mode}] USER_DATA=${sandbox.userDataDir}`)

  const app = await _electron.launch({
    args: ['--disable-gpu', '--no-sandbox'],
    env,
    executablePath: executable,
    timeout: 120_000
  })

  const page = await app.firstWindow({ timeout: 120_000 })
  const early = {
    splashText: '',
    splashShot: null
  }

  try {
    // Capture splash briefly if still up.
    for (let i = 0; i < 20; i++) {
      const boot = page.locator('[data-slot="boot-connecting"]')
      if (await boot.count()) {
        const text = ((await boot.textContent().catch(() => '')) || '').trim()
        if (text) {
          early.splashText = text.slice(0, 200)
          const splashPath = path.join(OUT_DIR, `${mode}-splash.png`)
          await page.screenshot({ path: splashPath, fullPage: false }).catch(() => {})
          early.splashShot = splashPath
          break
        }
      }
      await page.waitForTimeout(200)
    }

    await waitInteractive(page)
    await seedMode(page, mode)
    await page.setViewportSize({ width: 1109, height: 727 }).catch(() => {})
    await page.waitForTimeout(1000)

    await tryOpenCreateBot(page)
    const evidence = await collectDom(page)
    const shotPath = path.join(OUT_DIR, `${mode}-shell.png`)
    await page.screenshot({ path: shotPath, fullPage: false })

    // Focus composer for F7 border evidence.
    const input = page.locator('[data-slot="composer-rich-input"]').first()
    if (await input.count()) {
      await input.click({ timeout: 3000 }).catch(() => {})
      await page.keyboard.press('Tab').catch(() => {})
      await page.waitForTimeout(200)
      evidence.composerFocusedBorder = await page.evaluate(() => {
        const el = document.querySelector('[data-slot="composer-surface"]')
        return el ? getComputedStyle(el).borderColor : null
      })
      const focusShot = path.join(OUT_DIR, `${mode}-composer-focus.png`)
      await page.screenshot({ path: focusShot, fullPage: false })
      evidence.composerFocusShot = focusShot
    }

    evidence.mode = mode
    evidence.phase = PHASE
    evidence.splashText = early.splashText
    evidence.splashShot = early.splashShot
    evidence.shellShot = shotPath
    evidence.sandbox = { hermesHome: sandbox.hermesHome, userDataDir: sandbox.userDataDir, root: sandbox.root }

    const jsonPath = path.join(OUT_DIR, `${mode}.json`)
    fs.writeFileSync(jsonPath, JSON.stringify(evidence, null, 2))
    console.log(`[${PHASE}/${mode}] wrote ${jsonPath}`)
    return { evidence, sandbox, app }
  } catch (err) {
    await app.close().catch(() => {})
    cleanupSandbox(sandbox.root)
    throw err
  }
}

function renderMd(results) {
  const lines = []
  lines.push(`# Layout v3 evidence (${PHASE})`)
  lines.push('')
  lines.push(`Generated: ${new Date().toISOString()}`)
  lines.push(`Executable: \`${executable}\``)
  lines.push(`Phase: **${PHASE}**`)
  lines.push('')
  lines.push('Isolated profiles only (`HERMES_DESKTOP_USER_DATA_DIR` + `HERMES_HOME` temp dirs).')
  lines.push('')

  for (const { evidence: e } of results) {
    lines.push(`## Mode: ${e.mode}`)
    lines.push('')
    lines.push(`- Shell shot: \`${path.relative(path.dirname(MD_PATH), e.shellShot)}\``)
    if (e.splashShot) lines.push(`- Splash shot: \`${path.relative(path.dirname(MD_PATH), e.splashShot)}\``)
    if (e.composerFocusShot) lines.push(`- Composer focus shot: \`${path.relative(path.dirname(MD_PATH), e.composerFocusShot)}\``)
    lines.push(`- Viewport: ${e.viewport?.w}×${e.viewport?.h}`)
    lines.push('')
    lines.push('| ID | Finding |')
    lines.push('|---|---|')
    lines.push(
      `| F0 | hasGrpMain=${e.hasGrpMain}; hasGrpSessions=${e.hasGrpSessions}; workspaceGroup=${e.workspaceGroupId}; sessionsGroup=${e.sessionsGroupId}; botsGroup=${e.botsGroupId}; groups=${JSON.stringify(e.groups.map(g => g.id))} |`
    )
    lines.push(`| F1 | splashText=${JSON.stringify(e.splashText)}; decode/CONNECTING=${e.decodePresent}; bootPresent=${e.bootConnectingPresent} |`)
    lines.push(`| F2 | --translucency-glass-keep=${JSON.stringify(e.glassKeep)}; intensity var=${JSON.stringify(e.glassIntensity)} |`)
    lines.push(`| F3 | strips=${JSON.stringify(e.strips)} |`)
    lines.push(`| F5 | rightOpen attr=${JSON.stringify(e.rightOpen)}; collapsedSample=${JSON.stringify(e.collapsedSample).slice(0, 400)} |`)
    lines.push(`| F6 | titlebarIcons=${JSON.stringify(e.titlebarIcons).slice(0, 600)} |`)
    lines.push(
      `| F7 | composerBorder=${JSON.stringify(e.composerBorderColor)}; focusedBorder=${JSON.stringify(e.composerFocusedBorder)}; outline=${JSON.stringify(e.composerOutline)} |`
    )
    lines.push(`| F8 | --pane-tab-active-accent=${JSON.stringify(e.paneAccent)} |`)
    lines.push(
      `| F9 | wordmarkTransform=${JSON.stringify(e.wordmarkTransform)}; overflow=${JSON.stringify(e.wordmarkOverflow)}; text=${JSON.stringify(e.wordmarkText)}; --dt-user-bubble=${JSON.stringify(e.userBubbleVar)} |`
    )
    lines.push(`| F10 | avatarTabs=${JSON.stringify(e.avatarTabs)}; dialogText=${JSON.stringify((e.dialogText || '').slice(0, 200))} |`)
    lines.push('')
    lines.push('```json')
    lines.push(JSON.stringify(e, null, 2).slice(0, 12000))
    lines.push('```')
    lines.push('')
  }

  return lines.join('\n')
}

const results = []
try {
  for (const mode of ['simple', 'advanced']) {
    const r = await runMode(mode)
    results.push({ evidence: r.evidence })
    await r.app.close().catch(() => {})
    await new Promise(resolve => setTimeout(resolve, 1500))
    cleanupSandbox(r.sandbox.root)
  }

  let existing = ''
  if (fs.existsSync(MD_PATH) && PHASE === 'after') {
    existing = fs.readFileSync(MD_PATH, 'utf8')
    if (!existing.includes('## After')) {
      // keep before section
    }
  }

  const section = renderMd(results)
  if (PHASE === 'before') {
    fs.writeFileSync(MD_PATH, `${section}\n`)
  } else {
    const beforeOnly = existing.includes('# Layout v3 evidence (before)')
      ? existing.split('# Layout v3 evidence (after)')[0].trimEnd()
      : existing.trimEnd()
    fs.writeFileSync(MD_PATH, `${beforeOnly}\n\n${section}\n`)
  }
  console.log(`Wrote ${MD_PATH}`)
} catch (err) {
  console.error(err)
  process.exit(1)
}
