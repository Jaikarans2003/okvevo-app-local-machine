import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P5.7 message bubbles (Addendum 3 theme layer)', () => {
  it('USER_BUBBLE keeps composer-human-message; radius comes from okvevo.css', () => {
    const src = readFileSync(join(srcRoot, 'components/assistant-ui/thread/user-message.tsx'), 'utf8')
    const match = src.match(/export const USER_BUBBLE_BASE_CLASS =\s*\n?\s*'([^']+)'/)
    expect(match?.[1]).toBeTruthy()
    expect(match![1]).toContain('composer-human-message')
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toMatch(
      /\.composer-human-message\.standalone-glass\s*\{[^}]*--okvevo-shell-radius:\s*var\(--okvevo-radius-lg\)/s
    )
  })
})
