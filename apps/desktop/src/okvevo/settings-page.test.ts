import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P7.2 Settings (Addendum 3 theme layer)', () => {
  it('okvevo.css themes settings-page / billing and list rows', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='settings-page']")
    expect(css).toContain("[data-slot='settings-billing']")
    expect(css).toContain("[data-slot='settings-list-row']")
    expect(css).toContain('min-height: 36px')
  })

  it('settings shell, billing, and overlay rail match DESIGN §11.3', () => {
    const index = readFileSync(join(srcRoot, 'app/settings/index.tsx'), 'utf8')
    expect(index).toContain('data-slot="settings-page"')
    expect(index).toContain('data-settings-tab={activeView}')
    expect(index).toContain('BillingSettings')

    const billing = readFileSync(join(srcRoot, 'app/settings/billing/index.tsx'), 'utf8')
    expect(billing).toContain('data-slot="settings-billing"')
    expect(billing).toContain('OkvevoAccountChrome')

    const rail = readFileSync(join(here, 'overrides/app/overlays/overlay-split-layout.tsx'), 'utf8')
    expect(rail).toContain('grid-cols-[220px_minmax(0,1fr)]')
    expect(rail).not.toContain('grid-cols-[13rem_minmax(0,1fr)]')

    const listRow = readFileSync(join(here, 'overrides/app/settings/primitives.tsx'), 'utf8')
    expect(listRow).toContain('data-slot="settings-list-row"')
  })

  it('public settings policy still defaults to billing and keeps it visible', () => {
    const policy = readFileSync(join(srcRoot, 'app/settings/settings-ui-policy.ts'), 'utf8')
    expect(policy).toContain("PUBLIC_FALLBACK_SETTINGS_VIEW = 'billing'")
    expect(policy).toMatch(/PUBLIC_SETTINGS_ALLOWLIST[\s\S]*'billing'/)
  })
})
