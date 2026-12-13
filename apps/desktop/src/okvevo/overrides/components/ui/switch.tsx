/**
 * OkVevo shadow of `components/ui/switch.tsx` — DESIGN-OKVEVO §12 toggle.
 */
import { cva, type VariantProps } from 'class-variance-authority'
import { Switch as SwitchPrimitive } from 'radix-ui'
import * as React from 'react'

import { cn } from '@/lib/utils'

const switchVariants = cva(
  'peer inline-flex shrink-0 items-center rounded-[length:var(--okvevo-radius-pill)] border border-(--okvevo-line-control) bg-(--okvevo-surface-raised) transition-[background-color,border-color] duration-[var(--okvevo-dur-fast)] ease-[var(--okvevo-ease-out)] hover:transition-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(--okvevo-focus-ring) focus-visible:ring-offset-2 focus-visible:ring-offset-(--okvevo-surface-canvas) disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-transparent data-[state=checked]:bg-(--okvevo-accent) disabled:data-[state=checked]:bg-(--okvevo-text-tertiary)',
  {
    variants: {
      size: {
        default: 'h-5 w-9',
        xs: 'h-4 w-7'
      }
    },
    defaultVariants: {
      size: 'default'
    }
  }
)

const switchThumbVariants = cva(
  'pointer-events-none block rounded-full bg-(--okvevo-text-primary) shadow-sm ring-0 transition-transform duration-[var(--okvevo-dur-fast)] ease-[var(--okvevo-ease-move)] data-[state=unchecked]:translate-x-0 data-[state=checked]:bg-(--okvevo-text-on-accent)',
  {
    variants: {
      size: {
        default: 'size-4 data-[state=checked]:translate-x-4',
        xs: 'size-3 data-[state=checked]:translate-x-3.5'
      }
    },
    defaultVariants: {
      size: 'default'
    }
  }
)

function Switch({
  className,
  size,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & VariantProps<typeof switchVariants>) {
  return (
    <SwitchPrimitive.Root className={cn(switchVariants({ size }), className)} data-slot="switch" {...props}>
      <SwitchPrimitive.Thumb className={switchThumbVariants({ size })} data-slot="switch-thumb" />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
