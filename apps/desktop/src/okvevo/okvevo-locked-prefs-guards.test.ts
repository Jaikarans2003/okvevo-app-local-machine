import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const prefs = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../app/settings/okvevo-locked-prefs.ts'),
  'utf8'
)

describe('okvevo-locked-prefs layout guards (G2/G4)', () => {
  it('wires sessions minimize restore + re-entrancy + HMR dispose', () => {
    expect(prefs).toContain("restoreTreePane('sessions')")
    expect(prefs).toContain('setSidebarOpen(false)')
    expect(prefs).toContain('reentrant')
    expect(prefs).toContain('import.meta.hot.dispose')
  })

  it('collapses Scheduled jobs with accordion listener safety (not Files|Terminal tabs)', () => {
    expect(prefs).toContain("'hermes-bots:routines'")
    expect(prefs).toContain('collapseTreePane')
    expect(prefs).toMatch(/SIDE_ACCORDION_PANES\s*=\s*\['hermes-bots:routines'\]/)
    expect(prefs).not.toMatch(/SIDE_ACCORDION_PANES\s*=\s*\[[^\]]*files/)
  })

  it('F1 forces Files/Terminal/routines tab strips always for minimise chevrons', () => {
    expect(prefs).toContain('ensureSideToolTabStrips')
    expect(prefs).toContain("setTreeGroupTabStrip(group.id, 'always')")
    expect(prefs).toContain('setTreeGroupMinimized')
    expect(prefs).toContain("'files'")
    expect(prefs).toContain("'terminal'")
    expect(prefs).toContain("'hermes-bots:routines'")
  })

  it('F2 re-pins statusbarHidden after ui-preferences sync prune', () => {
    expect(prefs).toContain('$statusbarHiddenIds.listen')
    expect(prefs).toContain('OKVEVO_STATUSBAR_HIDDEN')
    expect(prefs).toContain('statusbarHiddenMatchesProduct')
    expect(prefs).toContain('disposeStatusbarPin')
    expect(prefs).toContain('queueMicrotask')
  })
})
