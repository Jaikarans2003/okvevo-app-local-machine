import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P8.4 Prompt overlays + approval-mode menu (Addendum 3)', () => {
  it('okvevo.css themes prompt-overlay dialogs and approval-mode menu', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='dialog-content'][data-prompt-overlay]")
    expect(css).toContain("input[type='password']")
    expect(css).toContain('var(--okvevo-type-mono)')
    expect(css).toContain('.okvevo-approval-mode-menu')
    expect(css).toContain("[data-slot='approval-mode-menu']")
    expect(css).toContain('var(--okvevo-shadow-dialog)')
  })

  it('prompt-overlays mark each dialog; password fields stay masked; no secret logging', () => {
    const overlays = readFileSync(join(srcRoot, 'components/prompt-overlays.tsx'), 'utf8')
    expect(overlays).toContain('data-prompt-overlay="sudo"')
    expect(overlays).toContain('data-prompt-overlay="secret"')
    expect(overlays).toContain('data-prompt-overlay="vault-unlock"')
    expect(overlays).toContain('data-prompt-overlay="vault-save"')
    expect(overlays).toContain('data-prompt-overlay="vault-code"')
    expect(overlays).toContain('type="password"')
    expect(overlays).not.toContain('console.log')
    expect(overlays).not.toContain('console.debug')
    expect(overlays).not.toContain('console.info')
    expect(overlays).not.toContain('console.warn')
    // Values go only to respondToServerRequest — never notify/log bodies.
    expect(overlays).toContain('respondToServerRequest')
    expect(overlays).not.toContain('notifyError(password')
    expect(overlays).not.toContain('notifyError(secret')
    expect(overlays).not.toContain('notifyError(value')
    // P8 end: paint-only sanitizer on sudo/secret chrome (respond stays raw).
    expect(overlays).toContain("from '@/okvevo/display-text'")
    expect(overlays).toContain('displayText(request.description')
    expect(overlays).toContain('displayText(request.command)')
    expect(overlays).toContain('displayText(request.prompt')
  })

  it('approval-mode menu keeps mode handlers and OkVevo menu class', () => {
    const menu = readFileSync(join(srcRoot, 'app/shell/approval-mode-menu.tsx'), 'utf8')
    expect(menu).toContain('okvevo-approval-mode-menu')
    expect(menu).toContain('data-slot="approval-mode-menu"')
    expect(menu).toContain('setApprovalModeForProfile')
    expect(menu).toContain("'manual'")
    expect(menu).toContain("'smart'")
    expect(menu).toContain("'off'")
    expect(menu).toContain('id: \'approval-mode\'')
  })
})
