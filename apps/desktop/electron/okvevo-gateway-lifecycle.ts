/**
 * OkVevo product rule: quitting or updating the desktop app must not leave
 * the detached gateway (osascript wrapper + python child) running. Upstream
 * Hermes intentionally keeps it for attach-mode messaging/cron; OkVevo is
 * local-desktop-only and that leftover causes the next launch to exit 75
 * ("already owns this host… not published yet").
 *
 * Never stop or replace a gateway the user started from the CLI.
 */

import { execFileSync as nodeExecFileSync } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'

import { fileExists } from './fs-probes'
import { bundledPayload, payloadTicketRuntime } from './payload-backend'

/** Bundled interpreter for upstream `gateway.status` start-time checks. Dev falls back to the checkout venv. */
export function okvevoGatewayPythonDeps(input: {
  appPath: string
  env?: NodeJS.ProcessEnv
  resourcesPath: string
}): { pythonCommand?: string, pythonCwd?: string, pythonEnv?: NodeJS.ProcessEnv } {
  const env = input.env ?? process.env
  const payload = bundledPayload(input.resourcesPath)

  if (payload) {
    const ticket = payloadTicketRuntime(payload)

    return {
      pythonCommand: ticket.ticketCommand,
      pythonEnv: { ...env, ...ticket.ticketEnv },
      pythonCwd: payload.repoDir
    }
  }

  const repoRoot = path.resolve(input.appPath, '../..')

  const candidates = [
    env.HERMES_PYTHON,
    path.join(repoRoot, '.venv', 'bin', 'python'),
    path.join(repoRoot, '.venv', 'Scripts', 'python.exe')
  ].filter((candidate): candidate is string => Boolean(candidate) && fileExists(candidate))

  const pythonCommand = candidates[0]

  if (!pythonCommand) {
    return {}
  }

  return {
    pythonCommand,
    pythonEnv: { ...env, PYTHONPATH: [repoRoot, env.PYTHONPATH].filter(Boolean).join(path.delimiter) },
    pythonCwd: repoRoot
  }
}

export const OKVEVO_DESKTOP_GATEWAY_MARKER = 'okvevo-desktop-gateway.json'
/** Soft SIGTERM wait before escalating to SIGKILL (capped by stop budget). */
export const OKVEVO_GATEWAY_STOP_GRACE_MS = 4_000
/** Hard ceiling for the whole stop (graceful + kill). Quit must never hang. */
export const OKVEVO_GATEWAY_STOP_BUDGET_MS = 5_000
export const OKVEVO_GATEWAY_SOCKET_PROBE_MS = 750

export type GatewayLockRecord = {
  argv?: string[]
  hermes_home?: string
  kind?: string
  pid: number
  /** Upstream `gateway.lock` process-start fingerprint. */
  start_time?: number | null
}

export type DesktopGatewayMarker = {
  pid: number
  pidStartTime?: number | null
  /** Process group of the gateway. Launchd already starts osascript as the leader. */
  pgid?: number | null
  wrapperPid?: number | null
  wrapperPgid?: number | null
  wrapperStartTime?: number | null
  writtenAt: string
}

export type OkvevoGatewayLifecycleDeps = {
  clearTimeoutFn?: typeof clearTimeout
  connectSocket?: (sockPath: string, timeoutMs: number) => Promise<boolean>
  existsSync?: (p: string) => boolean
  execFileSync?: (file: string, args: string[], options: {
    cwd?: string
    encoding: 'utf8'
    env?: NodeJS.ProcessEnv
    timeout: number
  }) => string
  isPidAlive?: (pid: number) => boolean
  kill?: (pid: number, signal: NodeJS.Signals) => void
  /** True when upstream `get_process_start_time` matches the recorded fingerprint. */
  processMatches?: (pid: number, expectedStart: number) => boolean
  /** POSIX process group id (`ps -o pgid=`). Null on Windows. */
  processGroupId?: (pid: number) => number | null
  /** This Electron process's group. Never signal it — that would kill the app. */
  ownPgid?: () => number | null
  /**
   * Signal a process group: `kill(-pgid, signal)`. Probe with signal `0`.
   * Throw `ESRCH` when the group has no members.
   */
  signalGroup?: (pgid: number, signal: NodeJS.Signals | 0) => void
  pythonCommand?: string
  pythonCwd?: string
  pythonEnv?: NodeJS.ProcessEnv
  readProcessStart?: (pid: number) => number | null
  now?: () => number
  parentPid?: (pid: number) => number | null
  processCmdline?: (pid: number) => string
  readFileSync?: (p: string, encoding: BufferEncoding) => string
  /** Best-effort `hermes gateway stop` (graceful). Never throws. */
  runGatewayStop?: () => Promise<void>
  setTimeoutFn?: typeof setTimeout
  sleep?: (ms: number) => Promise<void>
  writeFileSync?: (p: string, data: string) => void
  rmSync?: (p: string) => void
}

function defaultIsPidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) {
    return false
  }

  try {
    process.kill(pid, 0)

    return true
  } catch {
    return false
  }
}

function defaultKill(pid: number, signal: NodeJS.Signals): void {
  try {
    process.kill(pid, signal)
  } catch {
    /* already gone */
  }

  // Mac detached gateway is osascript → python; killing the process group
  // covers children the marker may not list. Negative PID is POSIX-only.
  if (process.platform === 'win32' || !Number.isInteger(pid) || pid <= 0) {
    return
  }

  try {
    process.kill(-pid, signal)
  } catch {
    /* not a group leader / already gone */
  }
}

function defaultConnectSocket(sockPath: string, timeoutMs: number): Promise<boolean> {
  return new Promise(resolve => {
    const socket = net.createConnection(sockPath)
    let settled = false

    const finish = (ok: boolean) => {
      if (settled) {
        return
      }

      settled = true
      socket.removeAllListeners()
      socket.destroy()
      resolve(ok)
    }

    socket.setTimeout(timeoutMs)
    socket.once('connect', () => finish(true))
    socket.once('timeout', () => finish(false))
    socket.once('error', () => finish(false))
  })
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function defaultParentPid(pid: number): number | null {
  try {
    const out = nodeExecFileSync('ps', ['-o', 'ppid=', '-p', String(pid)], {
      encoding: 'utf8',
      timeout: 2_000
    }).trim()

    const ppid = Number.parseInt(out, 10)

    return Number.isInteger(ppid) && ppid > 1 ? ppid : null
  } catch {
    return null
  }
}

function defaultProcessGroupId(pid: number): number | null {
  if (process.platform === 'win32' || !Number.isInteger(pid) || pid <= 0) {
    return null
  }

  try {
    const out = nodeExecFileSync('ps', ['-o', 'pgid=', '-p', String(pid)], {
      encoding: 'utf8',
      timeout: 2_000
    }).trim()

    const pgid = Number.parseInt(out, 10)

    return Number.isInteger(pgid) && pgid > 0 ? pgid : null
  } catch {
    return null
  }
}

function defaultOwnPgid(): number | null {
  return defaultProcessGroupId(process.pid)
}

function defaultSignalGroup(pgid: number, signal: NodeJS.Signals | 0): void {
  if (!Number.isInteger(pgid) || pgid <= 0) {
    return
  }

  process.kill(-pgid, signal)
}

function groupIsGone(
  pgid: number,
  signalGroup: (pgid: number, signal: NodeJS.Signals | 0) => void
): boolean {
  try {
    signalGroup(pgid, 0)

    return false
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ESRCH'
  }
}

function resolveProcessGroupId(deps: OkvevoGatewayLifecycleDeps): (pid: number) => number | null {
  if (deps.processGroupId) {
    return deps.processGroupId
  }

  // Injected `kill` is the unit-test seam. Don't shell out to `ps` and signal a real group.
  if (deps.kill) {
    return () => null
  }

  return defaultProcessGroupId
}

function defaultProcessCmdline(pid: number): string {
  try {
    return nodeExecFileSync('ps', ['-o', 'command=', '-p', String(pid)], {
      encoding: 'utf8',
      timeout: 2_000
    }).trim()
  } catch {
    return ''
  }
}

const START_TIME_CODE = [
  'from gateway.status import get_process_start_time',
  'import sys',
  'live = get_process_start_time(int(sys.argv[1]))',
  'print("" if live is None else int(live))'
].join('\n')

const MATCH_CODE = [
  'from gateway.status import get_process_start_time, start_time_fingerprints_match',
  'import sys',
  'pid, expected = int(sys.argv[1]), int(sys.argv[2])',
  'live = get_process_start_time(pid)',
  'try:',
  '    ok = live is not None and start_time_fingerprints_match(expected, live)',
  'except (TypeError, ValueError):',
  '    ok = False',
  'print("yes" if ok else "no")'
].join('\n')

function recordedStart(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

function askPython(deps: OkvevoGatewayLifecycleDeps, code: string, args: string[]): string | null {
  if (!deps.pythonCommand) {
    return null
  }

  try {
    const execFileSync = deps.execFileSync ?? nodeExecFileSync

    return String(execFileSync(deps.pythonCommand, ['-c', code, ...args], {
      cwd: deps.pythonCwd,
      encoding: 'utf8',
      env: deps.pythonEnv,
      timeout: 8_000
    })).trim()
  } catch {
    return null
  }
}

function readStart(deps: OkvevoGatewayLifecycleDeps, pid: number): number | null {
  if (deps.readProcessStart) {
    return recordedStart(deps.readProcessStart(pid))
  }

  return recordedStart(Number(askPython(deps, START_TIME_CODE, [String(pid)])))
}

function sameProcess(deps: OkvevoGatewayLifecycleDeps, pid: number, expected: number): boolean {
  if (deps.processMatches) {
    return deps.processMatches(pid, expected)
  }

  return askPython(deps, MATCH_CODE, [String(pid), String(expected)]) === 'yes'
}

export function desktopGatewayMarkerPath(hermesHome: string): string {
  return path.join(hermesHome, OKVEVO_DESKTOP_GATEWAY_MARKER)
}

export function gatewayLockPath(hermesHome: string): string {
  return path.join(hermesHome, 'gateway.lock')
}

export function gatewaySockPath(hermesHome: string): string {
  return path.join(hermesHome, 'gateway.sock')
}

export function parseGatewayLock(raw: string): GatewayLockRecord | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GatewayLockRecord>

    if (!Number.isInteger(parsed.pid) || (parsed.pid as number) <= 0) {
      return null
    }

    return {
      pid: parsed.pid as number,
      kind: typeof parsed.kind === 'string' ? parsed.kind : undefined,
      argv: Array.isArray(parsed.argv) ? parsed.argv.map(String) : undefined,
      hermes_home: typeof parsed.hermes_home === 'string' ? parsed.hermes_home : undefined,
      start_time: recordedStart(parsed.start_time)
    }
  } catch {
    return null
  }
}

export function readGatewayLock(
  hermesHome: string,
  deps: Pick<OkvevoGatewayLifecycleDeps, 'existsSync' | 'readFileSync'> = {}
): GatewayLockRecord | null {
  const existsSync = deps.existsSync ?? fs.existsSync
  const readFileSync = deps.readFileSync ?? fs.readFileSync
  const lockPath = gatewayLockPath(hermesHome)

  if (!existsSync(lockPath)) {
    return null
  }

  try {
    return parseGatewayLock(readFileSync(lockPath, 'utf8'))
  } catch {
    return null
  }
}

/**
 * True when the lock argv is clearly the packaged OkVevo desktop payload —
 * never a user CLI `hermes gateway run` from PATH or a git checkout.
 */
export function isOkvevoPackagedGateway(record: GatewayLockRecord | null | undefined): boolean {
  if (!record?.argv?.length) {
    return false
  }

  const joined = record.argv.join('\0')

  return (
    /OkVevo\.app[/\\]/i.test(joined) ||
    /[/\\]OkVevo[/\\].*agent-payload/i.test(joined) ||
    /OkVevo\.exe/i.test(joined) ||
    /[/\\]agent-payload[/\\].*hermes_cli[/\\]main\.py/i.test(joined)
  )
}

export function readDesktopGatewayMarker(
  hermesHome: string,
  deps: Pick<OkvevoGatewayLifecycleDeps, 'existsSync' | 'readFileSync'> = {}
): DesktopGatewayMarker | null {
  const existsSync = deps.existsSync ?? fs.existsSync
  const readFileSync = deps.readFileSync ?? fs.readFileSync
  const markerPath = desktopGatewayMarkerPath(hermesHome)

  if (!existsSync(markerPath)) {
    return null
  }

  try {
    const parsed = JSON.parse(readFileSync(markerPath, 'utf8')) as Partial<DesktopGatewayMarker>

    if (!Number.isInteger(parsed.pid) || (parsed.pid as number) <= 0) {
      return null
    }

    const recordedPid = (value: unknown): number | null =>
      Number.isInteger(value) && (value as number) > 0 ? (value as number) : null

    return {
      pid: parsed.pid as number,
      pidStartTime: recordedStart(parsed.pidStartTime),
      pgid: recordedPid(parsed.pgid),
      wrapperPid: recordedPid(parsed.wrapperPid),
      wrapperPgid: recordedPid(parsed.wrapperPgid),
      wrapperStartTime: recordedStart(parsed.wrapperStartTime),
      writtenAt: typeof parsed.writtenAt === 'string' ? parsed.writtenAt : ''
    }
  } catch {
    return null
  }
}

export function writeDesktopGatewayMarker(
  hermesHome: string,
  pid: number,
  deps: OkvevoGatewayLifecycleDeps = {}
): void {
  if (!Number.isInteger(pid) || pid <= 0) {
    return
  }

  const writeFileSync = deps.writeFileSync ?? fs.writeFileSync
  const parentPid = deps.parentPid ?? defaultParentPid
  const processCmdline = deps.processCmdline ?? defaultProcessCmdline
  const wrapperPid = parentPid(pid)
  const wrapperCmd = wrapperPid ? processCmdline(wrapperPid) : ''
  const keepWrapper = wrapperPid && /osascript/i.test(wrapperCmd) ? wrapperPid : null

  // Tests inject parentPid/kill. Production reads the launchd group (osascript is the leader).
  const processGroupId =
    deps.processGroupId ?? (deps.parentPid || deps.kill ? () => null : defaultProcessGroupId)

  const pgid = processGroupId(pid)
  const wrapperPgid = keepWrapper ? processGroupId(keepWrapper) : null

  const marker: DesktopGatewayMarker = {
    pid,
    pidStartTime: readStart(deps, pid),
    pgid,
    wrapperPid: keepWrapper,
    wrapperPgid,
    wrapperStartTime: keepWrapper ? readStart(deps, keepWrapper) : null,
    writtenAt: new Date().toISOString()
  }

  writeFileSync(desktopGatewayMarkerPath(hermesHome), `${JSON.stringify(marker)}\n`)
}

/**
 * True when quit/update must stop a desktop-launched gateway: live packaged
 * lock owner, or a marker file (even if the PID is already gone — so we clear
 * the stale marker on the way out).
 */
export function hasOkvevoOwnedDesktopGateway(
  hermesHome: string,
  deps: OkvevoGatewayLifecycleDeps = {}
): boolean {
  if (readDesktopGatewayMarker(hermesHome, deps)) {
    return true
  }

  const lock = readGatewayLock(hermesHome, deps)
  const isPidAlive = deps.isPidAlive ?? defaultIsPidAlive

  return Boolean(lock && isOkvevoPackagedGateway(lock) && isPidAlive(lock.pid))
}

export function clearDesktopGatewayMarker(
  hermesHome: string,
  deps: Pick<OkvevoGatewayLifecycleDeps, 'existsSync' | 'rmSync'> = {}
): void {
  const existsSync = deps.existsSync ?? fs.existsSync
  const rmSync = deps.rmSync ?? ((p: string) => fs.rmSync(p, { force: true }))
  const markerPath = desktopGatewayMarkerPath(hermesHome)

  if (existsSync(markerPath)) {
    try {
      rmSync(markerPath)
    } catch {
      /* best-effort */
    }
  }
}

/** Record the live lock PID after a successful Desktop ensure. */
export function recordDesktopGatewayAfterEnsure(
  hermesHome: string,
  deps: OkvevoGatewayLifecycleDeps = {}
): void {
  const lock = readGatewayLock(hermesHome, deps)

  if (!lock || !isOkvevoPackagedGateway(lock)) {
    return
  }

  writeDesktopGatewayMarker(hermesHome, lock.pid, deps)
}

/**
 * Lock owner is a prior OkVevo Desktop launch (marker and/or packaged argv)
 * whose control socket does not answer — same situation as needing --replace.
 * Never true for a CLI-started gateway.
 */
export async function shouldTakeOverStaleDesktopGateway(
  hermesHome: string,
  deps: OkvevoGatewayLifecycleDeps = {}
): Promise<boolean> {
  const lock = readGatewayLock(hermesHome, deps)

  if (!lock) {
    return false
  }

  const isPidAlive = deps.isPidAlive ?? defaultIsPidAlive
  const marker = readDesktopGatewayMarker(hermesHome, deps)
  const ours = (marker && marker.pid === lock.pid) || isOkvevoPackagedGateway(lock)

  if (!ours || !isPidAlive(lock.pid)) {
    return false
  }

  const expected = recordedStart(lock.start_time)

  if (expected == null || !sameProcess(deps, lock.pid, expected)) {
    clearDesktopGatewayMarker(hermesHome, deps)

    return false
  }

  const existsSync = deps.existsSync ?? fs.existsSync
  const sock = gatewaySockPath(hermesHome)

  if (!existsSync(sock)) {
    return true
  }

  const connectSocket = deps.connectSocket ?? defaultConnectSocket
  const answers = await connectSocket(sock, OKVEVO_GATEWAY_SOCKET_PROBE_MS)

  return !answers
}

function pidsToSignal(hermesHome: string, deps: OkvevoGatewayLifecycleDeps): Array<{ expected: number, pid: number }> {
  const lock = readGatewayLock(hermesHome, deps)
  const marker = readDesktopGatewayMarker(hermesHome, deps)
  const targets: Array<{ expected: number | null, pid: number }> = []

  if (lock && ((marker && marker.pid === lock.pid) || isOkvevoPackagedGateway(lock))) {
    targets.push({ pid: lock.pid, expected: recordedStart(lock.start_time) })
  } else if (marker) {
    targets.push({ pid: marker.pid, expected: recordedStart(marker.pidStartTime) })
  }

  if (marker?.wrapperPid) {
    targets.push({ pid: marker.wrapperPid, expected: recordedStart(marker.wrapperStartTime) })
  }

  const isPidAlive = deps.isPidAlive ?? defaultIsPidAlive
  const matched: Array<{ expected: number, pid: number }> = []

  for (const target of targets) {
    if (target.expected == null || !isPidAlive(target.pid) || !sameProcess(deps, target.pid, target.expected)) {
      continue
    }

    matched.push({ pid: target.pid, expected: target.expected })
  }

  return matched
}

async function waitUntilDead(
  pids: number[],
  graceMs: number,
  deps: OkvevoGatewayLifecycleDeps
): Promise<boolean> {
  const isPidAlive = deps.isPidAlive ?? defaultIsPidAlive
  const sleep = deps.sleep ?? defaultSleep
  const now = deps.now ?? Date.now
  const deadline = now() + graceMs

  while (now() < deadline) {
    if (pids.every(pid => !isPidAlive(pid))) {
      return true
    }

    await sleep(100)
  }

  return pids.every(pid => !isPidAlive(pid))
}

type GroupStopTrace = { pgid: number, signal: 'SIGTERM' | 'SIGKILL', confirmed: boolean }

function rememberPgid(ids: number[], pgid: number | null | undefined, own: number | null): void {
  if (!pgid || pgid <= 0 || pgid === own || ids.includes(pgid)) {
    return
  }

  ids.push(pgid)
}

function matchedGroupIds(
  hermesHome: string,
  deps: OkvevoGatewayLifecycleDeps,
  marker: DesktopGatewayMarker | null,
  own: number | null
): number[] {
  const ids: number[] = []
  const processGroupId = resolveProcessGroupId(deps)

  for (const target of pidsToSignal(hermesHome, deps)) {
    const live = processGroupId(target.pid)

    if (live) {
      rememberPgid(ids, live, own)

      continue
    }

    if (marker && target.pid === marker.pid) {
      rememberPgid(ids, marker.pgid, own)
    }

    if (marker && target.pid === marker.wrapperPid) {
      rememberPgid(ids, marker.wrapperPgid, own)
    }
  }

  return ids
}

function replacementGroupId(
  hermesHome: string,
  deps: OkvevoGatewayLifecycleDeps,
  own: number | null,
  already: number[]
): number | null {
  const lock = readGatewayLock(hermesHome, deps)
  const isPidAlive = deps.isPidAlive ?? defaultIsPidAlive

  if (!lock || !isOkvevoPackagedGateway(lock) || !isPidAlive(lock.pid)) {
    return null
  }

  const pgid = resolveProcessGroupId(deps)(lock.pid)

  if (!pgid || pgid === own || already.includes(pgid)) {
    return null
  }

  if (groupIsGone(pgid, deps.signalGroup ?? defaultSignalGroup)) {
    return null
  }

  return pgid
}

async function signalGroupUntilGone(
  pgid: number,
  deps: OkvevoGatewayLifecycleDeps,
  remaining: () => number
): Promise<GroupStopTrace> {
  const signalGroup = deps.signalGroup ?? defaultSignalGroup
  const sleep = deps.sleep ?? defaultSleep
  const now = deps.now ?? Date.now

  const wait = async (signal: 'SIGTERM' | 'SIGKILL', waitMs: number): Promise<boolean> => {
    try {
      signalGroup(pgid, signal)
    } catch {
      /* already gone */
    }

    if (groupIsGone(pgid, signalGroup)) {
      return true
    }

    const deadline = now() + waitMs

    while (now() < deadline) {
      if (groupIsGone(pgid, signalGroup)) {
        return true
      }

      await sleep(100)
    }

    return groupIsGone(pgid, signalGroup)
  }

  const grace = Math.min(OKVEVO_GATEWAY_STOP_GRACE_MS, remaining())

  if (grace > 0 && (await wait('SIGTERM', grace))) {
    return { pgid, signal: 'SIGTERM', confirmed: true }
  }

  if (groupIsGone(pgid, signalGroup)) {
    return { pgid, signal: 'SIGTERM', confirmed: true }
  }

  const confirmed = await wait('SIGKILL', Math.min(1_000, Math.max(0, remaining())))

  return { pgid, signal: 'SIGKILL', confirmed }
}

function formatGroupDetail(
  marker: DesktopGatewayMarker | null,
  lock: GatewayLockRecord | null,
  traces: GroupStopTrace[]
): string {
  const who = `gatewayPid=${marker?.pid ?? lock?.pid ?? 'none'} osascriptPid=${marker?.wrapperPid ?? 'none'}`

  const signals = traces
    .map(trace => `pgid=${trace.pgid} signal=${trace.signal} death=${trace.confirmed ? 'confirmed' : 'unconfirmed'}`)
    .join('; ')

  return signals ? `${who} ${signals}` : who
}

/**
 * OKVEVO-PATCH(gateway-quit): upstream leaves the detached gateway running after
 * Desktop quits. OkVevo must not: a leftover launchd job makes the next launch
 * exit 75. Signal the whole process group (`kill(-pgid)`), and delete the marker
 * only after `kill(-pgid, 0)` raises ESRCH. A quit-time re-ensure starts a new
 * group — stop that one too before reporting success. Drop when upstream fixes.
 *
 * Graceful `hermes gateway stop` first, then SIGTERM, then SIGKILL, inside the
 * hard budget. Quit must not hang.
 */
export async function stopOkvevoDesktopGateway(
  hermesHome: string,
  deps: OkvevoGatewayLifecycleDeps = {},
  options: { budgetMs?: number } = {}
): Promise<{ stopped: boolean, reason: string, detail: string }> {
  const lock = readGatewayLock(hermesHome, deps)
  const marker = readDesktopGatewayMarker(hermesHome, deps)
  const isPidAlive = deps.isPidAlive ?? defaultIsPidAlive
  const now = deps.now ?? Date.now
  const budgetMs = options.budgetMs ?? OKVEVO_GATEWAY_STOP_BUDGET_MS
  const started = now()
  const remaining = (): number => Math.max(0, budgetMs - (now() - started))

  const ours =
    (marker && lock && marker.pid === lock.pid) ||
    isOkvevoPackagedGateway(lock) ||
    (marker && isPidAlive(marker.pid))

  if (!ours) {
    return { stopped: false, reason: 'not_desktop_owned', detail: '' }
  }

  const pids = pidsToSignal(hermesHome, deps).map(target => target.pid)

  if (!pids.length) {
    clearDesktopGatewayMarker(hermesHome, deps)

    return { stopped: false, reason: 'stale_pid', detail: '' }
  }

  if (deps.runGatewayStop) {
    const stopBudget = Math.min(2_000, remaining())

    if (stopBudget > 0) {
      try {
        await Promise.race([
          deps.runGatewayStop(),
          (deps.sleep ?? defaultSleep)(stopBudget)
        ])
      } catch {
        /* best-effort */
      }
    }
  }

  const own = deps.ownPgid ? deps.ownPgid() : deps.kill ? null : defaultOwnPgid()
  const groups = matchedGroupIds(hermesHome, deps, marker, own)

  if (groups.length) {
    const traces: GroupStopTrace[] = []

    for (const pgid of groups) {
      traces.push(await signalGroupUntilGone(pgid, deps, remaining))
    }

    const extra = replacementGroupId(hermesHome, deps, own, traces.map(trace => trace.pgid))

    if (extra) {
      traces.push(await signalGroupUntilGone(extra, deps, remaining))
    }

    const still = replacementGroupId(hermesHome, deps, own, traces.map(trace => trace.pgid))
    const dead = traces.every(trace => trace.confirmed) && !still

    if (dead) {
      clearDesktopGatewayMarker(hermesHome, deps)
    }

    return {
      stopped: dead,
      reason: dead ? (traces.some(trace => trace.signal === 'SIGKILL') ? 'forced' : 'graceful') : 'still_alive',
      detail: formatGroupDetail(marker, lock, traces)
    }
  }

  const kill = deps.kill ?? defaultKill

  for (const pid of pids) {
    kill(pid, 'SIGTERM')
  }

  const termWait = Math.min(OKVEVO_GATEWAY_STOP_GRACE_MS, remaining())
  let dead = termWait > 0 ? await waitUntilDead(pids, termWait, deps) : pids.every(pid => !isPidAlive(pid))
  let forced = false

  if (!dead) {
    forced = true

    for (const pid of pids) {
      if (isPidAlive(pid)) {
        kill(pid, 'SIGKILL')
      }
    }

    const killWait = Math.min(1_000, remaining())

    if (killWait > 0) {
      dead = await waitUntilDead(pids, killWait, deps)
    } else {
      dead = pids.every(pid => !isPidAlive(pid))
    }
  }

  // Never clear the marker while a targeted PID is still alive — next boot reclaim needs it.
  if (dead) {
    clearDesktopGatewayMarker(hermesHome, deps)
  }

  return {
    stopped: dead,
    reason: dead ? (forced ? 'forced' : 'graceful') : 'still_alive',
    detail: `gatewayPid=${pids.join(',')} osascriptPid=${marker?.wrapperPid ?? 'none'} signal=${forced ? 'SIGKILL' : 'SIGTERM'} death=${dead ? 'confirmed' : 'unconfirmed'}`
  }
}

/** On start: if our prior gateway holds the lock but its socket is dead, stop it so ensure can bind. */
export async function reclaimStaleOkvevoDesktopGateway(
  hermesHome: string,
  deps: OkvevoGatewayLifecycleDeps = {}
): Promise<{ replaced: boolean; reason: string }> {
  if (!(await shouldTakeOverStaleDesktopGateway(hermesHome, deps))) {
    return { replaced: false, reason: 'not_stale_desktop' }
  }

  const result = await stopOkvevoDesktopGateway(hermesHome, deps)

  return { replaced: result.stopped, reason: result.reason }
}
