import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/build-channel', () => ({
  isByokChromeVisible: vi.fn()
}))

vi.mock('@/i18n', () => ({
  useI18n: () => ({
    t: {
      catalog: {
        developer: {
          heading: 'Developer',
          title: 'Build with OkVevo',
          pitch: 'Ship a skill.',
          pitchFollowUp: 'Docs included.',
          submit: 'Submit Mod',
          docs: 'Developer Docs'
        }
      }
    }
  })
}))

vi.mock('@/lib/external-link', () => ({
  openExternalLink: vi.fn()
}))

import { isByokChromeVisible } from '@/lib/build-channel'

import { CatalogDeveloper } from './catalog-developer'

describe('CatalogDeveloper public gate (A1)', () => {
  beforeEach(() => {
    vi.mocked(isByokChromeVisible).mockReset()
  })

  it('hides developer section on public; keeps management actions outside the gate', () => {
    vi.mocked(isByokChromeVisible).mockReturnValue(false)
    const { container } = render(
      <CatalogDeveloper actions={<button type="button">Refresh skills</button>} kind="skills" />
    )

    expect(container.querySelector('[data-catalog-section="developer"]')).toBeNull()
    expect(screen.queryByText('Submit Mod')).toBeNull()
    expect(screen.queryByText('Developer Docs')).toBeNull()
    expect(screen.getByRole('button', { name: 'Refresh skills' })).toBeTruthy()
  })

  it('shows developer banner on internal builds', () => {
    vi.mocked(isByokChromeVisible).mockReturnValue(true)
    render(<CatalogDeveloper kind="plugins" />)

    expect(screen.getByText('Submit Mod')).toBeTruthy()
    expect(screen.getByText('Developer Docs')).toBeTruthy()
  })
})
