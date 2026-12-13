/**
 * P4.6 — touched presentation surfaces must not emit banned icon classes,
 * and reduced-motion wiring must stay in place.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { Codicon } from './overrides/components/ui/codicon'
import { Loader } from './overrides/components/ui/loader'
import { Check, Settings } from './overrides/lib/icons'
import { Puzzle } from './shims/lucide-react'

const here = dirname(fileURLToPath(import.meta.url))

const BANNED =
  '.tabler-icon, .codicon, [class*="codicon-"], .lucide, [class*="lucide-"]'

afterEach(cleanup)

describe('P4.6 icon + motion verify', () => {
  it('renders Codicon, icons, Loader, and lucide shim without banned classes', () => {
    const { container } = render(
      <div data-okvevo-p4-touch>
        <Codicon name="check" />
        <Codicon name="settings-gear" spinning />
        <Codicon name="home" />
        <Check />
        <Settings />
        <Loader label="Working" type="original-thinking" />
        <Puzzle />
      </div>
    )

    expect(container.querySelectorAll(BANNED)).toHaveLength(0)
    expect(container.querySelector('[data-okvevo-codicon="check"]')).not.toBeNull()
    expect(container.querySelector('.okvevo-codicon')).not.toBeNull()
    expect(container.querySelector('.okvevo-loader')).not.toBeNull()
  })

  it('keeps reduced-motion CSS + MotionConfig user wiring', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    const main = readFileSync(join(here, '../main.tsx'), 'utf8')
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(css).toContain('transition-property: opacity')
    expect(css).toMatch(
      /prefers-reduced-motion:\s*reduce[\s\S]*--okvevo-dur-fast:\s*120ms/
    )
    expect(main).toContain('<MotionConfig reducedMotion="user">')
  })
})
