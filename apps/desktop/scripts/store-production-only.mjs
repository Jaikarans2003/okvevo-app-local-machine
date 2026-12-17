/**
 * Fail-closed guards: Microsoft Store packages are production-only.
 * Store = annotated v* tags whose commit is on main (never staging / feature / PR).
 *
 * Usage (CI):
 *   node scripts/store-production-only.mjs --assert-store-ready
 *   node scripts/store-production-only.mjs --assert-publish-ref
 *   node scripts/store-production-only.mjs --assert-version-sync --expected 1.0.0 --mac-dmg path --win-exe path --msix-version 1.0.0.0
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const STORE_PRODUCTION_ONLY_MSG = 'Store packages are production-only'
export const STORE_PUBLISH_MAIN_MSG =
  'msstore publish requires refs/tags/v* whose commit is an ancestor of origin/main'

/** @param {{ ref?: string, refName?: string, refType?: string, storeReady?: boolean }} opts */
export function assertStoreReadyAllowed(opts = {}) {
  const storeReady = Boolean(opts.storeReady)
  if (!storeReady) return { ok: true }

  const ref = String(opts.ref ?? '')
  const refName = String(opts.refName ?? '')
  const refType = String(opts.refType ?? '')

  const isVTag =
    (refType === 'tag' && (ref.startsWith('refs/tags/v') || /^v\d+\.\d+\.\d+$/.test(refName))) ||
    /^refs\/tags\/v\d+\.\d+\.\d+$/.test(ref)
  const isMain = ref === 'refs/heads/main' || refName === 'main'

  if (isVTag || isMain) return { ok: true }
  return { ok: false, error: STORE_PRODUCTION_ONLY_MSG }
}

/**
 * Publish job: v* tag only, and GITHUB_SHA must be on main.
 * @param {{ ref?: string, sha?: string, isAncestorOfMain?: boolean | null }} opts
 */
export function assertStorePublishAllowed(opts = {}) {
  const ref = String(opts.ref ?? '')
  if (!ref.startsWith('refs/tags/v')) {
    return { ok: false, error: STORE_PUBLISH_MAIN_MSG }
  }
  if (opts.isAncestorOfMain === false) {
    return { ok: false, error: STORE_PUBLISH_MAIN_MSG }
  }
  if (opts.isAncestorOfMain !== true) {
    return { ok: false, error: `${STORE_PUBLISH_MAIN_MSG} (ancestor check missing)` }
  }
  return { ok: true }
}

/** Staging may sideload-test an .msix; never a Partner Center .msixupload. */
export function stagingMsixArtifactName() {
  return 'okvevo-msix-STAGING-TEST-NOT-FOR-STORE'
}

export function productionMsixUploadArtifactName() {
  return 'okvevo-msixupload'
}

/** Upload .msixupload only for production pack_target on a v* tag. */
export function shouldUploadMsixupload({ packTarget, ref } = {}) {
  return String(packTarget) === 'production' && String(ref ?? '').startsWith('refs/tags/v')
}

/**
 * One v* tag drives Mac x.y.z, Windows x.y.z, MSIX x.y.z.0.
 * @param {{ expected: string, macVersion?: string, winVersion?: string, msixVersion?: string }} opts
 */
export function assertReleaseVersionSync(opts) {
  const expected = String(opts.expected || '').trim()
  if (!/^\d+\.\d+\.\d+$/.test(expected)) {
    return { ok: false, error: `expected version must be X.Y.Z, got ${JSON.stringify(expected)}` }
  }
  const wantMsix = `${expected}.0`
  const errors = []
  if (opts.macVersion != null && String(opts.macVersion) !== expected) {
    errors.push(`Mac version ${JSON.stringify(opts.macVersion)} != tag ${expected}`)
  }
  if (opts.winVersion != null && String(opts.winVersion) !== expected) {
    errors.push(`Windows version ${JSON.stringify(opts.winVersion)} != tag ${expected}`)
  }
  if (opts.msixVersion != null && String(opts.msixVersion) !== wantMsix) {
    errors.push(`MSIX Version ${JSON.stringify(opts.msixVersion)} != ${wantMsix}`)
  }
  if (errors.length) return { ok: false, error: errors.join('\n') }
  return { ok: true, msixVersion: wantMsix }
}

/** Parse OkVevo-{ver}-mac-*.dmg / OkVevo-{ver}-win-*.exe basename → ver */
export function versionFromArtifactBasename(name) {
  const base = path.basename(String(name || ''))
  const m = /^OkVevo-(\d+\.\d+\.\d+)-(?:mac|win)/.exec(base)
  return m ? m[1] : null
}

export function mergeBaseIsAncestor(sha, mainRef = 'origin/main', { cwd, git = 'git' } = {}) {
  const r = spawnSync(git, ['merge-base', '--is-ancestor', sha, mainRef], {
    cwd,
    encoding: 'utf8'
  })
  if (r.status === 0) return true
  if (r.status === 1) return false
  throw new Error(`git merge-base --is-ancestor failed: ${r.stderr || r.stdout || r.status}`)
}

const isMain =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  const argv = process.argv.slice(2)
  const flag = argv[0]

  if (flag === '--assert-store-ready') {
    const storeReady = String(process.env.STORE_READY ?? '').toLowerCase() === 'true'
    const result = assertStoreReadyAllowed({
      storeReady,
      ref: process.env.GITHUB_REF,
      refName: process.env.GITHUB_REF_NAME,
      refType: process.env.GITHUB_REF_TYPE
    })
    if (!result.ok) {
      console.error(`::error::${result.error}`)
      process.exit(1)
    }
    console.log('store_ready gate: ok (production ref or store_ready=false)')
    process.exit(0)
  }

  if (flag === '--assert-publish-ref') {
    const sha = String(process.env.GITHUB_SHA || '').trim()
    if (!sha) {
      console.error(`::error::${STORE_PUBLISH_MAIN_MSG} (GITHUB_SHA empty)`)
      process.exit(1)
    }
    const fetch = spawnSync('git', ['fetch', '--no-tags', 'origin', 'main:refs/remotes/origin/main'], {
      encoding: 'utf8'
    })
    if (fetch.status !== 0) {
      // okvevo remote repos often use `origin` = Nous; try fetching main from default remote tip name.
      const alt = spawnSync('git', ['fetch', '--no-tags', 'origin', '+refs/heads/main:refs/remotes/origin/main'], {
        encoding: 'utf8'
      })
      if (alt.status !== 0) {
        console.error(`::error::failed to fetch origin/main for Store publish ancestor check`)
        console.error(fetch.stderr || alt.stderr)
        process.exit(1)
      }
    }
    let ancestor
    try {
      ancestor = mergeBaseIsAncestor(sha, 'origin/main')
    } catch (err) {
      console.error(`::error::${err instanceof Error ? err.message : err}`)
      process.exit(1)
    }
    const result = assertStorePublishAllowed({
      ref: process.env.GITHUB_REF,
      sha,
      isAncestorOfMain: ancestor
    })
    if (!result.ok) {
      console.error(`::error::${result.error}`)
      process.exit(1)
    }
    console.log(`Store publish ref ok: ${process.env.GITHUB_REF} on main (${sha.slice(0, 12)})`)
    process.exit(0)
  }

  if (flag === '--assert-version-sync') {
    const expectedIdx = argv.indexOf('--expected')
    const expected = expectedIdx >= 0 ? argv[expectedIdx + 1] : ''
    const macIdx = argv.indexOf('--mac-dmg')
    const winIdx = argv.indexOf('--win-exe')
    const macVerIdx = argv.indexOf('--mac-version')
    const winVerIdx = argv.indexOf('--win-version')
    const msixIdx = argv.indexOf('--msix-version')
    const macPath = macIdx >= 0 ? argv[macIdx + 1] : ''
    const winPath = winIdx >= 0 ? argv[winIdx + 1] : ''
    const msixVersion = msixIdx >= 0 ? argv[msixIdx + 1] : undefined
    let macVersion = macVerIdx >= 0 ? argv[macVerIdx + 1] : undefined
    let winVersion = winVerIdx >= 0 ? argv[winVerIdx + 1] : undefined
    if (macPath) {
      if (!fs.existsSync(macPath)) {
        console.error(`::error::missing Mac artifact ${macPath}`)
        process.exit(1)
      }
      macVersion = versionFromArtifactBasename(macPath)
    }
    if (winPath) {
      if (!fs.existsSync(winPath)) {
        console.error(`::error::missing Windows artifact ${winPath}`)
        process.exit(1)
      }
      winVersion = versionFromArtifactBasename(winPath)
    }
    const result = assertReleaseVersionSync({ expected, macVersion, winVersion, msixVersion })
    if (!result.ok) {
      console.error(`::error::${result.error}`)
      process.exit(1)
    }
    console.log(`Release version sync ok: ${expected} (MSIX ${result.msixVersion})`)
    process.exit(0)
  }

  console.error('Usage: store-production-only.mjs --assert-store-ready | --assert-publish-ref | --assert-version-sync ...')
  process.exit(2)
}
