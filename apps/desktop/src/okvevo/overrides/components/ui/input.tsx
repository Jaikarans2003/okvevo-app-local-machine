/**
 * OkVevo shadow of `components/ui/input.tsx`.
 */
import * as React from 'react'

import { cn } from '@/lib/utils'

import { type ControlVariantProps, controlVariants } from './control'

type InputProps = Omit<React.ComponentProps<'input'>, 'size' | 'prefix' | 'suffix'> &
  ControlVariantProps & {
    prefix?: React.ReactNode
    suffix?: React.ReactNode
    containerClassName?: string
  }

function Input({ className, containerClassName, prefix, suffix, size, type, ...props }: InputProps) {
  const grouped = prefix != null || suffix != null

  const field = (
    <input
      autoCapitalize="off"
      autoComplete="off"
      autoCorrect="off"
      className={cn(
        grouped
          ? 'min-w-0 flex-1 border-0 bg-transparent p-0 text-[length:13px] leading-[18px] text-(--okvevo-text-primary) outline-none placeholder:text-(--okvevo-text-tertiary)'
          : controlVariants({ size }),
        'selection:bg-(--okvevo-accent) selection:text-(--okvevo-text-on-accent) file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-(--okvevo-text-primary)',
        className
      )}
      data-slot="input"
      spellCheck={false}
      type={type}
      {...props}
    />
  )

  if (!grouped) {
    return field
  }

  return (
    <div
      className={cn(
        controlVariants({ size }),
        'inline-flex items-center gap-1',
        props.disabled && 'cursor-not-allowed opacity-50',
        containerClassName
      )}
      data-slot="input-group"
    >
      {prefix != null && (
        <span className="pointer-events-none shrink-0 select-none text-(--okvevo-text-tertiary)">{prefix}</span>
      )}
      {field}
      {suffix != null && (
        <span className="pointer-events-none shrink-0 select-none text-(--okvevo-text-tertiary)">{suffix}</span>
      )}
    </div>
  )
}

export { Input }
