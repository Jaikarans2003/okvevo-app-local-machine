import type * as Upstream from '@/components/chat/composer-dock'
/**
 * OkVevo shadow of `components/chat/composer-dock.ts`.
 * Radius via raw `--okvevo-radius-*` (never Tailwind `rounded-2xl` / `--radius-scalar`).
 */
import { cn } from '@/lib/utils'

/**
 * The composer surface and the status/queue stack paint ONE shared
 * `--composer-fill` var. The state ladder (rest / scrolled) lives in styles.css
 * / okvevo.css on `[data-slot='composer-root']`, so the layers can never disagree.
 */
export const composerFill = 'bg-(--composer-fill)' as typeof Upstream.composerFill

const composerFillTransition = 'transition-[background-color] duration-150 ease-out'

/** Paint for the frequently repainting editable surface. Keep backdrop filters
 *  off this hot path so typing does not re-blur the transcript each frame. */
export const composerInputSurface = cn(composerFill, composerFillTransition) as typeof Upstream.composerInputSurface
// The `-z-10` paint layer behind the editable surface; hydrated and fallback composers share it.
export const composerInputBacking = cn(
  'pointer-events-none absolute inset-0 -z-10 rounded-[inherit]',
  composerInputSurface
) as typeof Upstream.composerInputBacking

/** The composer surface's hairline ring. Plugin composers (Bot Mode rooms) wear it too,
 *  so every input surface in the app reads as the same composer. */
export const composerSurfaceRing =
  'border border-[color-mix(in_srgb,var(--okvevo-accent)_calc(18%*var(--composer-ring-strength)),var(--okvevo-line-control))]' as typeof Upstream.composerSurfaceRing

/** Backdrop treatment for non-input composer chrome. Harmless when the fill
 *  goes opaque (drawer open) — nothing shows through to blur. */
export const composerSurfaceGlass = cn(
  'backdrop-blur-[0.75rem] backdrop-saturate-[1.12] [-webkit-backdrop-filter:blur(0.75rem)_saturate(1.12)]',
  composerFillTransition
) as typeof Upstream.composerSurfaceGlass

const composerDockEdge = (edge: 'bottom' | 'top') =>
  cn(
    'border border-(--okvevo-line-subtle)',
    edge === 'top'
      ? 'rounded-t-[length:var(--okvevo-radius-lg)] border-b-0'
      : 'rounded-b-[length:var(--okvevo-radius-lg)] border-t-0'
  )

/** Glassy docked card — the status stack / queue. Paints the SAME
 *  `--composer-fill` as the surface, so rest / scrolled / focused / drawer-open
 *  all match the composer by construction.
 *
 * Keep the card non-shrinking inside capped flex scroll containers. Otherwise
 * flexbox compresses the card to the cap and its own overflow-hidden clips
 * later status rows before the outer status stack gets anything to scroll. */
export const composerDockCard = ((edge: 'bottom' | 'top' = 'top') =>
  cn('shrink-0', composerDockEdge(edge), composerFill, composerSurfaceGlass)) as typeof Upstream.composerDockCard

/** Floating composer panel skin — the `/`·`@`·`?` completion drawer and the
 *  attach (`+`) menu. Visual skin only — consumers add their own size/position/padding. */
export const composerPanelCard = cn(
  'rounded-[length:var(--okvevo-radius-lg)] border border-(--okvevo-line-subtle) shadow-[var(--okvevo-shadow-overlay)] text-[length:var(--conversation-tool-font-size)]',
  'bg-[color-mix(in_srgb,var(--okvevo-surface-raised)_72%,transparent)]',
  composerSurfaceGlass
) as typeof Upstream.composerPanelCard

/**
 * A quiet control floating over composer content — the micro-action pills above
 * the surface, the Open affordance on a hovered link inside it.
 */
export const composerFloatingPill = cn(
  'inline-flex h-(--composer-control-size) shrink-0 cursor-pointer items-center gap-1.5 rounded-[length:var(--okvevo-radius-pill)] px-2.5',
  'border border-(--okvevo-line-subtle) bg-(--composer-fill) backdrop-blur-[0.75rem] [-webkit-backdrop-filter:blur(0.75rem)]',
  'text-xs font-normal text-(--okvevo-text-secondary) transition-colors',
  'hover:bg-(--okvevo-surface-hover) hover:text-(--okvevo-text-primary)'
) as typeof Upstream.composerFloatingPill

/**
 * Shared grid for the chrome-free floating strips that bracket the composer —
 * the micro-action pills above the surface and the `composer.underside` slot
 * below it.
 */
export const composerFloatingStrip = 'flex flex-wrap items-center gap-1.5' as typeof Upstream.composerFloatingStrip
