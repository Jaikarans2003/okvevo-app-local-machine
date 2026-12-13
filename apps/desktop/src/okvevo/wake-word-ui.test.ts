import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('OkVevo hides wake-word UI', () => {
  it('voice-fan has no wake disc', () => {
    const src = readFileSync(join(srcRoot, 'app/chat/composer/voice-fan.tsx'), 'utf8')
    expect(src).not.toMatch(/id:\s*'wake'/)
    expect(src).not.toContain('toggleWakeWord')
    expect(src).toContain("id: 'speak'")
  })

  it('voice-menu has no wake checkbox', () => {
    const src = readFileSync(join(srcRoot, 'app/chat/composer/voice-menu.tsx'), 'utf8')
    expect(src).not.toContain('toggleWakeWord')
    expect(src).not.toContain('wakeWord')
    expect(src).toContain('speakReplies')
  })

  it('controls drops WakeWordButton', () => {
    const src = readFileSync(join(srcRoot, 'app/chat/composer/controls.tsx'), 'utf8')
    expect(src).not.toContain('WakeWordButton')
    expect(src).not.toContain('toggleWakeWord')
  })

  it('wiring skips wake-word auto-arm', () => {
    const src = readFileSync(join(srcRoot, 'app/contrib/wiring.tsx'), 'utf8')
    expect(src).not.toContain('void armWakeWord')
    expect(src).toContain('stopClientCapture')
  })
})
