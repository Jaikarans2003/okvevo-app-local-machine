/**
 * OkVevo shadow of `components/ui/badge.tsx` — DESIGN-OKVEVO §12 (pill).
 */
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type * as React from 'react'

import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center gap-1 rounded-[length:var(--okvevo-radius-pill)] font-medium leading-none whitespace-nowrap [&_svg]:pointer-events-none',
  {
    variants: {
      variant: {
        default: 'bg-(--okvevo-accent-subtle) text-(--okvevo-accent)',
        muted: 'bg-(--okvevo-surface-hover) text-(--okvevo-text-secondary)',
        success: 'bg-[color-mix(in_srgb,var(--okvevo-state-success)_16%,transparent)] text-(--okvevo-state-success)',
        warn: 'bg-[color-mix(in_srgb,var(--okvevo-state-warning)_16%,transparent)] text-(--okvevo-state-warning)',
        destructive:
          'bg-[color-mix(in_srgb,var(--okvevo-state-danger)_16%,transparent)] text-(--okvevo-state-danger)',
        outline: 'border border-(--okvevo-line-subtle) text-(--okvevo-text-secondary)',
        solid: 'bg-(--okvevo-accent) text-(--okvevo-text-on-accent)'
      },
      size: {
        default: 'px-1.5 py-0.5 text-[0.65rem] [&_svg]:size-3',
        xs: 'px-1 py-px text-[0.6rem] [&_svg]:size-2.5',
        overlay: 'h-2 min-w-2 justify-center rounded-[length:var(--okvevo-radius-xs)] px-px text-[7px] font-semibold tabular-nums'
      }
    },
    defaultVariants: { variant: 'default', size: 'default' }
  }
)

export interface BadgeProps extends React.ComponentProps<'span'>, VariantProps<typeof badgeVariants> {
  asChild?: boolean
}

export function Badge({ asChild = false, className, size, variant, ...props }: BadgeProps) {
  const Comp = asChild ? Slot.Root : 'span'

  return <Comp className={cn(badgeVariants({ size, variant }), className)} data-slot="badge" {...props} />
}

export { badgeVariants }
