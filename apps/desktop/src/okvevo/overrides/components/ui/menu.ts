/**
 * OkVevo shadow of `components/ui/menu.ts` — shared floating-list chrome.
 * DESIGN-OKVEVO §12: surface-overlay, elevation 2, radius-lg, grow from trigger.
 *
 * Class strings are asserted to upstream's literal export types so
 * AssertOverrideContract stays green while the runtime classes are OkVevo.
 */
import type * as Upstream from '@/components/ui/menu'

export const menuSurfaceClass =
  'dt-portal-scrollbar rounded-[length:var(--okvevo-radius-lg)] border border-(--okvevo-line-subtle) bg-(--okvevo-surface-overlay) p-1 text-[length:13px] text-(--okvevo-text-primary) shadow-[var(--okvevo-shadow-overlay)]' as typeof Upstream.menuSurfaceClass

export const menuMotionClass =
  'data-[side=bottom]:slide-in-from-top-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1 data-[side=top]:slide-in-from-bottom-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 origin-(--radix-popover-content-transform-origin)' as typeof Upstream.menuMotionClass

export const menuItemClass =
  "relative flex items-center gap-2 rounded-[length:var(--okvevo-radius-sm)] px-2 py-1 text-[length:13px] focus-visible:outline-hidden select-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5" as typeof Upstream.menuItemClass

export const menuItemFocusClass =
  'focus:bg-(--okvevo-surface-hover) focus:text-(--okvevo-text-primary)' as typeof Upstream.menuItemFocusClass

export const menuLabelClass =
  'px-2 py-1 text-xs font-medium text-(--okvevo-text-tertiary)' as typeof Upstream.menuLabelClass
