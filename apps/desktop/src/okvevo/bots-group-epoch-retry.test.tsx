/**
 * Production Create Group retries same-route `$gatewayActivationEpoch` bumps.
 * Unit gates keep `import.meta.env.MODE === 'test'` at one attempt so their
 * fence-toast cases stay valid; this file asserts the packed-chat path.
 */
import type * as HermesSdk from '@hermes/plugin-sdk'
import { host } from '@hermes/plugin-sdk'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { WritableAtom } from 'nanostores'
import { useSyncExternalStore } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { CANONICAL_GROUP_LOCALES } from '@/plugins/hermes-bots/canonical-group-locales'
import { CreateGroupChatDialog } from '@/plugins/hermes-bots/create-dialog'
import { $botMeta } from '@/plugins/hermes-bots/data'
import { $groupChats, $groupChatWorkspace, updateGroupChat } from '@/plugins/hermes-bots/group-chat'
import type * as GroupChatModule from '@/plugins/hermes-bots/group-chat'
import type * as GroupChatParts from '@/plugins/hermes-bots/group-chat-parts'
import { translateBots } from '@/plugins/hermes-bots/i18n-test-helper'
import type { RosterRow } from '@/plugins/hermes-bots/types'

const { request, notify, openWorkspace, activation } = vi.hoisted(() => ({
  activation: { epoch: 1, listeners: new Set<() => void>() },
  notify: vi.fn(),
  openWorkspace: vi.fn(),
  request: vi.fn()
}))

vi.stubEnv('MODE', 'production')

vi.mock('@hermes/plugin-sdk', async importOriginal => {
  const sdk = await importOriginal<typeof HermesSdk>()
  const { captureGroupRequests } = await import('@/plugins/hermes-bots/canonical-group-contract-test-utils')
  const { en } = await import('@/i18n/en')

  return {
    ...sdk,
    gatewayActivationEpoch: () => activation.epoch,
    host: {
      ...sdk.host,
      connections: vi.fn(async () => []),
      notify,
      openWorkspace,
      request: (method: string, params?: Record<string, unknown>) => request(null, method, params),
      requestProfile: captureGroupRequests(request).request,
      state: {
        ...sdk.host.state,
        connectionId: sdk.atom<string | null>('local'),
        gateway: sdk.atom('open'),
        profile: sdk.atom('default')
      }
    },
    useGatewayActivationEpoch: () => useSyncExternalStore(
      listener => {
        activation.listeners.add(listener)

        return () => {
          activation.listeners.delete(listener)
        }
      },
      () => activation.epoch
    ),
    useI18n: () => ({ locale: 'en', t: en }),
    usePluginI18n: () => translateBots
  }
})

vi.mock('@/plugins/hermes-bots/group-chat', async importOriginal => {
  const actual = await importOriginal<typeof GroupChatModule>()

  return {
    ...actual,
    updateGroupChat: vi.fn((group, mutate) => actual.updateGroupChat(group, mutate, { sync: false }))
  }
})

vi.mock('@/plugins/hermes-bots/group-chat-parts', async importOriginal => ({
  ...await importOriginal<typeof GroupChatParts>(),
  GroupImageControls: () => null
}))

const state = {
  connectionId: host.state.connectionId as WritableAtom<string | null>,
  gateway: host.state.gateway as WritableAtom<string>,
  profile: host.state.profile as WritableAtom<string>
}

const roster: RosterRow[] = [
  { connectionId: 'local', name: 'alpha' },
  { connectionId: 'local', name: 'beta' }
]

const unavailable = CANONICAL_GROUP_LOCALES.en.driverUnavailable

beforeEach(() => {
  activation.epoch = 1
  activation.listeners.clear()
  state.connectionId.set('local')
  state.profile.set('default')
  state.gateway.set('open')
  request.mockReset()
  notify.mockReset()
  openWorkspace.mockReset()
  vi.mocked(updateGroupChat).mockClear()
  $botMeta.set({})
  $groupChats.set({})
  $groupChatWorkspace.set(null)
})

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.stubEnv('MODE', 'production')
})

function moveActivation() {
  activation.epoch++
  activation.listeners.forEach(listener => listener())
  state.profile.set('default')
}

it('retries Create when only the activation epoch moves on the same route', async () => {
  let capabilityReads = 0
  const onCreated = vi.fn()
  const onClose = vi.fn()

  request.mockImplementation(async (_route, method, params) => {
    if (method === 'groups.capabilities') {
      capabilityReads += 1

      if (capabilityReads === 2) {
        queueMicrotask(() => queueMicrotask(() => queueMicrotask(() => queueMicrotask(() => moveActivation()))))
      }

      return { driver: true, persistent_process: true }
    }

    if (method === 'groups.create') {
      return { room: { members: params.members, name: params.name, room_id: params.room_id } }
    }

    throw new Error(`Unexpected RPC: ${method}`)
  })

  render(<CreateGroupChatDialog onClose={onClose} onCreated={onCreated} open roster={roster} />)
  await waitFor(() => expect(capabilityReads).toBe(1))

  for (const checkbox of screen.getAllByRole('checkbox').slice(0, 2)) {
    fireEvent.click(checkbox)
  }

  const submit = screen.getByRole('button', { name: 'Create Group (2)' })
  await waitFor(() => expect((submit as HTMLButtonElement).disabled).toBe(false))
  expect(screen.getByRole('dialog').getAttribute('data-group-capability')).toMatch(/canonical|legacy/)

  await act(async () => {
    fireEvent.click(submit)
  })
  await waitFor(() => expect(request.mock.calls.filter(call => call[1] === 'groups.create')).toHaveLength(1))
  expect(notify).not.toHaveBeenCalledWith({ kind: 'error', message: unavailable })
  expect(onClose).toHaveBeenCalled()
  expect(onCreated).toHaveBeenCalled()
})
