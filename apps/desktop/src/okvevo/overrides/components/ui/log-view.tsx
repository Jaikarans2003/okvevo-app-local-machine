/**
 * OkVevo shadow of `components/ui/log-view.tsx` — mono on sunken surface.
 */
import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

export function LogView({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'overflow-auto rounded-[length:var(--okvevo-radius-sm)] border border-(--okvevo-line-subtle) bg-(--okvevo-surface-sunken) px-2.5 py-1.5 font-[family-name:var(--okvevo-font-mono)] text-[0.6875rem] leading-[1.5] whitespace-pre-wrap break-words text-(--okvevo-text-tertiary)',
        className
      )}
      data-selectable-text="true"
      data-slot="log-view"
      {...props}
    />
  )
}
