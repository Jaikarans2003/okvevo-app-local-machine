import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { Wordmark } from './wordmark'

const here = dirname(fileURLToPath(import.meta.url))

describe('okvevo Wordmark (P5.8)', () => {
  it('exports Wordmark and uses OkVevo type-display tokens', () => {
    expect(typeof Wordmark).toBe('function')
    const src = readFileSync(join(here, 'wordmark.tsx'), 'utf8')
    expect(src).toContain('--okvevo-text-primary')
    expect(src).toContain('tracking-[-0.02em]')
    expect(src).not.toContain('mix-blend-plus-lighter')
    expect(src).not.toContain('text-midground')
    expect(src).not.toContain("aria-hidden='true'")
    expect(src).not.toMatch(/<p[\s\S]*aria-hidden/)
  })
})
