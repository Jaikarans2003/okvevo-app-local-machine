/**
 * OkVevo shadow of `components/ui/error-state.tsx` — DESIGN-OKVEVO §12 Error.
 */
import type { ReactNode } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { AlertTriangle } from '@/lib/icons'
import { cn } from '@/lib/utils'

export function ErrorIcon({ className, size = '1.75rem' }: { className?: string; size?: string }) {
  return <Codicon className={cn('text-(--okvevo-state-danger)', className)} name="error" size={size} />
}

export function ErrorBanner({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-[length:var(--okvevo-radius-sm)] border border-(--okvevo-state-danger)/40 bg-[color-mix(in_srgb,var(--okvevo-state-danger)_12%,transparent)] px-3 py-2 text-[length:13px] leading-5 text-(--okvevo-state-danger)',
        className
      )}
      data-slot="error-banner"
    >
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
      <span className="min-w-0 whitespace-pre-wrap break-words">{children}</span>
    </div>
  )
}

export interface ErrorStateProps {
  children?: ReactNode
  className?: string
  description?: ReactNode
  icon?: ReactNode
  title: ReactNode
}

export function ErrorState({ children, className, description, icon, title }: ErrorStateProps) {
  return (
    <div className={cn('grid gap-5', className)} data-slot="error-state">
      <div className="flex flex-col items-center gap-3 text-center">
        {icon ?? <ErrorIcon />}

        {typeof title === 'string' ? (
          <h2 className="text-center text-xl font-semibold tracking-tight text-(--okvevo-text-primary)">{title}</h2>
        ) : (
          title
        )}

        {typeof description === 'string' ? (
          <p className="max-w-prose text-center text-sm leading-5 text-(--okvevo-text-tertiary)">{description}</p>
        ) : (
          description
        )}
      </div>

      {children && <div className="grid gap-2">{children}</div>}
    </div>
  )
}
