import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { EmptyState } from './empty-state'
import { ErrorBanner } from './error-state'
import { LogView } from './log-view'

const here = dirname(fileURLToPath(import.meta.url))
const overlays = join(here, '../../app/overlays')

describe('okvevo P5.3 empty/error/overlay primitives', () => {
  it('EmptyState / ErrorBanner / LogView export callable components', () => {
    expect(typeof EmptyState).toBe('function')
    expect(typeof ErrorBanner).toBe('function')
    expect(typeof LogView).toBe('function')
  })

  it('EmptyState, ErrorState, LogView use OkVevo tokens (no shadow-nous)', () => {
    const empty = readFileSync(join(here, 'empty-state.tsx'), 'utf8')
    const error = readFileSync(join(here, 'error-state.tsx'), 'utf8')
    const log = readFileSync(join(here, 'log-view.tsx'), 'utf8')
    expect(empty).toContain('--okvevo-text-primary')
    expect(error).toContain('--okvevo-state-danger')
    expect(log).toContain('--okvevo-font-mono')
    expect(log).toContain('--okvevo-surface-sunken')

    for (const src of [empty, error, log]) {
      expect(src).not.toContain('shadow-nous')
    }
  })

  it('OverlayView uses scrim + local TITLEBAR_HEIGHT (no shell import)', () => {
    const view = readFileSync(join(overlays, 'overlay-view.tsx'), 'utf8')
    expect(view).toContain('--okvevo-scrim')
    expect(view).toContain('const TITLEBAR_HEIGHT = 34')
    expect(view).not.toMatch(/from ['"]@\/app\/shell\/titlebar['"]/)
  })

  it('PanelEmpty and ListRow live on OkVevo token chrome', () => {
    const panel = readFileSync(join(overlays, 'panel.tsx'), 'utf8')
    const primitives = readFileSync(join(here, '../../app/settings/primitives.tsx'), 'utf8')
    expect(panel).toContain('function PanelEmpty')
    expect(panel).toContain('--okvevo-text-tertiary')
    expect(primitives).toContain('function ListRow')
    expect(primitives).toContain('@/okvevo/layout-constants')
  })
})
