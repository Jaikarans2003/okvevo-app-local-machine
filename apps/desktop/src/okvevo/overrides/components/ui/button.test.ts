import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { buttonVariants } from './button'
import { controlVariants } from './control'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(join(here, '../../../okvevo.css'), 'utf8')

describe('okvevo P5.1 primitives', () => {
  it('keeps every Button variant and size token from DESIGN.md', () => {
    const variants = [
      'default',
      'destructive',
      'outline',
      'secondary',
      'chip',
      'ghost',
      'grip',
      'floating',
      'link',
      'text',
      'textStrong'
    ] as const

    const sizes = [
      'default',
      'xs',
      'sm',
      'lg',
      'touch',
      'inline',
      'micro',
      'icon',
      'icon-xs',
      'icon-sm',
      'icon-lg',
      'grip',
      'icon-titlebar'
    ] as const

    for (const variant of variants) {
      expect(buttonVariants({ variant })).toEqual(expect.any(String))
    }

    for (const size of sizes) {
      expect(buttonVariants({ size })).toEqual(expect.any(String))
    }

    expect(buttonVariants({ variant: 'default' })).toContain('--okvevo-accent')
  })

  it('uses OkVevo control chrome and radius', () => {
    expect(controlVariants()).toContain('okvevo-input-chrome')
    expect(controlVariants()).toContain('--okvevo-radius-md')
    expect(css).toContain('.okvevo-input-chrome')
  })
})
