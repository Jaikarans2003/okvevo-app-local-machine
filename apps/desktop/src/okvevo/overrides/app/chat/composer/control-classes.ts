import type * as Upstream from '@/app/chat/composer/control-classes'
/**
 * OkVevo shadow of `app/chat/composer/control-classes.ts` — composer control row chrome.
 */
import { cn } from '@/lib/utils'

// Shared class names for the composer's control row, in a module of their own
// so both the row (`controls.tsx`) and the menus it renders can wear them
// without importing each other in a cycle.

export const ICON_BTN =
  'size-(--composer-control-size) shrink-0 rounded-[length:var(--okvevo-radius-sm)]' as typeof Upstream.ICON_BTN

export const GHOST_ICON_BTN = cn(
  ICON_BTN,
  'text-(--okvevo-text-tertiary) hover:bg-(--okvevo-surface-hover) hover:text-(--okvevo-text-primary)'
) as typeof Upstream.GHOST_ICON_BTN

// Send/voice-conversation primary: solid accent circle (DESIGN §12 Composer).
export const PRIMARY_ICON_BTN = cn(
  'size-(--composer-control-primary-size,var(--composer-control-size)) shrink-0 rounded-[length:var(--okvevo-radius-pill)] p-0',
  'bg-(--okvevo-accent) text-(--okvevo-text-on-accent) hover:bg-(--okvevo-accent-hover)',
  'disabled:bg-(--okvevo-accent)/30 disabled:text-(--okvevo-text-on-accent) disabled:opacity-100'
) as typeof Upstream.PRIMARY_ICON_BTN

/** A toggle that is currently ON — dictation, spoken replies, the wake word. */
export const ACTIVE_ICON_BTN =
  'bg-(--okvevo-accent-subtle) text-(--okvevo-accent) hover:bg-(--okvevo-accent-subtle) hover:text-(--okvevo-accent-hover)' as typeof Upstream.ACTIVE_ICON_BTN
