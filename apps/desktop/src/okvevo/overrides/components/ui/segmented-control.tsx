/**
 * OkVevo shadow of `components/ui/segmented-control.tsx` — pill track.
 */
import type { IconComponent } from '@/lib/icons'
import { cn } from '@/lib/utils'

export interface SegmentedControlOption<T extends string> {
  id: T
  label: string
  icon?: IconComponent
}

interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedControlOption<T>[]
  value: T
  onChange: (id: T) => void
  className?: string
  disabled?: boolean
  sizing?: 'equal' | 'content'
}

export function SegmentedControl<T extends string>({
  className,
  disabled = false,
  onChange,
  options,
  sizing = 'equal',
  value
}: SegmentedControlProps<T>) {
  return (
    <div
      className={cn(
        'inline-grid w-fit grid-flow-col gap-0.5 rounded-[length:var(--okvevo-radius-pill)] bg-(--okvevo-surface-raised) p-0.5',
        sizing === 'equal' ? 'auto-cols-fr' : 'auto-cols-max',
        disabled && 'opacity-50',
        className
      )}
      data-slot="segmented-control"
    >
      {options.map(({ id, label, icon: Icon }) => {
        const active = value === id

        return (
          <button
            aria-pressed={active}
            className={cn(
              'flex items-center justify-center gap-1 rounded-[length:var(--okvevo-radius-pill)] px-2.5 py-0.5 text-[0.6875rem] font-medium transition-[color,background-color] duration-[var(--okvevo-dur-fast)] ease-[var(--okvevo-ease-out)] hover:transition-none disabled:cursor-default',
              active
                ? 'bg-(--okvevo-surface-selected) text-(--okvevo-text-primary) shadow-sm'
                : 'text-(--okvevo-text-tertiary) hover:text-(--okvevo-text-primary)'
            )}
            disabled={disabled}
            key={id}
            onClick={() => onChange(id)}
            type="button"
          >
            {Icon && <Icon className="size-3" />}
            {label}
          </button>
        )
      })}
    </div>
  )
}
