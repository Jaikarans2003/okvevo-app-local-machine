/**
 * Friendly error copy for public builds (OkVevo).
 *
 * Maps recognized error categories (credits, rate limit, subscription, auth,
 * server, network, content filter) to actionable OkVevo copy on every error
 * surface (chat error bubble, toast, native notification, tool row).
 * Unrecognized errors get the generic fallback so raw stack traces never
 * paint in public chrome. Internal builds (BYOK chrome visible) keep raw
 * text everywhere.
 */

import { isByokChromeVisible } from '@/lib/build-channel'
import { displayText } from '@/okvevo/display-text'

export const PUBLIC_ERROR_COPY = {
  credits:
    "You're out of OkVevo credits — top up at okvevo.com and I'll pick up right where we left off.",
  rateLimit: 'Whoa, slow down — too many requests at once. Give it a few seconds and try again.',
  server: "Something broke on our side. The OkVevo team is on it — try again in a bit.",
  auth: 'Please sign in again',
  subscription:
    "Your OkVevo subscription isn't active — visit okvevo.com to get back on a plan.",
  network: "Can't reach OkVevo right now — check your internet and try again.",
  contentBlocked: 'That one got blocked by content filters — try rephrasing.',
  unreadableFile: "I couldn't read that file — try attaching it again.",
  vendorRejected: 'The image service refused this request. Your credits were returned.',
  vendorUnavailable: 'The image service is temporarily unavailable. Your credits were returned.',
  orgAccess:
    'You no longer have access to that organization. Pick another account in Settings › Billing.',
  fallback: 'Something went wrong on my end — give that another try.'
} as const

const ORG_ACCESS_COPY_RE =
  /^You no longer have access to .+\. Pick another account in Settings › Billing\.$/

export type PublicErrorCategory = keyof typeof PUBLIC_ERROR_COPY

const KNOWN_FRIENDLY: ReadonlySet<string> = new Set(Object.values(PUBLIC_ERROR_COPY))

/**
 * Friendly copy the Python side emits unmapped (sign-in prompts, availability
 * messages). Default-deny must recognize its own voice or it would genericize
 * the most actionable errors we have.
 * ponytail: allowlist of exact patterns; new friendly copy belongs here.
 */
const FRIENDLY_PATTERNS: RegExp[] = [
  /^sign in to okvevo\b/i,
  /contact okvevo support\.?$/i,
  // plugins/okvevo/errors.py busy_until_copy (portal 429 reset_at).
  /^Busy, retrying at \d{2}:\d{2}$/,
  ORG_ACCESS_COPY_RE
]

const CLI_HINTS = ['hermes fallback add', 'hermes setup', 'hermes model', 'hermes auth']

const HTTP_STATUS_RE = /\bHTTP\s{0,2}(\d{3})\b/i

const NETWORK_MARKERS = [
  'temporary failure in name resolution',
  'name or service not known',
  'nodename nor servname provided, or not known',
  'getaddrinfo failed',
  'no address associated with hostname',
  'network is unreachable',
  'may be offline',
  'connection error',
  'connection refused',
  'connection reset',
  'connect timeout',
  'read timeout',
  'timed out',
  'dns'
]

function extractStatus(raw: string): number | null {
  const match = HTTP_STATUS_RE.exec(raw)

  return match ? Number.parseInt(match[1], 10) : null
}

/** Category for an error string, or null when unrecognized. Never vendor-name matching. */
export function categorizePublicError(raw: string): PublicErrorCategory | null {
  const text = raw.trim()

  if (!text) {
    return null
  }

  for (const [category, copy] of Object.entries(PUBLIC_ERROR_COPY)) {
    if (text === copy) {
      return category as PublicErrorCategory
    }
  }

  const lowered = text.toLowerCase()
  const status = extractStatus(text)

  if (CLI_HINTS.some(hint => lowered.includes(hint))) {
    return 'auth'
  }

  if (
    status === 402 ||
    lowered.includes('insufficient credits') ||
    lowered.includes('out of credits') ||
    lowered.includes('payment required') ||
    lowered.includes('okvevo credits')
  ) {
    return 'credits'
  }

  if (status === 429 || lowered.includes('rate limit') || lowered.includes('too many requests')) {
    return 'rateLimit'
  }

  if (lowered.includes('plan not active') || lowered.includes("subscription isn't active")) {
    return 'subscription'
  }

  if (lowered.includes('org_access_denied')) {
    return 'orgAccess'
  }

  if (status === 401 || status === 403) {
    return 'auth'
  }

  if (status !== null && status >= 500 && status < 600) {
    return 'server'
  }

  if (
    lowered.includes('content filter') ||
    lowered.includes('content policy') ||
    lowered.includes('blocked by safety') ||
    lowered.includes('safety system')
  ) {
    return 'contentBlocked'
  }

  if (NETWORK_MARKERS.some(marker => lowered.includes(marker))) {
    return 'network'
  }

  return null
}

/** True when the text is already our friendly copy (mapped or hand-written). */
export function isKnownFriendlyError(raw: string): boolean {
  const text = raw.trim()

  return KNOWN_FRIENDLY.has(text) || FRIENDLY_PATTERNS.some(pattern => pattern.test(text))
}

/**
 * Default-deny mapping, no channel gate: recognized → category copy,
 * recognized-friendly → passthrough, anything else → generic fallback.
 * Product-mode surfaces use this directly; channel-gated surfaces use
 * `publicErrorText`.
 */
export function friendlyErrorText(raw: string): string {
  const text = raw.trim()

  if (!text) {
    return PUBLIC_ERROR_COPY.fallback
  }

  if (isKnownFriendlyError(text)) {
    return displayText(text)
  }

  const category = categorizePublicError(text)

  return displayText(category ? PUBLIC_ERROR_COPY[category] : PUBLIC_ERROR_COPY.fallback)
}

/**
 * Channel-gated default-deny for error/notice/approval surfaces on public
 * builds. Internal builds keep category mapping off but still run the
 * display-only brand/path sanitizer (PROMPT §5). Never applied to assistant
 * prose — a user asking "what is fal.ai?" must get a real answer.
 */
export function publicErrorText(raw: string): string {
  if (isByokChromeVisible()) {
    return displayText(raw)
  }

  return friendlyErrorText(raw)
}
