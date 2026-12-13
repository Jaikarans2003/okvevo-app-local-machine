import { cva, type VariantProps } from 'class-variance-authority'

/**
 * OkVevo shadow of `components/ui/control.ts`.
 * Shared chrome for Input / Textarea / SelectTrigger — DESIGN-OKVEVO §12.
 */
export const controlVariants = cva(
  'okvevo-input-chrome w-full min-w-0 rounded-[length:var(--okvevo-radius-md)] border text-[length:13px] leading-[18px] text-(--okvevo-text-primary) outline-none placeholder:text-(--okvevo-text-tertiary) disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      size: {
        xs: 'px-2 py-0.5 text-[0.6875rem] leading-4',
        sm: 'px-2 py-1',
        default: 'min-h-10 px-2.5 py-2',
        lg: 'min-h-11 px-3 py-2.5 text-sm leading-5'
      }
    },
    defaultVariants: {
      size: 'default'
    }
  }
)

export type ControlVariantProps = VariantProps<typeof controlVariants>
