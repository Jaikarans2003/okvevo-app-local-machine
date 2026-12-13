import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { $corruptSessionStores, setCorruptSessionStores } from '@/store/session'

import { SidebarStorageCorruptNotice } from './section-states'

beforeEach(() => {
  $corruptSessionStores.set([])
})

afterEach(cleanup)

// A structurally corrupt state.db used to render as "No sessions yet" (#72046):
// the list went empty and nothing said the store was damaged.
describe('SidebarStorageCorruptNotice', () => {
  it('renders nothing while every store is healthy', () => {
    setCorruptSessionStores({})
    render(<SidebarStorageCorruptNotice />)

    expect(screen.queryByTestId('storage-corrupt-notice')).toBeNull()
  })

  it('names the damaged profile and gives the non-destructive recovery path', () => {
    setCorruptSessionStores({ default: 'corrupt' })
    render(<SidebarStorageCorruptNotice />)

    const notice = screen.getByTestId('storage-corrupt-notice')

    expect(notice.getAttribute('role')).toBe('alert')
    expect(notice.textContent).toContain('Session database is damaged')
    expect(notice.textContent).toContain('for default')
    expect(notice.textContent).toContain('were not deleted')
    expect(notice.textContent).toContain('Quit OkVevo')
    expect(notice.textContent).toContain('inspect the session file')
    expect(notice.textContent).not.toMatch(/hermes/i)
    expect(notice.textContent).not.toContain('sessions repair')
    expect(screen.queryByRole('button', { name: /recovery guide/i })).toBeNull()
  })

  it('keeps atom identity when a refresh reports the same stores', () => {
    setCorruptSessionStores({ work: 'corrupt', default: 'corrupt' })
    const first = $corruptSessionStores.get()

    setCorruptSessionStores({ default: 'corrupt', work: 'corrupt' })
    expect($corruptSessionStores.get()).toBe(first)
    expect(first).toEqual(['default', 'work'])

    setCorruptSessionStores(undefined)
    expect($corruptSessionStores.get()).toEqual([])
  })
})
