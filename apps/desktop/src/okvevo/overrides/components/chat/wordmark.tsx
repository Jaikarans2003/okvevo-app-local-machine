/**
 * OkVevo shadow of `components/chat/wordmark.tsx` — empty-chat / bot-empty
 * display lettering (DESIGN-OKVEVO type-display + OkVevo text tokens).
 *
 * Layout v3 F9 dropped `.fit-text`; do not keep an aria-hidden width twin
 * (it painted a second "OkVevo agent" → "OkVevo agentOkVevo agent").
 */
import type { CSSProperties } from 'react'

import { cn } from '@/lib/utils'

export function Wordmark({
  className,
  fitMin: _fitMin,
  text,
  width = 'calc(100% - 1rem)'
}: {
  className?: string
  /** Kept for API compat; fixed heading size (no fit-text clip). */
  fitMin?: string
  text: string
  /** How much of the column the lettering spans. */
  width?: string
}) {
  void _fitMin

  return (
    <p
      className={cn(
        'wordmark mx-auto text-[length:var(--okvevo-type-display,1.75rem)] font-medium leading-tight tracking-[-0.02em] text-(--okvevo-text-primary)',
        className
      )}
      style={{ width } as CSSProperties}
    >
      {text}
    </p>
  )
}
