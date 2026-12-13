import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import * as Upstream from '../../../../components/ui/loader'

import { Loader, LOADER_TYPES } from './loader'

const here = dirname(fileURLToPath(import.meta.url))
const src = readFileSync(join(here, 'loader.tsx'), 'utf8')
const css = readFileSync(join(here, '../../../okvevo.css'), 'utf8')

describe('okvevo overrides/components/ui/loader', () => {
  it('keeps every upstream LoaderType and drops rose/thinking curve engines', () => {
    expect([...LOADER_TYPES].sort()).toEqual([...Upstream.LOADER_TYPES].sort())
    expect(Loader).toBeTypeOf('function')
    expect(src).toContain('okvevo-loader')
    expect(src).not.toContain('LOADER_CURVES')
    expect(src).not.toContain('thinkingCurve')
    expect(css).toContain('okvevo-loader-spin')
  })
})
