/**
 * A6 picker: "Ask me each time" first + default, one credit number, Decision 18
 * sale copy, search, refresh, and saving the default via the toolset endpoint.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import {
  filterMediaModels,
  type MediaModel,
  OKVEVO_MEDIA_TOOLSETS,
  OkvevoMediaModelPicker,
  saleLabel
} from './media-model-picker'

const { pluginRest, getToolsetModels, selectToolsetModel } = vi.hoisted(() => ({
  getToolsetModels: vi.fn(),
  pluginRest: vi.fn(),
  selectToolsetModel: vi.fn()
}))

vi.mock('@/api/plugins', () => ({ pluginRest }))
vi.mock('@/api/toolsets', () => ({ getToolsetModels, selectToolsetModel }))
vi.mock('@/store/notifications', () => ({ notifyError: vi.fn() }))

const MODELS: MediaModel[] = [
  { credits: 40, description: 'Fast drafts', display_name: 'Flux Klein', id: 'flux-2-klein-9b', sale: null },
  {
    credits: 60,
    description: 'Posters',
    display_name: 'Seedream',
    id: 'seedream-v4',
    sale: { countdown: false, ends_at: null, now_price_credits: 60, was_price_credits: 80 }
  }
]

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

it('the toolset panel hook routes image_gen and video_gen to this picker', () => {
  const panel = readFileSync(resolve(import.meta.dirname, '../app/settings/toolset-config-panel.tsx'), 'utf8')

  expect(panel).toContain("from '@/okvevo/media-model-picker'")
  expect(panel).toMatch(/OKVEVO_MEDIA_TOOLSETS\.has\(toolset\)\) \{\s*return <OkvevoMediaModelPicker/)
  expect([...OKVEVO_MEDIA_TOOLSETS].sort()).toEqual(['image_gen', 'video_gen'])
})

it('sale copy follows Decision 18', () => {
  const now = Date.parse('2026-12-19T00:00:00Z')
  const sale = { now_price_credits: 60, was_price_credits: 80 }

  expect(saleLabel({ ...sale, countdown: false, ends_at: null }, now)).toBe('Limited time, may end without notice')
  expect(saleLabel({ ...sale, countdown: true, ends_at: '2026-12-21T03:30:00Z' }, now)).toBe('Ends in 2d 3h')
  expect(saleLabel({ ...sale, countdown: true, ends_at: '2026-12-19T01:05:00Z' }, now)).toBe('Ends in 1h 5m')
  expect(saleLabel({ ...sale, countdown: false, ends_at: '2026-12-24T00:00:00Z' }, now)).toMatch(/^Ends /)
  expect(saleLabel({ ...sale, countdown: false, ends_at: '2026-12-24T00:00:00Z' }, now)).not.toMatch(/in/)
})

it('search matches name, id and description', () => {
  expect(filterMediaModels(MODELS, 'poster').map(m => m.id)).toEqual(['seedream-v4'])
  expect(filterMediaModels(MODELS, 'KLEIN').map(m => m.id)).toEqual(['flux-2-klein-9b'])
  expect(filterMediaModels(MODELS, ' ')).toHaveLength(2)
})

it('lists Ask first and selected by default, shows credits, saves a pick, refreshes', async () => {
  pluginRest.mockResolvedValue({ models: MODELS })
  getToolsetModels.mockResolvedValue({ current: 'ask' })
  selectToolsetModel.mockResolvedValue({ ok: true })

  const { container } = render(<OkvevoMediaModelPicker toolset="image_gen" />)

  await waitFor(() => expect(screen.getByText('Flux Klein')).toBeTruthy())
  expect(pluginRest).toHaveBeenCalledWith('okvevo', '/media-models?type=image')
  const ids = [...container.querySelectorAll('[data-model-id]')].map(el => el.getAttribute('data-model-id'))

  expect(ids).toEqual(['ask', 'flux-2-klein-9b', 'seedream-v4'])
  expect(container.querySelector('[data-model-id="ask"]')?.getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByText('40 credits')).toBeTruthy()
  expect(screen.getByText('Limited time, may end without notice')).toBeTruthy()
  expect(container.textContent).not.toMatch(/In use|cheap|premium|fast tier/i)

  fireEvent.click(container.querySelector('[data-model-id="seedream-v4"]')!)
  await waitFor(() => expect(selectToolsetModel).toHaveBeenCalledWith('image_gen', 'seedream-v4', undefined, undefined))
  await waitFor(() =>
    expect(container.querySelector('[data-model-id="seedream-v4"]')?.getAttribute('aria-pressed')).toBe('true')
  )

  fireEvent.click(screen.getByLabelText('Refresh models'))
  await waitFor(() => expect(pluginRest).toHaveBeenLastCalledWith('okvevo', '/media-models?type=image&refresh=true'))
})
