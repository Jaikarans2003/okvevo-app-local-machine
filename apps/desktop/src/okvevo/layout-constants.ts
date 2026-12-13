/**
 * OkVevo-owned layout tokens. Dock floor SoT matches the layout-constants override
 * (SIDEBAR_DOCK_MIN_WIDTH_PX = 700). PAGE_* mirror upstream literals for Tailwind.
 */
export const PAGE_INSET_X = 'px-[clamp(1.25rem,4vw,4rem)]'
export const PAGE_INSET_NEG_X = '-mx-[clamp(1.25rem,4vw,4rem)]'
export const PAGE_MAX_W = 'max-w-[75rem]'
export const SIDEBAR_DOCK_MIN_WIDTH_PX = 700
export const SIDEBAR_COLLAPSE_MEDIA_QUERY = `(max-width: ${SIDEBAR_DOCK_MIN_WIDTH_PX - 0.02}px)`
