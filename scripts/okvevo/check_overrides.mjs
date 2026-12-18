#!/usr/bin/env node
/**
 * OkVevo Vite-override gate (wired from check_upstream_delta.sh).
 *
 * 1) SHA ledger: every file under apps/desktop/src/okvevo/overrides/ (except
 *    contracts / keep / tests) must appear in PATCHES.md `okvevo-overrides`
 *    with the upstream original's git blob SHA at the pinned tag.
 * 2) Import gate (judge check 9, automated half): under src/okvevo/,
 *    `@upstream/` may only target non-visual modules; any import of an
 *    upstream visual path must have a matching override mirror.
 * 3) Shell waiver list (Addendum 3): paths listed under
 *    `<!-- shell-waiver -->` in progress.md are exempt from “must be a full
 *    override mirror”; they must still exist under apps/desktop/src/.
 *
 *   node scripts/okvevo/check_overrides.mjs [--tag v0.23.0]
 *   node scripts/okvevo/check_overrides.mjs --self-test
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DEFAULT_TAG = 'v0.23.0'
const OVERRIDE_SKIP = new Set(['contracts.ts', '.gitkeep'])
const NON_VISUAL_ROOTS = new Set(['store', 'stores', 'hooks', 'lib', 'i18n', 'types', 'sdk'])

/**
 * Parse Addendum 3 shell waiver list from progress.md.
 * Expects:
 *   <!-- shell-waiver -->
 *   - `app/chat/sidebar/chrome.tsx` — reason…
 *   <!-- /shell-waiver -->
 * Paths are relative to apps/desktop/src/.
 */
export function parseShellWaiver(markdown) {
  const start = '<!-- shell-waiver -->'
  const end = '<!-- /shell-waiver -->'
  const i = markdown.indexOf(start)
  const j = markdown.indexOf(end)
  if (i < 0 || j < 0 || j <= i) return new Map()
  /** @type {Map<string, string>} rel → reason */
  const entries = new Map()
  for (const raw of markdown.slice(i + start.length, j).split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('<!--')) continue
    const m = /^- `([^`]+)`\s+—\s+(.+)$/.exec(line)
    if (!m) {
      throw new Error(
        `progress.md shell-waiver: expected '- \`path/from/src.tsx\` — reason', got ${JSON.stringify(line)}`
      )
    }
    entries.set(m[1].replace(/\\/g, '/'), m[2].trim())
  }
  return entries
}

export function isWaivedShell(rel, waiver) {
  const norm = rel.replace(/\\/g, '/').replace(/^\.\//, '')
  return waiver.has(norm)
}

/** Waived shells must exist; they must not also be mirrored as wholesale overrides. */
export function checkShellWaiver({ waiver, srcRoot, overrideRels }) {
  /** @type {string[]} */
  const errors = []
  const overrideSet = new Set(overrideRels)
  for (const rel of waiver.keys()) {
    const abs = path.join(srcRoot, rel)
    if (!fs.existsSync(abs)) {
      errors.push(`shell-waiver ${rel}: missing under apps/desktop/src/`)
      continue
    }
    if (overrideSet.has(rel)) {
      errors.push(
        `shell-waiver ${rel}: also present as okvevo/overrides/${rel} — Addendum 3 forbids wholesale Hermes mirrors; drop the waiver or replace with a structure-only override`
      )
    }
  }
  return errors
}

export function parseOverrideLedger(markdown) {
  const start = '<!-- okvevo-overrides -->'
  const end = '<!-- /okvevo-overrides -->'
  const i = markdown.indexOf(start)
  const j = markdown.indexOf(end)
  if (i < 0 || j < 0 || j <= i) {
    throw new Error(`PATCHES.md missing ${start} … ${end}`)
  }
  /** @type {Map<string, string>} rel-from-src → blob sha */
  const entries = new Map()
  for (const raw of markdown.slice(i + start.length, j).split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('<!--')) continue
    const m = /^- `([^`]+)`\s+—\s+blob `([0-9a-f]{7,64})`\s*$/i.exec(line)
    if (!m) {
      throw new Error(
        `PATCHES.md okvevo-overrides: expected '- \`path/from/src.tsx\` — blob \`<sha>\`', got ${JSON.stringify(line)}`
      )
    }
    entries.set(m[1].replace(/\\/g, '/'), m[2].toLowerCase())
  }
  return entries
}

/** @param {string} overridesRoot */
export function listOverrideRels(overridesRoot) {
  if (!fs.existsSync(overridesRoot)) return []
  /** @type {string[]} */
  const out = []
  const walk = (dir, relBase) => {
    for (const name of fs.readdirSync(dir)) {
      const abs = path.join(dir, name)
      const rel = relBase ? `${relBase}/${name}` : name
      const st = fs.statSync(abs)
      if (st.isDirectory()) {
        walk(abs, rel)
        continue
      }
      if (OVERRIDE_SKIP.has(name)) continue
      if (/\.test\.[cm]?[jt]sx?$/.test(name)) continue
      out.push(rel.replace(/\\/g, '/'))
    }
  }
  walk(overridesRoot, '')
  return out.sort()
}

export function isNonVisualSrcRel(rel) {
  const norm = rel.replace(/\\/g, '/').replace(/^\.\//, '')
  // G6: only api/messaging.ts may shadow a non-visual API module from okvevo/overrides.
  if (norm === 'api/messaging.ts') return true
  // Messaging override needs the shared API client (not a UI surface).
  if (norm === 'api/client.ts') return true
  // Gen-AI A6 picker: plugin REST + toolset model endpoints (plain fetch wrappers, no UI).
  if (norm === 'api/plugins.ts' || norm === 'api/toolsets.ts') return true
  // G14: external-link helpers used by fallback-model (API-like despite .tsx).
  if (norm === 'lib/external-link.tsx') return true
  // G14: skill-activity titles used by tool overrides.
  if (norm === 'components/assistant-ui/tool/skill-activity.ts') return true
  if (/(^|\/)fallback-model(\/|$)/.test(norm)) return true
  if (/(^|\/)assistant-ui\/tool\/run-summary\.ts$/.test(norm)) return true
  if (/(^|\/)(ipc|view-models?|view-model)(\/|$)/.test(norm)) return true
  const root = norm.split('/')[0]
  return NON_VISUAL_ROOTS.has(root)
}

export function isVisualSrcRel(rel) {
  const norm = rel.replace(/\\/g, '/').replace(/^\.\//, '')
  if (!norm || norm.startsWith('okvevo/')) return false
  if (norm.endsWith('.tsx')) return true
  return !isNonVisualSrcRel(norm)
}

/** Drop // and /* *\/ comments so example imports in docs do not count. */
export function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')
}

/** Collect module specifiers from import/export/dynamic-import. */
export function collectSpecifiers(source) {
  const specs = new Set()
  const re =
    /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\sfrom\s*)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g
  let m
  while ((m = re.exec(stripComments(source)))) {
    specs.add(m[1] || m[2])
  }
  return [...specs]
}

/**
 * @param {string} spec
 * @param {string} fromFile
 * @param {string} srcRoot
 */
export function resolveToSrcRel(spec, fromFile, srcRoot) {
  let target
  if (spec.startsWith('@upstream/')) {
    target = path.join(srcRoot, spec.slice('@upstream/'.length))
  } else if (spec.startsWith('@/')) {
    target = path.join(srcRoot, spec.slice(2))
  } else if (spec.startsWith('.')) {
    target = path.resolve(path.dirname(fromFile), spec)
  } else {
    return null
  }
  const rel = path.relative(srcRoot, target).replace(/\\/g, '/')
  if (!rel || rel.startsWith('..')) return null
  return stripExtGuess(rel)
}

function stripExtGuess(rel) {
  return rel.replace(/\.(tsx|ts|jsx|js|mjs|cjs)$/, '')
}

function withExtCandidates(relNoExt) {
  return [
    `${relNoExt}.tsx`,
    `${relNoExt}.ts`,
    `${relNoExt}.jsx`,
    `${relNoExt}.js`,
    `${relNoExt}/index.tsx`,
    `${relNoExt}/index.ts`
  ]
}

/** @param {string} srcRelNoExt @param {Set<string>} overrideRels */
export function hasOverrideFor(srcRelNoExt, overrideRels) {
  for (const c of withExtCandidates(srcRelNoExt)) {
    if (overrideRels.has(c)) return true
  }
  for (const o of overrideRels) {
    if (stripExtGuess(o) === srcRelNoExt) return true
  }
  return false
}

export function checkImportGate({ okvevoRoot, srcRoot, overrideRels }) {
  /** @type {string[]} */
  const errors = []
  const overrideSet = new Set(overrideRels)

  const walk = dir => {
    if (!fs.existsSync(dir)) return
    for (const name of fs.readdirSync(dir)) {
      const abs = path.join(dir, name)
      const st = fs.statSync(abs)
      if (st.isDirectory()) {
        walk(abs)
        continue
      }
      if (!/\.[cm]?[jt]sx?$/.test(name)) continue
      if (/\.test\.[cm]?[jt]sx?$/.test(name)) continue
      const text = fs.readFileSync(abs, 'utf8')
      for (const spec of collectSpecifiers(text)) {
        const fromUpstream = spec.startsWith('@upstream/')
        const srcRel = resolveToSrcRel(spec, abs, srcRoot)
        if (!srcRel) continue

        let relWithExt = null
        for (const c of withExtCandidates(srcRel)) {
          if (fs.existsSync(path.join(srcRoot, c))) {
            relWithExt = c
            break
          }
        }
        const checkRel = relWithExt ?? `${srcRel}.ts`

        if (fromUpstream) {
          // Explicit non-visual allowlist entries (e.g. lib/external-link.tsx for G14) win
          // over the blanket ".tsx is visual" rule.
          if (isNonVisualSrcRel(checkRel)) {
            continue
          }
          if (checkRel.endsWith('.tsx') || isVisualSrcRel(checkRel)) {
            errors.push(`${path.relative(srcRoot, abs)}: @upstream/ visual forbidden: ${spec}`)
          } else {
            errors.push(
              `${path.relative(srcRoot, abs)}: @upstream/ only non-visual (store/hooks/lib/i18n/types/…): ${spec}`
            )
          }
          continue
        }

        if (checkRel.startsWith('okvevo/')) continue
        if (!isVisualSrcRel(checkRel)) continue
        if (!hasOverrideFor(stripExtGuess(checkRel), overrideSet)) {
          errors.push(
            `${path.relative(srcRoot, abs)}: visual import ${spec} has no override at okvevo/overrides/${stripExtGuess(checkRel)}.*`
          )
        }
      }
    }
  }
  walk(okvevoRoot)
  return errors
}

export function gitBlobAtTag(repoRoot, tag, repoPath) {
  try {
    return execFileSync('git', ['rev-parse', `${tag}:${repoPath}`], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    }).trim()
  } catch {
    return null
  }
}

function shaMatch(want, got) {
  const a = want.toLowerCase()
  const b = got.toLowerCase()
  return a === b || b.startsWith(a) || a.startsWith(b)
}

export function checkShaLedger({ ledger, overrideRels, repoRoot, tag, srcPrefix }) {
  /** @type {string[]} */
  const errors = []
  const seen = new Set()

  for (const rel of overrideRels) {
    const key = rel.replace(/\\/g, '/')
    seen.add(key)
    const want = ledger.get(key)
    if (!want) {
      errors.push(`override ${key} missing from PATCHES.md okvevo-overrides (add blob SHA)`)
      continue
    }
    const repoPath = `${srcPrefix}/${key}`.replace(/\\/g, '/')
    const got = gitBlobAtTag(repoRoot, tag, repoPath)
    if (!got) {
      errors.push(`override ${key}: no blob at ${tag}:${repoPath}`)
      continue
    }
    if (!shaMatch(want, got)) {
      errors.push(`override ${key}: blob drift at ${tag} — PATCHES ${want}, git ${got}`)
    }
  }

  for (const key of ledger.keys()) {
    if (!seen.has(key)) {
      errors.push(`PATCHES.md lists override ${key} but file missing under okvevo/overrides/`)
    }
  }
  return errors
}

function selfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'okvevo-check-overrides-'))
  try {
    const src = path.join(tmp, 'src')
    const overrides = path.join(src, 'okvevo', 'overrides')
    fs.mkdirSync(path.join(overrides, 'components'), { recursive: true })
    fs.mkdirSync(path.join(src, 'components'), { recursive: true })
    fs.mkdirSync(path.join(src, 'lib'), { recursive: true })
    fs.writeFileSync(path.join(src, 'components', 'x.tsx'), 'export const X = 1\n')
    fs.writeFileSync(path.join(src, 'components', 'missing.tsx'), 'export const Y = 1\n')
    fs.writeFileSync(path.join(src, 'lib', 'util.ts'), 'export const u = 1\n')
    fs.writeFileSync(path.join(overrides, 'components', 'x.tsx'), 'export const X = 2\n')
    fs.writeFileSync(
      path.join(src, 'okvevo', 'ok.ts'),
      `import type { X } from '@/components/x'\nimport { u } from '@upstream/lib/util'\n`
    )
    fs.writeFileSync(
      path.join(src, 'okvevo', 'worse.ts'),
      `import { Y } from '@/components/missing'\nimport { Z } from '@upstream/components/x'\n`
    )

    const overrideRels = listOverrideRels(overrides)
    if (overrideRels.join() !== 'components/x.tsx') throw new Error(`list: ${overrideRels}`)

    const ledger = parseOverrideLedger(
      `<!-- okvevo-overrides -->\n- \`components/x.tsx\` — blob \`abc1234\`\n<!-- /okvevo-overrides -->\n`
    )
    if (ledger.get('components/x.tsx') !== 'abc1234') throw new Error('parse ledger')

    const importErrs = checkImportGate({
      okvevoRoot: path.join(src, 'okvevo'),
      srcRoot: src,
      overrideRels
    })
    if (!importErrs.some(e => e.includes('@upstream/ visual'))) {
      throw new Error(`expected upstream visual error, got: ${importErrs.join(' | ')}`)
    }
    if (!importErrs.some(e => e.includes('components/missing'))) {
      throw new Error(`expected missing override error, got: ${importErrs.join(' | ')}`)
    }
    if (importErrs.some(e => e.includes('ok.ts'))) {
      throw new Error(`ok.ts should pass, got: ${importErrs.join(' | ')}`)
    }

    if (!isNonVisualSrcRel('lib/util.ts')) throw new Error('lib non-visual')
    if (!isVisualSrcRel('components/x.tsx')) throw new Error('components visual')
    if (isVisualSrcRel('lib/util.ts')) throw new Error('lib not visual')

    const waiverMd =
      '<!-- shell-waiver -->\n- `components/missing.tsx` — theme layer\n<!-- /shell-waiver -->\n'
    const waiver = parseShellWaiver(waiverMd)
    if (!isWaivedShell('components/missing.tsx', waiver)) throw new Error('waiver parse')
    const waiverOk = checkShellWaiver({
      waiver,
      srcRoot: src,
      overrideRels
    })
    if (waiverOk.length) throw new Error(`waiver should pass: ${waiverOk.join(' | ')}`)
    const waiverBad = checkShellWaiver({
      waiver: parseShellWaiver(
        '<!-- shell-waiver -->\n- `components/x.tsx` — dup\n<!-- /shell-waiver -->\n'
      ),
      srcRoot: src,
      overrideRels
    })
    if (!waiverBad.some(e => e.includes('also present as okvevo/overrides'))) {
      throw new Error(`expected waiver/override clash, got: ${waiverBad.join(' | ')}`)
    }

    console.log('check_overrides self-test: ok')
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

function main(argv) {
  if (argv.includes('--self-test')) {
    selfTest()
    return
  }

  const tagIdx = argv.indexOf('--tag')
  const tag = tagIdx >= 0 ? argv[tagIdx + 1] : DEFAULT_TAG
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
  const srcRoot = path.join(root, 'apps/desktop/src')
  const overridesRoot = path.join(srcRoot, 'okvevo/overrides')
  const okvevoRoot = path.join(srcRoot, 'okvevo')
  const patches = fs.readFileSync(path.join(root, 'docs/okvevo/PATCHES.md'), 'utf8')

  const ledger = parseOverrideLedger(patches)
  const overrideRels = listOverrideRels(overridesRoot)
  let waiver = new Map()
  const progressPath = path.join(root, '.cursor/ui-revamp/progress.md')
  if (fs.existsSync(progressPath)) {
    waiver = parseShellWaiver(fs.readFileSync(progressPath, 'utf8'))
  }
  const errors = [
    ...checkShaLedger({
      ledger,
      overrideRels,
      repoRoot: root,
      tag,
      srcPrefix: 'apps/desktop/src'
    }),
    ...checkImportGate({ okvevoRoot, srcRoot, overrideRels }),
    ...checkShellWaiver({ waiver, srcRoot, overrideRels })
  ]

  if (errors.length) {
    console.error('check_overrides failed:')
    for (const e of errors) console.error(`  ${e}`)
    process.exit(1)
  }

  console.log(
    `check_overrides: ok (${overrideRels.length} overrides, ${waiver.size} waived shells, import gate clean, SHAs vs ${tag})`
  )
}

main(process.argv.slice(2))
