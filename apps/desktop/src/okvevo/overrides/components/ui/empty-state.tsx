/**
 * OkVevo shadow of `components/ui/empty-state.tsx` — DESIGN-OKVEVO §12 Empty.
 */
import { cn } from '@/lib/utils'

export function EmptyState({
  title,
  description,
  className
}: {
  title: string
  description?: string
  className?: string
}) {
  return (
    <div className={cn('grid min-h-48 place-items-center text-center', className)} data-slot="empty-state">
      <div>
        <div className="text-[length:26px] font-medium leading-8 tracking-[-0.02em] text-(--okvevo-text-primary)">
          {title}
        </div>
        {description && (
          <div className="mt-2 max-w-[28rem] text-[length:14px] leading-[22px] text-(--okvevo-text-secondary)">
            {description}
          </div>
        )}
      </div>
    </div>
  )
}
