import assert from 'node:assert/strict'
import path from 'node:path'

import { test } from 'vitest'

import {
  clearDesktopGatewayMarker,
  hasOkvevoOwnedDesktopGateway,
  isOkvevoPackagedGateway,
  OKVEVO_GATEWAY_STOP_BUDGET_MS,
  okvevoGatewayPythonDeps,
  parseGatewayLock,
  reclaimStaleOkvevoDesktopGateway,
  shouldTakeOverStaleDesktopGateway,
  stopOkvevoDesktopGateway,
  writeDesktopGatewayMarker
} from './okvevo-gateway-lifecycle'

const HOME = '/tmp/okvevo-gw-home'

const PACKAGED = {
  pid: 4242,
  start_time: 111,
  kind: 'hermes-gateway',
  argv: [
    '/Applications/OkVevo.app/Contents/Resources/agent-payload/hermes-agent/hermes_cli/main.py',
    'gateway',
    'run',
    '--quiet'
  ],
  hermes_home: HOME
}

const CLI = {
  pid: 9001,
  kind: 'hermes-gateway',
  argv: ['/usr/local/bin/hermes', 'gateway', 'run'],
  hermes_home: HOME
}

test('parseGatewayLock reads a live lock record', () => {
  const record = parseGatewayLock(JSON.stringify(PACKAGED))
  assert.equal(record?.pid, 4242)
  assert.ok(isOkvevoPackagedGateway(record))
})

test('CLI argv is never treated as an OkVevo packaged gateway', () => {
  assert.equal(isOkvevoPackagedGateway(CLI), false)
  assert.equal(isOkvevoPackagedGateway(null), false)
})

test('shouldTakeOver is false for a live CLI owner even when the socket is dead', async () => {
  const files = new Map<string, string>([[path.join(HOME, 'gateway.lock'), JSON.stringify(CLI)]])

  const takeover = await shouldTakeOverStaleDesktopGateway(HOME, {
    existsSync: p => files.has(p) || p.endsWith('gateway.sock'),
    readFileSync: p => files.get(p) || '',
    isPidAlive: pid => pid === 9001,
    connectSocket: async () => false
  })

  assert.equal(takeover, false)
})

test('shouldTakeOver is true for a packaged owner whose socket does not answer', async () => {
  const files = new Map<string, string>([[path.join(HOME, 'gateway.lock'), JSON.stringify(PACKAGED)]])

  const takeover = await shouldTakeOverStaleDesktopGateway(HOME, {
    existsSync: p => files.has(p) || p.endsWith('gateway.sock'),
    readFileSync: p => files.get(p) || '',
    isPidAlive: pid => pid === 4242,
    connectSocket: async () => false,
    processMatches: () => true
  })

  assert.equal(takeover, true)
})

test('shouldTakeOver is false when the packaged owner still answers', async () => {
  const files = new Map<string, string>([[path.join(HOME, 'gateway.lock'), JSON.stringify(PACKAGED)]])

  const takeover = await shouldTakeOverStaleDesktopGateway(HOME, {
    existsSync: p => files.has(p) || p.endsWith('gateway.sock'),
    readFileSync: p => files.get(p) || '',
    isPidAlive: pid => pid === 4242,
    connectSocket: async () => true,
    processMatches: () => true
  })

  assert.equal(takeover, false)
})

test('stopOkvevoDesktopGateway SIGTERMs then SIGKILLs a stuck packaged owner and clears the marker', async () => {
  const files = new Map<string, string>([[path.join(HOME, 'gateway.lock'), JSON.stringify(PACKAGED)]])
  const alive = new Set([4242, 4240])
  const signals: Array<[number, string]> = []
  let stopped = false

  writeDesktopGatewayMarker(HOME, 4242, {
    writeFileSync: (p, data) => {
      files.set(p, data)
    },
    parentPid: () => 4240,
    processCmdline: pid => (pid === 4240 ? '/usr/bin/osascript -l JavaScript' : 'python gateway'),
    readProcessStart: pid => (pid === 4242 ? 111 : pid === 4240 ? 222 : null)
  })

  const result = await stopOkvevoDesktopGateway(HOME, {
    existsSync: p => files.has(p),
    readFileSync: p => files.get(p) || '',
    writeFileSync: (p, data) => {
      files.set(p, data)
    },
    rmSync: p => {
      files.delete(p)
    },
    isPidAlive: pid => alive.has(pid),
    kill: (pid, signal) => {
      signals.push([pid, signal])

      if (signal === 'SIGKILL') {
        alive.delete(pid)
      }
    },
    parentPid: () => 4240,
    processCmdline: pid => (pid === 4240 ? '/usr/bin/osascript -l JavaScript' : 'python'),
    processMatches: (pid, expected) => (pid === 4242 && expected === 111) || (pid === 4240 && expected === 222),
    runGatewayStop: async () => {
      stopped = true
    },
    sleep: async () => undefined,
    now: (() => {
      let t = 0

      return () => {
        t += 2_000

        return t
      }
    })()
  })

  assert.equal(result.stopped, true)
  assert.equal(stopped, true)
  assert.ok(signals.some(([pid, sig]) => pid === 4242 && sig === 'SIGTERM'))
  assert.ok(signals.some(([pid, sig]) => pid === 4240 && sig === 'SIGTERM'))
  assert.ok(signals.some(([, sig]) => sig === 'SIGKILL'))
  assert.equal(files.has(path.join(HOME, 'okvevo-desktop-gateway.json')), false)
})

test('stopOkvevoDesktopGateway is a no-op for a CLI gateway', async () => {
  const files = new Map<string, string>([[path.join(HOME, 'gateway.lock'), JSON.stringify(CLI)]])
  const signals: Array<[number, string]> = []

  const result = await stopOkvevoDesktopGateway(HOME, {
    existsSync: p => files.has(p),
    readFileSync: p => files.get(p) || '',
    isPidAlive: () => true,
    kill: (pid, signal) => signals.push([pid, signal]),
    runGatewayStop: async () => {
      throw new Error('must not stop CLI')
    }
  })

  assert.equal(result.stopped, false)
  assert.equal(result.reason, 'not_desktop_owned')
  assert.deepEqual(signals, [])
})

test('reclaimStaleOkvevoDesktopGateway stops a dead-socket packaged owner', async () => {
  const files = new Map<string, string>([[path.join(HOME, 'gateway.lock'), JSON.stringify(PACKAGED)]])
  const alive = new Set([4242])

  const result = await reclaimStaleOkvevoDesktopGateway(HOME, {
    existsSync: p => files.has(p) || p.endsWith('gateway.sock'),
    readFileSync: p => files.get(p) || '',
    rmSync: p => {
      files.delete(p)
    },
    isPidAlive: pid => alive.has(pid),
    kill: pid => {
      alive.delete(pid)
    },
    connectSocket: async () => false,
    processMatches: () => true,
    runGatewayStop: async () => undefined,
    sleep: async () => undefined,
    now: () => 0
  })

  assert.equal(result.replaced, true)
  assert.equal(alive.has(4242), false)
})

test('a reused PID is never signaled and the stale marker is cleared', async () => {
  const files = new Map<string, string>([
    [path.join(HOME, 'gateway.lock'), JSON.stringify(PACKAGED)],
    [path.join(HOME, 'okvevo-desktop-gateway.json'), JSON.stringify({
      pid: 4242,
      pidStartTime: 111,
      wrapperPid: 4240,
      wrapperStartTime: 222,
      writtenAt: 't'
    })]
  ])

  const signals: Array<[number, string]> = []

  const result = await stopOkvevoDesktopGateway(HOME, {
    existsSync: p => files.has(p),
    readFileSync: p => files.get(p) || '',
    rmSync: p => {
      files.delete(p)
    },
    isPidAlive: () => true,
    kill: (pid, signal) => signals.push([pid, signal]),
    processMatches: () => false,
    runGatewayStop: async () => {
      throw new Error('must not stop a reused PID')
    }
  })

  assert.equal(result.stopped, false)
  assert.equal(result.reason, 'stale_pid')
  assert.deepEqual(signals, [])
  assert.equal(files.has(path.join(HOME, 'okvevo-desktop-gateway.json')), false)
})

test('the same PID and start time still stops', async () => {
  const files = new Map<string, string>([[path.join(HOME, 'gateway.lock'), JSON.stringify(PACKAGED)]])
  const signals: Array<[number, string]> = []
  const alive = new Set([4242])
  let asked = ''

  const result = await stopOkvevoDesktopGateway(HOME, {
    existsSync: p => files.has(p),
    readFileSync: p => files.get(p) || '',
    rmSync: p => {
      files.delete(p)
    },
    isPidAlive: pid => alive.has(pid),
    kill: (pid, signal) => {
      signals.push([pid, signal])
      alive.delete(pid)
    },
    pythonCommand: '/payload/python',
    execFileSync: (_file, args) => {
      asked = args[1]
      assert.equal(args[2], '4242')
      assert.equal(args[3], '111')

      return 'yes\n'
    },
    sleep: async () => undefined,
    now: (() => {
      let t = 0

      return () => {
        t += 2_000

        return t
      }
    })()
  })

  assert.match(asked, /get_process_start_time/)
  assert.match(asked, /start_time_fingerprints_match/)
  assert.equal(result.stopped, true)
  assert.ok(signals.some(([pid, sig]) => pid === 4242 && sig === 'SIGTERM'))
})

test('okvevoGatewayPythonDeps uses a dev interpreter only when that file exists', () => {
  const missing = okvevoGatewayPythonDeps({
    appPath: '/tmp/okvevo-no-app',
    resourcesPath: '/tmp/okvevo-no-resources',
    env: {}
  })

  assert.equal(missing.pythonCommand, undefined)

  const python = process.env.HERMES_PYTHON

  if (!python) {
    return
  }

  const found = okvevoGatewayPythonDeps({
    appPath: '/tmp/okvevo-no-app',
    resourcesPath: '/tmp/okvevo-no-resources',
    env: { HERMES_PYTHON: python }
  })

  assert.equal(found.pythonCommand, python)
})

test('clearDesktopGatewayMarker removes the marker file', () => {
  const files = new Map<string, string>([[path.join(HOME, 'okvevo-desktop-gateway.json'), '{}']])
  clearDesktopGatewayMarker(HOME, {
    existsSync: p => files.has(p),
    rmSync: p => {
      files.delete(p)
    }
  })
  assert.equal(files.size, 0)
})

test('hasOkvevoOwnedDesktopGateway is true for a marker even with no supervised backend', () => {
  const files = new Map<string, string>([
    [
      path.join(HOME, 'okvevo-desktop-gateway.json'),
      JSON.stringify({ pid: 4242, pidStartTime: 111, writtenAt: 't' })
    ]
  ])

  assert.equal(
    hasOkvevoOwnedDesktopGateway(HOME, {
      existsSync: p => files.has(p),
      readFileSync: p => files.get(p) || ''
    }),
    true
  )
})

test('quit path: gateway live, no supervised backend → stop clears marker', async () => {
  // Mirrors before-quit when processAttached is false but the detached gateway is up.
  const files = new Map<string, string>([[path.join(HOME, 'gateway.lock'), JSON.stringify(PACKAGED)]])
  const alive = new Set([4242])

  writeDesktopGatewayMarker(HOME, 4242, {
    writeFileSync: (p, data) => {
      files.set(p, data)
    },
    parentPid: () => null,
    readProcessStart: () => 111
  })

  assert.equal(
    hasOkvevoOwnedDesktopGateway(HOME, {
      existsSync: p => files.has(p),
      readFileSync: p => files.get(p) || '',
      isPidAlive: pid => alive.has(pid)
    }),
    true
  )

  const result = await stopOkvevoDesktopGateway(HOME, {
    existsSync: p => files.has(p),
    readFileSync: p => files.get(p) || '',
    writeFileSync: (p, data) => {
      files.set(p, data)
    },
    rmSync: p => {
      files.delete(p)
    },
    isPidAlive: pid => alive.has(pid),
    kill: pid => {
      alive.delete(pid)
    },
    processMatches: () => true,
    runGatewayStop: async () => undefined,
    sleep: async () => undefined,
    now: () => 0
  })

  assert.equal(result.stopped, true)
  assert.equal(result.reason, 'graceful')
  assert.equal(alive.has(4242), false)
  assert.equal(files.has(path.join(HOME, 'okvevo-desktop-gateway.json')), false)
})

test('stop budget timeout escalates to SIGKILL; marker stays if still alive', async () => {
  const files = new Map<string, string>([[path.join(HOME, 'gateway.lock'), JSON.stringify(PACKAGED)]])
  const alive = new Set([4242])
  const signals: Array<[number, string]> = []
  let t = 0

  writeDesktopGatewayMarker(HOME, 4242, {
    writeFileSync: (p, data) => {
      files.set(p, data)
    },
    parentPid: () => null,
    readProcessStart: () => 111
  })

  const result = await stopOkvevoDesktopGateway(
    HOME,
    {
      existsSync: p => files.has(p),
      readFileSync: p => files.get(p) || '',
      writeFileSync: (p, data) => {
        files.set(p, data)
      },
      rmSync: p => {
        files.delete(p)
      },
      isPidAlive: pid => alive.has(pid),
      kill: (pid, signal) => {
        signals.push([pid, signal])
        // Refuse to die — simulates a wedged gateway past the hard budget.
      },
      processMatches: () => true,
      runGatewayStop: async () => undefined,
      sleep: async () => undefined,
      now: () => {
        t += 3_000

        return t
      }
    },
    { budgetMs: OKVEVO_GATEWAY_STOP_BUDGET_MS }
  )

  assert.equal(result.stopped, false)
  assert.equal(result.reason, 'still_alive')
  assert.ok(signals.some(([, sig]) => sig === 'SIGTERM'))
  assert.ok(signals.some(([, sig]) => sig === 'SIGKILL'))
  assert.equal(files.has(path.join(HOME, 'okvevo-desktop-gateway.json')), true)
})

function esrch(): NodeJS.ErrnoException {
  const error = new Error('ESRCH') as NodeJS.ErrnoException

  error.code = 'ESRCH'

  return error
}

test('process group is signalled and a replacement group is stopped before the marker is deleted', async () => {
  const markerPath = path.join(HOME, 'okvevo-desktop-gateway.json')
  const files = new Map<string, string>([[path.join(HOME, 'gateway.lock'), JSON.stringify(PACKAGED)]])
  const gone = new Set<number>()
  let current = 9000
  const signals: Array<[number, NodeJS.Signals | 0]> = []

  writeDesktopGatewayMarker(HOME, 4242, {
    writeFileSync: (p, data) => {
      files.set(p, data)
    },
    parentPid: () => 4240,
    processCmdline: pid => (pid === 4240 ? '/usr/bin/osascript -l JavaScript' : 'python'),
    processGroupId: () => current,
    readProcessStart: pid => (pid === 4242 ? 111 : 222)
  })

  assert.equal(JSON.parse(files.get(markerPath) || '{}').pgid, 9000)
  assert.equal(JSON.parse(files.get(markerPath) || '{}').wrapperPgid, 9000)

  const result = await stopOkvevoDesktopGateway(HOME, {
    existsSync: p => files.has(p),
    readFileSync: p => files.get(p) || '',
    rmSync: p => {
      files.delete(p)
    },
    isPidAlive: () => true,
    processGroupId: () => current,
    ownPgid: () => null,
    signalGroup: (pgid, signal) => {
      signals.push([pgid, signal])

      if (signal === 'SIGTERM') {
        gone.add(pgid)

        if (pgid === 9000) {
          current = 9001
        }
      }

      if (signal === 0 && gone.has(pgid)) {
        throw esrch()
      }
    },
    processMatches: () => true,
    sleep: async () => undefined,
    now: () => 0
  })

  assert.equal(result.stopped, true)
  assert.equal(result.reason, 'graceful')
  assert.match(result.detail, /pgid=9000 signal=SIGTERM death=confirmed/)
  assert.match(result.detail, /pgid=9001 signal=SIGTERM death=confirmed/)
  assert.equal(files.has(markerPath), false)
  assert.ok(signals.some(([pgid, signal]) => pgid === 9000 && signal === 'SIGTERM'))
  assert.ok(signals.some(([pgid, signal]) => pgid === 9001 && signal === 'SIGTERM'))
})

test('marker stays when the process group is still alive after SIGKILL', async () => {
  const markerPath = path.join(HOME, 'okvevo-desktop-gateway.json')
  const files = new Map<string, string>([[path.join(HOME, 'gateway.lock'), JSON.stringify(PACKAGED)]])
  const signals: Array<[number, NodeJS.Signals | 0]> = []
  let t = 0

  writeDesktopGatewayMarker(HOME, 4242, {
    writeFileSync: (p, data) => {
      files.set(p, data)
    },
    parentPid: () => null,
    processGroupId: () => 9000,
    readProcessStart: () => 111
  })

  const result = await stopOkvevoDesktopGateway(
    HOME,
    {
      existsSync: p => files.has(p),
      readFileSync: p => files.get(p) || '',
      isPidAlive: () => true,
      processGroupId: () => 9000,
      ownPgid: () => null,
      signalGroup: (pgid, signal) => {
        signals.push([pgid, signal])
      },
      processMatches: () => true,
      sleep: async () => undefined,
      now: () => {
        t += 1_000

        return t
      }
    },
    { budgetMs: OKVEVO_GATEWAY_STOP_BUDGET_MS }
  )

  assert.equal(result.stopped, false)
  assert.equal(result.reason, 'still_alive')
  assert.match(result.detail, /pgid=9000 signal=SIGKILL death=unconfirmed/)
  assert.equal(files.has(markerPath), true)
  assert.ok(signals.some(([, signal]) => signal === 'SIGTERM'))
  assert.ok(signals.some(([, signal]) => signal === 'SIGKILL'))
})
