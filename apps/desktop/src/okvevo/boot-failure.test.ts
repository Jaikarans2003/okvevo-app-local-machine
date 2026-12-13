import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P7.5 Boot-failure (Addendum 3 theme layer)', () => {
  it('okvevo.css themes boot-failure overlay cards and titles', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='boot-failure']")
    expect(css).toContain('var(--okvevo-radius-lg)')
    expect(css).toContain('font-size: 1.0625rem')
  })

  it('early notice loads Ubuntu Bold, not Collapse', () => {
    const notice = readFileSync(join(srcRoot, 'lib/boot-failure.ts'), 'utf8')
    expect(notice).toContain("okvevo/fonts/Ubuntu-Bold.woff2")
    expect(notice).toContain("new FontFace('Ubuntu'")
    expect(notice).toContain('OKVEVO_SANS')
    expect(notice).toContain('"Ubuntu"')
    expect(notice).toContain('Noto Sans CJK')
    expect(notice).not.toContain('system-ui')
    expect(notice).not.toContain('sans-serif')
    expect(notice).toContain("dataset.slot = 'boot-failure-notice'")
    expect(notice).not.toContain('Collapse')
    expect(notice).not.toContain('@nous-research/ui/fonts')

    const overlay = readFileSync(join(srcRoot, 'components/boot-failure-overlay.tsx'), 'utf8')
    expect(overlay).toContain('data-slot="boot-failure"')
  })
})
