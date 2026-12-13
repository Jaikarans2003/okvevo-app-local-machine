import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import * as Upstream from '../../../lib/icons'

import * as Override from './icons'

const here = dirname(fileURLToPath(import.meta.url))

describe('okvevo overrides/lib/icons', () => {
  it('exports every upstream alias name and the same iconSize scale', () => {
    const upstreamNames = Object.keys(Upstream).sort()
    const overrideNames = Object.keys(Override).sort()
    expect(overrideNames).toEqual(upstreamNames)
    expect(Override.iconSize).toEqual(Upstream.iconSize)
  })

  it('does not import Tabler or Lucide for glyphs', () => {
    const src = readFileSync(join(here, 'icons.ts'), 'utf8')
    expect(src).toContain('@phosphor-icons/react')
    expect(src).not.toMatch(/@tabler\/icons-react/)
    expect(src).not.toMatch(/lucide-react/)
  })
})
