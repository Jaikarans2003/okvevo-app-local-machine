import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P7.7 Context menus and toasts (Addendum 3 theme layer)', () => {
  it('okvevo.css themes menu surfaces and toast note-strip rules', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='context-menu-content']")
    expect(css).toContain("[data-slot='dropdown-menu-content']")
    expect(css).toContain("[data-slot='notification-stack']")
    expect(css).toContain("[data-slot='toast']")
    expect(css).toContain("[data-toast-kind='error']")
    expect(css).toContain('border-left: 3px solid')
    expect(css).toContain('var(--okvevo-state-danger)')
  })

  it('notifications and context-menu override expose OkVevo toast/menu hooks', () => {
    const toasts = readFileSync(join(srcRoot, 'components/notifications.tsx'), 'utf8')
    expect(toasts).toContain('data-slot="notification-stack"')
    expect(toasts).toContain('data-slot="toast"')
    expect(toasts).toContain('data-toast-kind={notification.kind}')
    expect(toasts).toContain('--okvevo-surface-overlay')
    expect(toasts).toContain('--okvevo-radius-md')
    expect(toasts).not.toContain('shadow-nous')
    expect(toasts).not.toContain('stroke-nous')

    const contextMenu = readFileSync(join(here, 'overrides/components/ui/context-menu.tsx'), 'utf8')
    expect(contextMenu).toContain('data-slot="context-menu-content"')
    expect(contextMenu).toContain('--okvevo-radius-lg')
    expect(contextMenu).toContain('--okvevo-surface-overlay')

    const menu = readFileSync(join(here, 'overrides/components/ui/menu.ts'), 'utf8')
    expect(menu).toContain('--okvevo-radius-lg')
    expect(menu).toContain('--okvevo-surface-overlay')
  })
})
