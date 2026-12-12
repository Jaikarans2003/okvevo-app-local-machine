import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { setTimeout } from 'node:timers/promises'
import { resolveSigningIdentity } from './sign-nested-chromium.mjs'

export function redactCommandArgs(args) {
  const out = []
  for (let i = 0; i < args.length; i++) {
    const arg = String(args[i])
    if (arg === '--password' && i + 1 < args.length) {
      out.push(arg, '[REDACTED]')
      i++
    } else if (arg.startsWith('--password=')) {
      out.push('--password=[REDACTED]')
    } else {
      out.push(arg)
    }
  }
  return out
}

export function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(command, args, options, (error, stdout, stderr) => {
      if (error) {
        reject(
          Object.assign(new Error(
            `${command} ${redactCommandArgs(args).join(' ')} failed: ${stderr?.trim() || stdout?.trim() || error.message}`,
            { cause: error }
          ), { code: error.code, stdout, stderr })
        )
        return
      }
      resolve({ stdout, stderr })
    })
  })
}

function inlineKeyLooksValid(value) {
  return value.includes('BEGIN PRIVATE KEY') && value.includes('END PRIVATE KEY')
}

// These NSURLError codes mean a request to Apple got no answer: it timed out (-1001), its connection
// dropped (-1005), or the runner could not reach the host (-1003, -1004, -1006, -1009), which points at
// the runner's own network rather than at Apple. None of them is a verdict, so the same request is
// repeated within its time limit.
const LOST_CONTACT = /NSURLErrorDomain\s+Code=-(?:1001|1003|1004|1005|1006|1009)\b/
const CONTACT_DELAYS = [15000, 30000, 60000, 120000]
// Stapling starts after Apple has accepted the app. A runner that still cannot reach Apple's
// ticket service after this long is not worth holding for the rest of the notarization budget.
const STAPLE_CONTACT_WINDOW = 45 * 60 * 1000

function contactDelay(attempt) {
  return CONTACT_DELAYS[Math.min(attempt, CONTACT_DELAYS.length - 1)]
}

function commandOutput(error) {
  return `${error.stdout ?? ''}\n${error.stderr ?? ''}\n${error.message}`
}

function resolveApiKeyPath(rawValue) {
  const value = String(rawValue || '').trim()
  if (!value) return { keyPath: '', cleanup: () => {} }

  if (fs.existsSync(value)) {
    return { keyPath: value, cleanup: () => {} }
  }

  if (!inlineKeyLooksValid(value)) {
    throw new Error('APPLE_API_KEY must be a file path or inline .p8 key content')
  }

  const tempPath = path.join(os.tmpdir(), `hermes-notary-${Date.now()}-${process.pid}.p8`)
  fs.writeFileSync(tempPath, value, 'utf8')
  return {
    keyPath: tempPath,
    cleanup: () => {
      try {
        fs.rmSync(tempPath, { force: true })
      } catch {
        // Best-effort cleanup.
      }
    }
  }
}

const DEFAULT_APP_WAIT_BUDGET_MS = 4 * 60 * 60 * 1000
const DEFAULT_DMG_WAIT_BUDGET_MS = 60 * 60 * 1000

function resolveWaitBudgetMs(env, fallbackMs) {
  const mins = Number(env?.OKVEVO_NOTARIZE_TIMEOUT_MINUTES)
  return Number.isFinite(mins) && mins > 0 ? Math.round(mins * 60 * 1000) : fallbackMs
}

async function fetchNotaryLog(id, auth, run) {
  try {
    const result = await run('xcrun', ['notarytool', 'log', id, ...auth], { timeout: 120000 })
    return result.stdout
  } catch (error) {
    return `Could not retrieve Apple's diagnostic log: ${error.message}`
  }
}

async function submitAndStaple(uploadPath, staplePath, auth, { run, sleep, log, now, waitBudgetMs = DEFAULT_APP_WAIT_BUDGET_MS }) {
  log(`[notarize] submitting ${uploadPath}. Waiting for Apple's decision.`)
  const deadline = now() + waitBudgetMs
  let resumeId
  let result
  let submitError
  for (let attempt = 0; ; attempt++) {
    const remaining = Math.ceil(deadline - now())
    if (remaining <= 0) {
      throw new Error(`Notarization ${resumeId ?? uploadPath} exceeded the wait budget`, { cause: submitError })
    }
    const action = resumeId ? ['wait', resumeId] : ['submit', uploadPath, '--wait']
    try {
      result = await run('xcrun', [
        'notarytool', ...action, ...auth, '--timeout', `${Math.ceil(remaining / 1000)}s`, '--output-format', 'json'
      ], { timeout: remaining + 60000 })
      submitError = undefined
      break
    } catch (error) {
      // A rejected submission can still return a JSON result and a log ID.
      result = error
      submitError = error
      const output = commandOutput(error)
      if (!LOST_CONTACT.test(output)) break
      // The status-request URL identifies the uploaded app, unlike other UUIDs in the error.
      resumeId ??= output.match(/https:\/\/appstoreconnect\.apple\.com\/notary\/v2\/submissions\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?=[?\s,}]|$)/i)?.[1]
      const delay = contactDelay(attempt)
      if (!resumeId || now() + delay >= deadline) break
      log(`[notarize] lost contact with Apple while waiting for ${resumeId}. Resuming wait in ${delay / 1000}s.`)
      await sleep(delay)
    }
  }
  let submission
  try {
    submission = JSON.parse(result.stdout)
  } catch {
    throw submitError ?? new Error(`Invalid notarytool response: ${result.stdout}`)
  }
  const { id, status } = submission ?? {}
  if (typeof id !== 'string' || !id || typeof status !== 'string') {
    throw submitError ?? new Error(`Incomplete notarytool response: ${result.stdout}`)
  }
  if (resumeId && id !== resumeId) {
    throw new Error(`notarytool returned submission ${id} while waiting for ${resumeId}`)
  }
  log(`[notarize] submission ${id}: ${status}`)
  if (submitError || status !== 'Accepted') {
    const diagnostics = await fetchNotaryLog(id, auth, run)
    throw new Error(`Notarization ${id}: ${status}\n${diagnostics}`, { cause: submitError })
  }

  // Accepted tickets can take time to reach Apple's CloudKit lookup service.
  const ticketRetryLimit = 5
  const stapleDeadline = Math.min(deadline, now() + STAPLE_CONTACT_WINDOW)
  let ticketRetries = 0
  let contactRetries = 0
  for (let attempt = 1; ; attempt++) {
    try {
      log(`[notarize] stapling attempt ${attempt}`)
      await run('xcrun', ['stapler', 'staple', '-v', staplePath], { timeout: 120000 })
      log(`[notarize] ticket stapled for submission ${id}`)
      return
    } catch (error) {
      const output = commandOutput(error)
      if (error.code === 65 && /CloudKit query[^\n]*Record not found/i.test(output)) {
        if (ticketRetries === ticketRetryLimit) throw error
        const delay = contactDelay(ticketRetries++)
        log(`[notarize] accepted ticket not available. Retrying in ${delay / 1000}s.`)
        await sleep(delay)
        continue
      }
      if (!LOST_CONTACT.test(output)) throw error
      const delay = contactDelay(contactRetries++)
      if (now() + delay >= stapleDeadline) throw error
      log(`[notarize] lost contact with Apple while stapling ${id}. Retrying in ${delay / 1000}s.`)
      await sleep(delay)
    }
  }
}

export function resolveNotaryAuth(env = process.env, log = console.log) {
  const profile = String(env.APPLE_NOTARY_PROFILE || '').trim()
  if (profile) {
    return { auth: ['--keychain-profile', profile], cleanup: () => {} }
  }

  const keyId = String(env.APPLE_API_KEY_ID || '').trim()
  const issuer = String(env.APPLE_API_ISSUER || '').trim()
  const rawApiKey = String(env.APPLE_API_KEY || '').trim()
  if (rawApiKey && keyId && issuer) {
    const key = resolveApiKeyPath(rawApiKey)
    return { auth: ['--key', key.keyPath, '--key-id', keyId, '--issuer', issuer], cleanup: key.cleanup }
  }

  const appleId = String(env.APPLE_ID || '').trim()
  const applePassword = String(env.APPLE_APP_SPECIFIC_PASSWORD || '').trim()
  const appleTeamId = String(env.APPLE_TEAM_ID || '').trim()
  if (appleId && applePassword && appleTeamId) {
    return {
      auth: ['--apple-id', appleId, '--password', applePassword, '--team-id', appleTeamId],
      cleanup: () => {}
    }
  }

  if (env.OKVEVO_REQUIRE_NOTARIZE === '1') {
    throw new Error(
      'Signed macOS builds require notarization credentials. Set either (APPLE_API_KEY, APPLE_API_KEY_ID, APPLE_API_ISSUER), (APPLE_ID, APPLE_APP_SPECIFIC_PASSWORD, APPLE_TEAM_ID), or APPLE_NOTARY_PROFILE.'
    )
  }

  log(
    'Skipping notarization: neither API key credentials (APPLE_API_KEY/APPLE_API_KEY_ID/APPLE_API_ISSUER) nor Apple ID credentials (APPLE_ID/APPLE_APP_SPECIFIC_PASSWORD/APPLE_TEAM_ID) are configured.'
  )
  return null
}

async function defaultRebuildBlockMap(dmgPath, blockmapPath) {
  const { buildBlockMap } = await import('app-builder-lib/internal')
  const info = await buildBlockMap(dmgPath, 'gzip', blockmapPath)
  const blockMapSize = fs.statSync(blockmapPath).size
  return { ...info, blockMapSize }
}

export async function notarizeArtifact(event, {
  run = runCommand,
  env = process.env,
  sleep = setTimeout,
  log = console.log,
  now = () => performance.now(),
  platform = process.platform,
  resolveIdentity = resolveSigningIdentity,
  rebuildBlockMap = defaultRebuildBlockMap
} = {}) {
  if (platform !== 'darwin') return
  const file = event?.file
  if (!file || !file.endsWith('.dmg')) return
  if (!fs.existsSync(file)) {
    throw new Error(`Cannot notarize missing DMG artifact: ${file}`)
  }

  const authInfo = resolveNotaryAuth(env, log)
  if (!authInfo) return

  try {
    const { identity, keychain } = await resolveIdentity(event.packager)
    if (!identity) {
      if (env.OKVEVO_REQUIRE_NOTARIZE === '1') {
        throw new Error(`Cannot sign DMG ${path.basename(file)}: no Developer ID Application identity found.`)
      }
      log(`Skipping DMG signing/notarization: no Developer ID Application identity found for ${path.basename(file)}.`)
      return
    }

    const codesignArgs = ['--force', '--sign', identity, '--timestamp']
    if (keychain) codesignArgs.push('--keychain', keychain)
    codesignArgs.push(file)
    await run('codesign', codesignArgs)

    await submitAndStaple(file, file, authInfo.auth, {
      run, sleep, log, now,
      waitBudgetMs: resolveWaitBudgetMs(env, DEFAULT_DMG_WAIT_BUDGET_MS)
    })
    log(`[notarize] DMG stapled: ${path.basename(file)}`)

    const blockmapPath = `${file}.blockmap`
    const updated = await rebuildBlockMap(file, blockmapPath)
    if (event.updateInfo && typeof event.updateInfo === 'object') {
      event.updateInfo.sha512 = updated.sha512
      event.updateInfo.size = updated.size
      if (updated.blockMapSize != null) {
        event.updateInfo.blockMapSize = updated.blockMapSize
      }
    }
  } finally {
    authInfo.cleanup()
  }
}

export default async function notarize(context, {
  run = runCommand, env = process.env, sleep = setTimeout, log = console.log, now = () => performance.now()
} = {}) {
  const { electronPlatformName, appOutDir, packager } = context
  if (electronPlatformName !== 'darwin') return

  const appName = packager.appInfo.productFilename
  const appPath = path.join(appOutDir, `${appName}.app`)
  if (!fs.existsSync(appPath)) {
    throw new Error(`Cannot notarize missing app bundle: ${appPath}`)
  }

  const authInfo = resolveNotaryAuth(env, log)
  if (!authInfo) return

  const zipPath = path.join(appOutDir, `${appName}.zip`)
  try {
    await run('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', appPath, zipPath])
    await submitAndStaple(zipPath, appPath, authInfo.auth, {
      run, sleep, log, now,
      waitBudgetMs: resolveWaitBudgetMs(env, DEFAULT_APP_WAIT_BUDGET_MS)
    })
  } finally {
    try {
      fs.rmSync(zipPath, { force: true })
    } catch {
      // Best-effort cleanup.
    }
    authInfo.cleanup()
  }
}
