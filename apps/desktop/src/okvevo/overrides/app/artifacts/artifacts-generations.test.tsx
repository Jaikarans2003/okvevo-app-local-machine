/**
 * D2 Artifacts: the account's generations from OkVevo (every page), "Still generating"
 * then the file, "Available until", nothing for another account, and the Artifacts page
 * shows them through its one-line hook (PATCHES.md).
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { MediaGenerations, type MediaJob } from '@/okvevo/media-generations'

const { pluginRest } = vi.hoisted(() => ({ pluginRest: vi.fn() }))

vi.mock('@/api/plugins', () => ({ pluginRest }))

function job(id: string, over: Partial<MediaJob> = {}): MediaJob {
  return {
    available_until: '2027-01-23T10:00:00Z',
    created_at: '2026-12-24T10:00:00Z',
    credits: 6,
    error: null,
    id,
    model: 'soul-2',
    outputs: [{ bytes: 3, expires_at: '2026-12-24T10:15:00Z', url: `https://storage.example/${id}.png` }],
    state: 'completed',
    updated_at: '2026-12-24T10:00:00Z',
    ...over
  }
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.useRealTimers()
})

it('a clean install lists past generations from every page, newest first, with available until', async () => {
  pluginRest
    .mockResolvedValueOnce({ jobs: [job('old', { created_at: '2026-10-01T10:00:00Z' })], next: 'p2' })
    .mockResolvedValueOnce({ jobs: [job('new')], next: null })
  render(<MediaGenerations />)

  const rows = await screen.findAllByTestId('okvevo-generation')
  expect(rows.map(r => r.dataset.job)).toEqual(['new', 'old'])
  expect(pluginRest).toHaveBeenNthCalledWith(1, 'okvevo', '/media-jobs')
  expect(pluginRest).toHaveBeenNthCalledWith(2, 'okvevo', '/media-jobs?after=p2')
  expect(rows[0]!.textContent).toContain('Available until')
  expect(rows[0]!.querySelector('img')?.getAttribute('src')).toBe('https://storage.example/new.png')
})

it('shows "Still generating" and then the file', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  pluginRest
    .mockResolvedValueOnce({ jobs: [job('v', { outputs: [], state: 'running' })], next: null })
    .mockResolvedValueOnce({ jobs: [job('v', { outputs: [{ bytes: 3, expires_at: '', url: 'https://storage.example/v.mp4' }] })], next: null })
  const { container } = render(<MediaGenerations />)

  expect(await screen.findByText('Still generating')).toBeTruthy()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(30_000)
  })
  await waitFor(() => expect(screen.queryByText('Still generating')).toBeNull())
  expect(container.querySelector('video')?.getAttribute('src')).toBe('https://storage.example/v.mp4')
})

it('another account (or signed out) sees nothing', async () => {
  pluginRest.mockResolvedValueOnce({ jobs: [], next: null })
  const { container } = render(<MediaGenerations />)
  await waitFor(() => expect(pluginRest).toHaveBeenCalled())
  expect(container.querySelector('[data-testid="okvevo-generation"]')).toBeNull()

  cleanup()
  pluginRest.mockRejectedValueOnce(new Error('401: Sign in to OkVevo'))
  const signedOut = render(<MediaGenerations />)
  await waitFor(() => expect(pluginRest).toHaveBeenCalledTimes(2))
  expect(signedOut.container.querySelector('[data-testid="okvevo-generation"]')).toBeNull()
})

it('the Artifacts page shows the generations above its own grid', () => {
  const page = readFileSync(resolve(import.meta.dirname, '../../../../app/artifacts/index.tsx'), 'utf8')

  expect(page).toContain("import { MediaGenerations } from '@/okvevo/media-generations'")
  expect(page).toMatch(/<PageSearchShell\s+\{\.\.\.props\}[^]*?filters=\{<MediaGenerations/)
})
