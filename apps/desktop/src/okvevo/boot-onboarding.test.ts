import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P7.4 Boot / onboarding / intro splash (Addendum 3 theme layer)', () => {
  it('okvevo.css themes boot-connecting, install, onboarding, intro-copy, and intro splash', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='boot-connecting']")
    expect(css).toContain("[data-slot='install-overlay']")
    expect(css).toContain("[data-slot='onboarding-overlay']")
    expect(css).toContain("[data-slot='intro-copy']")
    expect(css).toContain('.intro-splash-name')
    expect(css).toContain('font-size: 1.0625rem')
    expect(css).toContain('var(--okvevo-radius-lg)')
  })

  it('connecting, install, and onboarding shells expose theme hooks', () => {
    const connecting = readFileSync(join(srcRoot, 'components/gateway-connecting-overlay.tsx'), 'utf8')
    expect(connecting).toContain('data-slot="boot-connecting"')
    expect(connecting).toContain('GatewayConnectingOverlay')

    const install = readFileSync(join(srcRoot, 'components/desktop-install-overlay.tsx'), 'utf8')
    expect(install).toContain('data-slot="install-overlay"')
    expect(install).toContain('DesktopInstallOverlay')

    const onboarding = readFileSync(join(srcRoot, 'components/onboarding/index.tsx'), 'utf8')
    expect(onboarding).toContain('data-slot="onboarding-overlay"')

    const intro = readFileSync(join(srcRoot, 'components/chat/intro.tsx'), 'utf8')
    expect(intro).toContain('intro-splash-line')
    expect(intro).toContain('intro-splash-name')

    const introCopy = readFileSync(join(srcRoot, 'components/onboarding/first-run/intro-copy.tsx'), 'utf8')
    expect(introCopy).toContain('data-slot="intro-copy"')
  })
})
