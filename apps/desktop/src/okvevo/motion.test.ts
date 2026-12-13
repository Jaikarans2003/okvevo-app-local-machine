import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { okvevoDur, okvevoEase } from './motion'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
const main = readFileSync(join(here, '../main.tsx'), 'utf8')

describe('okvevo motion tokens', () => {
  it('matches DESIGN §6 easings and durations in CSS and TS', () => {
    expect(css).toContain('--okvevo-ease-out: cubic-bezier(0.16, 1, 0.3, 1)')
    expect(css).toContain('--okvevo-ease-move: cubic-bezier(0.3, 0.7, 0.2, 1)')
    expect(css).toContain('--okvevo-dur-fast: 120ms')
    expect(css).toContain('--okvevo-dur-base: 180ms')
    expect(okvevoEase.out).toEqual([0.16, 1, 0.3, 1])
    expect(okvevoDur.fast).toBe(0.12)
    expect(okvevoDur.base).toBe(0.18)
  })

  it('keeps opacity fades under reduced-motion (not zeroed)', () => {
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(css).toContain('transition-property: opacity')
    expect(css).toMatch(
      /prefers-reduced-motion:\s*reduce[\s\S]*--okvevo-dur-fast:\s*120ms/
    )
    expect(css).not.toMatch(
      /prefers-reduced-motion:\s*reduce[\s\S]*--okvevo-dur-fast:\s*0ms/
    )
  })

  it('wraps the main tree in MotionConfig reducedMotion="user"', () => {
    expect(main).toContain("from 'motion/react'")
    expect(main).toContain('<MotionConfig reducedMotion="user">')
  })
})
