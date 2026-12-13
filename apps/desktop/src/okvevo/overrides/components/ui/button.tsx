/**
 * OkVevo shadow of `components/ui/button.tsx` — every upstream variant/size,
 * DESIGN-OKVEVO §12 recipes (accent primary, radius-md, press scale).
 */
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import * as React from 'react'

import { Loader2 } from '@/lib/icons'
import { cn } from '@/lib/utils'

const TEXT_ACTION_ICON = '[&_.okvevo-codicon]:no-underline [&_svg]:no-underline'

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[length:var(--okvevo-radius-md)] text-[length:13px] leading-[18px] font-medium whitespace-nowrap shadow-none transition-[color,background-color,border-color,opacity,box-shadow,transform] duration-[var(--okvevo-dur-fast)] ease-[var(--okvevo-ease-out)] hover:transition-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(--okvevo-focus-ring) focus-visible:ring-offset-2 focus-visible:ring-offset-(--okvevo-surface-canvas) disabled:pointer-events-none disabled:cursor-default disabled:opacity-50 aria-invalid:border-(--okvevo-state-danger) aria-invalid:ring-(--okvevo-state-danger)/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      variant: {
        default:
          'bg-(--okvevo-accent) text-(--okvevo-text-on-accent) hover:bg-(--okvevo-accent-hover) active:scale-[0.97]',
        destructive:
          'bg-(--okvevo-state-danger) text-(--okvevo-text-on-accent) hover:brightness-110 active:scale-[0.97]',
        outline:
          'bg-transparent text-(--okvevo-text-primary) shadow-[inset_0_0_0_1px_var(--okvevo-line-control)] hover:bg-(--okvevo-surface-hover) active:scale-[0.97]',
        secondary:
          'bg-(--okvevo-surface-raised) text-(--okvevo-text-primary) hover:bg-(--okvevo-surface-hover) active:scale-[0.97]',
        chip: 'bg-(--okvevo-surface-raised) text-(--okvevo-text-primary) hover:bg-(--okvevo-surface-hover) hover:shadow-[inset_0_0_0_0.5px_var(--okvevo-line-subtle)] active:scale-[0.97]',
        ghost:
          'text-(--okvevo-text-secondary) hover:bg-(--okvevo-surface-hover) hover:text-(--okvevo-text-primary)',
        grip: 'rounded-[length:var(--okvevo-radius-pill)] bg-transparent text-(--okvevo-text-tertiary) transition-colors hover:text-(--okvevo-text-secondary) focus-visible:text-(--okvevo-text-primary)',
        floating:
          'bg-(--okvevo-surface-overlay) text-(--okvevo-text-secondary) shadow-[var(--okvevo-shadow-overlay)] hover:text-(--okvevo-text-primary)',
        link: `text-(--okvevo-accent) underline-offset-4 decoration-current/20 hover:underline ${TEXT_ACTION_ICON}`,
        text: `text-(--okvevo-text-tertiary) underline-offset-4 hover:text-(--okvevo-text-primary) hover:underline ${TEXT_ACTION_ICON}`,
        textStrong: `font-semibold text-(--okvevo-text-secondary) underline underline-offset-4 hover:text-(--okvevo-text-primary) ${TEXT_ACTION_ICON}`
      },
      size: {
        default: 'min-h-8 px-3 py-1.5 has-[>svg]:px-2.5',
        xs: "gap-1 px-2 py-0.5 text-[0.6875rem] leading-4 has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'min-h-8 px-2.5 py-1 has-[>svg]:px-2',
        lg: 'min-h-9 px-5 py-2 text-sm leading-5 has-[>svg]:px-4',
        touch: 'min-h-11 min-w-11 px-3 py-2 text-sm',
        inline: 'h-auto gap-1 rounded-none p-0 has-[>svg]:px-0',
        micro:
          "h-auto gap-0.5 px-1 py-0 text-xs leading-4 font-normal has-[>svg]:px-0.5 [&_svg:not([class*='size-'])]:size-3",
        icon: 'size-8 rounded-[length:var(--okvevo-radius-sm)]',
        'icon-xs': "size-6 rounded-[length:var(--okvevo-radius-sm)] [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8 rounded-[length:var(--okvevo-radius-sm)]',
        'icon-lg': 'size-10 rounded-[length:var(--okvevo-radius-sm)]',
        grip: 'h-4 w-12 rounded-full p-0',
        'icon-titlebar':
          'titlebar-icon-button h-(--titlebar-control-height) w-(--titlebar-control-size) rounded-[length:var(--okvevo-radius-sm)] [&_svg:not([class*="size-"])]:size-(--titlebar-icon-size)'
      }
    },
    compoundVariants: [
      {
        variant: 'textStrong',
        class: 'px-0 has-[>svg]:px-0'
      },
      {
        variant: ['link', 'text', 'textStrong'],
        class: 'rounded-none active:scale-100'
      }
    ],
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  loading = false,
  children,
  disabled,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    loading?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size }), loading && 'relative', className)}
      data-size={size}
      data-slot="button"
      data-variant={variant}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <>
          <span aria-hidden className="invisible inline-flex items-center gap-[inherit]">
            {children}
          </span>
          <span aria-hidden className="absolute inset-0 grid place-items-center">
            <Loader2 className="animate-spin" />
          </span>
        </>
      ) : (
        children
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
