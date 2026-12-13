import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const fontsDir = join(dirname(fileURLToPath(import.meta.url)), 'fonts')

describe('okvevo bundled fonts', () => {
  it('matches SHA256SUMS for every listed file', () => {
    const lines = readFileSync(join(fontsDir, 'SHA256SUMS'), 'utf8')
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)

    expect(lines.length).toBeGreaterThanOrEqual(8)

    for (const line of lines) {
      const m = /^([0-9a-f]{64})\s+(.+)$/i.exec(line)
      expect(m, line).toBeTruthy()
      const [, want, name] = m!
      const got = createHash('sha256').update(readFileSync(join(fontsDir, name))).digest('hex')
      expect(got, name).toBe(want.toLowerCase())
    }
  })

  it('ships the seven woff2 faces plus UFL.txt', () => {
    const names = new Set(readdirSync(fontsDir))

    for (const need of [
      'Ubuntu-Regular.woff2',
      'Ubuntu-Italic.woff2',
      'Ubuntu-Medium.woff2',
      'Ubuntu-Bold.woff2',
      'Ubuntu-BoldItalic.woff2',
      'UbuntuMono-Regular.woff2',
      'UbuntuMono-Bold.woff2',
      'UFL.txt',
      'SHA256SUMS'
    ]) {
      expect(names.has(need), need).toBe(true)
    }
  })
})
