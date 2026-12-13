import { describe, expect, it } from 'vitest'

import { filterOkvevoMessagingPlatforms, OKVEVO_MESSAGING_ALLOWLIST } from './messaging'

/** Captured shape from a real /api/messaging/platforms payload (ids + flags only). */
const REAL_SHAPE_SAMPLE = [
  { id: 'telegram', name: 'Telegram', enabled: false, configured: false },
  { id: 'whatsapp', name: 'WhatsApp', enabled: false, configured: false },
  { id: 'whatsapp_cloud', name: 'WhatsApp Cloud', enabled: false, configured: false },
  { id: 'email', name: 'Email', enabled: false, configured: false },
  { id: 'slack', name: 'Slack', enabled: false, configured: false },
  { id: 'discord', name: 'Discord', enabled: false, configured: false },
  { id: 'teams', name: 'Teams', enabled: false, configured: false },
  { id: 'api_server', name: 'API Server', enabled: false, configured: false },
  { id: 'matrix', name: 'Matrix', enabled: false, configured: false },
  { id: 'signal', name: 'Signal', enabled: true, configured: true }
] as const

describe('messaging allowlist (G6 / F4)', () => {
  it('exports the exact customer channel ids', () => {
    expect([...OKVEVO_MESSAGING_ALLOWLIST]).toEqual([
      'telegram',
      'whatsapp',
      'whatsapp_cloud',
      'email',
      'slack',
      'discord',
      'teams',
      'api_server'
    ])
  })

  it('keeps every allowlisted channel even when neither enabled nor configured', () => {
    const filtered = filterOkvevoMessagingPlatforms(REAL_SHAPE_SAMPLE as never)
    expect(filtered.map(p => p.id)).toEqual([
      'telegram',
      'whatsapp',
      'whatsapp_cloud',
      'email',
      'slack',
      'discord',
      'teams',
      'api_server',
      'signal'
    ])
  })

  it('drops non-allowlisted platforms that are neither enabled nor configured', () => {
    const filtered = filterOkvevoMessagingPlatforms([
      { id: 'telegram', name: 'Telegram', enabled: false, configured: false },
      { id: 'matrix', name: 'Matrix', enabled: false, configured: false },
      { id: 'signal', name: 'Signal', enabled: false, configured: true }
    ] as never)

    expect(filtered.map(p => p.id)).toEqual(['telegram', 'signal'])
  })
})
