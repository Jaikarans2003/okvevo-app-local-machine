import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P8.3 Approval card (Addendum 3 theme layer)', () => {
  it('okvevo.css themes approval stack, headline, mono command, risk, actions', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='tool-approval-stack']")
    expect(css).toContain("[data-slot='tool-approval-card']")
    expect(css).toContain("[data-slot='tool-approval-headline']")
    expect(css).toContain("[data-slot='tool-approval-command']")
    expect(css).toContain("[data-slot='tool-approval-actions']")
    expect(css).toContain("[data-slot='tool-approval-card'][data-approval-risk]")
    expect(css).toContain('var(--okvevo-type-mono)')
    expect(css).toContain('max-width: 560px')
    expect(css).toContain('min-height: 32px')
    expect(css).toContain('var(--okvevo-state-warning)')
  })

  it('approval.tsx keeps handlers and choice IDs; Phosphor Terminal; no Nous chrome', () => {
    const approval = readFileSync(
      join(srcRoot, 'components/assistant-ui/tool/approval.tsx'),
      'utf8'
    )
    expect(approval).toContain('data-slot="tool-approval-card"')
    expect(approval).toContain('data-slot="tool-approval-headline"')
    expect(approval).toContain('data-slot="tool-approval-command"')
    expect(approval).toContain('data-slot="tool-approval-actions"')
    expect(approval).toContain('data-approval-run')
    expect(approval).toContain('data-approval-deny')
    expect(approval).toContain("respond('once')")
    expect(approval).toContain("respond('session')")
    expect(approval).toContain("respond('always')")
    expect(approval).toContain("respond('deny')")
    expect(approval).toContain('answerApproval')
    expect(approval).toContain('Terminal')
    expect(approval).not.toContain('Codicon')
    expect(approval).not.toContain('shadow-nous')
    expect(approval).not.toContain('stroke-nous')
    expect(approval).toContain('data-approval-risk=')
    expect(approval).toContain('copy.run')
    expect(approval).toContain('copy.reject')
    expect(approval).toContain('copy.allowSession')
    expect(approval).toContain('copy.alwaysAllow')
  })
})
