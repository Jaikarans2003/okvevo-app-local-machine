import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { materialForName, obaStillSvg } from './oba-face'

const root = dirname(fileURLToPath(import.meta.url))

describe('F5 BotFace materials', () => {
  it('maps fluffy/glass to material objects (not strings)', () => {
    expect(materialForName('flat')).toBe('flat')
    expect(typeof materialForName('fluffy')).toBe('object')
    expect(typeof materialForName('glass')).toBe('object')
  })

  it('still SVG path does not pass material into RenderOptions', () => {
    const src = readFileSync(join(root, 'oba-face.ts'), 'utf8')
    expect(src).toMatch(/void _material/)
    expect(src).not.toMatch(/renderAvatarSvg\([^)]*material:/s)
    // Flat still SVG still works for roster.
    expect(obaStillSvg('mug', '#ff6d1f', 28, 'flat')).toBeTruthy()
  })

  it('BotFace mounts material still frames instead of SVG for fluffy/glass', () => {
    const src = readFileSync(join(root, 'bot-face.tsx'), 'utf8')
    expect(src).toContain('needsMaterialPaint')
    expect(src).toContain("resolvedMaterial !== 'flat'")
    expect(src).toContain('materialStill')
    expect(src).toContain('size >= 28')
    expect(src).toContain('material: materialForName(resolvedMaterial)')
    expect(src).toContain('still: materialStill')
  })

  it('locks brand orange for the product default bot', () => {
    const src = readFileSync(join(root, 'bot-face.tsx'), 'utf8')
    expect(src).toContain('isDefaultProductBot')
    expect(src).toContain('isDefaultProductBot(name) ? parts.color')
  })
})
