/**
 * OkVevo shadow of `components/ui/loader.tsx`.
 * One accent orbit + pulse for every legacy type name (upstream rose/thinking
 * curves removed — signature Nous motion). API (`LOADER_TYPES`, props) unchanged.
 */
import { type ComponentProps } from 'react'

import { cn } from '@/lib/utils'

export const LOADER_TYPES = [
  'original-thinking',
  'thinking-five',
  'thinking-nine',
  'rose-orbit',
  'rose-curve',
  'rose-two',
  'rose-three',
  'rose-four',
  'lissajous-drift',
  'lemniscate-bloom',
  'hypotrochoid-loop',
  'three-petal-spiral',
  'four-petal-spiral',
  'five-petal-spiral',
  'six-petal-spiral',
  'butterfly-phase',
  'cardioid-glow',
  'cardioid-heart',
  'heart-wave',
  'spiral-search',
  'fourier-flow'
] as const

export type LoaderType = (typeof LOADER_TYPES)[number]

interface LoaderProps extends Omit<ComponentProps<'div'>, 'children'> {
  label?: string
  /** Kept for call-site compat; unused (OkVevo uses one orbit). */
  pathSteps?: number
  strokeScale?: number
  type?: LoaderType
}

export function Loader({
  className,
  label = 'Loading',
  pathSteps: _pathSteps,
  role = 'status',
  strokeScale: _strokeScale,
  type = 'rose-curve',
  ...props
}: LoaderProps) {
  void _pathSteps
  void _strokeScale

  return (
    <div
      {...props}
      aria-label={props['aria-label'] ?? label}
      className={cn('okvevo-loader inline-grid size-10 place-items-center text-primary', className)}
      data-okvevo-loader={type}
      role={role}
    >
      <svg aria-hidden="true" className="okvevo-loader-svg size-full overflow-visible" fill="none" viewBox="0 0 40 40">
        <circle
          className="okvevo-loader-track"
          cx="20"
          cy="20"
          r="14"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="2.5"
        />
        <circle
          className="okvevo-loader-arc"
          cx="20"
          cy="20"
          fill="none"
          r="14"
          stroke="currentColor"
          strokeDasharray="22 66"
          strokeLinecap="round"
          strokeWidth="2.5"
        />
        <circle className="okvevo-loader-core" cx="20" cy="20" fill="currentColor" r="3.2" />
      </svg>
    </div>
  )
}
