import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P7.3 Sign-in (Addendum 3 theme layer)', () => {
  it('okvevo.css themes sign-in dialog, titlebar control, and notice', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='dialog-content'][data-sign-in-dialog]")
    expect(css).toContain("[data-tour='sign-in']")
    expect(css).toContain("[data-slot='sign-in-notice']")
    expect(css).toContain('font-size: 1.0625rem')
  })

  it('free-tier dialog, notice strip, and titlebar expose sign-in hooks', () => {
    const dialog = readFileSync(join(srcRoot, 'components/free-tier/sign-in-dialog.tsx'), 'utf8')
    expect(dialog).toContain('data-sign-in-dialog=""')
    expect(dialog).toContain('FreeTierSignInDialog')

    const notice = readFileSync(join(srcRoot, 'components/free-tier/notice-strip.tsx'), 'utf8')
    expect(notice).toContain('data-slot="sign-in-notice"')
    expect(notice).toContain('openFreeTierSignIn')

    const titlebar = readFileSync(join(srcRoot, 'app/shell/titlebar-controls.tsx'), 'utf8')
    expect(titlebar).toContain("tour: 'sign-in'")
    expect(titlebar).toContain('startOkvevoSignIn')
    expect(titlebar).toContain('signOutOkvevo')
  })
})
