import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { PRIMARY_ICON_BTN } from '../../app/chat/composer/control-classes'

import { composerPanelCard, composerSurfaceRing } from './composer-dock'

const here = dirname(fileURLToPath(import.meta.url))
/** `apps/desktop/src` from `okvevo/overrides/components/chat`. */
const srcRoot = join(here, '../../../../')

describe('okvevo P5.6 composer radius + chrome', () => {
  it('dock skin uses raw OkVevo radius (no rounded-2xl / shadow-nous)', () => {
    expect(composerPanelCard).toContain('--okvevo-radius-lg')
    expect(composerPanelCard).toContain('--okvevo-shadow-overlay')
    expect(composerPanelCard).not.toContain('rounded-2xl')
    expect(composerPanelCard).not.toContain('shadow-nous')
    expect(composerSurfaceRing).toContain('--okvevo-accent')
  })

  it('send control is accent pill via raw radius-pill', () => {
    expect(PRIMARY_ICON_BTN).toContain('--okvevo-accent')
    expect(PRIMARY_ICON_BTN).toContain('--okvevo-radius-pill')
    expect(PRIMARY_ICON_BTN).not.toContain('rounded-full')
  })

  it('okvevo.css pins composer-root border-radius to --okvevo-radius-lg', () => {
    const css = readFileSync(join(srcRoot, 'okvevo/okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='composer-root']")
    expect(css).toMatch(/composer-root[\s\S]*border-radius:\s*var\(--okvevo-shell-radius\)/)
    expect(css).toContain('--composer-fill: color-mix(in srgb, var(--okvevo-surface-raised)')
  })

  it('composer index keeps data-slot=composer-root (Addendum 3: radius from CSS)', () => {
    const index = readFileSync(join(srcRoot, 'app/chat/composer/index.tsx'), 'utf8')
    expect(index).toContain('data-slot="composer-root"')
  })
})

