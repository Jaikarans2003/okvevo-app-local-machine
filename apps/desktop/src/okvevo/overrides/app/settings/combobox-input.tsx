/**
 * OkVevo shadow of `app/settings/combobox-input.tsx`.
 * Uses headless Radix Popover (no upstream Popover/Command — those land in P5.2).
 */
import { Popover as PopoverPrimitive } from 'radix-ui'
import { type ReactNode, useId, useRef, useState } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { Input } from '@/components/ui/input'
import { useI18n } from '@/i18n'
import { isSubmitEnter } from '@/lib/ime'
import { cn } from '@/lib/utils'

const IDLE = '\u0000idle'

export function ComboboxInput({
  'aria-label': ariaLabel,
  className,
  disabled,
  onChange,
  optionLabels,
  options,
  placeholder,
  renderOption,
  value
}: {
  'aria-label'?: string
  className?: string
  disabled?: boolean
  onChange: (value: string) => void
  optionLabels?: Record<string, string>
  options: readonly string[]
  placeholder?: string
  renderOption?: (option: string) => ReactNode
  value: string
}) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(IDLE)
  const anchorRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()

  const query = value.trim().toLowerCase()
  const isExact = options.some(option => option.toLowerCase() === query)
  const visible = query && !isExact ? options.filter(option => option.toLowerCase().includes(query)) : options
  const expanded = open && !disabled && visible.length > 0

  const openList = (next: boolean) => {
    setOpen(next)
    setActive(IDLE)
  }

  const moveActive = (dir: 1 | -1) => {
    if (visible.length === 0) {return}
    const idx = visible.indexOf(active)

    const next =
      idx < 0 ? (dir === 1 ? 0 : visible.length - 1) : (idx + dir + visible.length) % visible.length

    setActive(visible[next]!)
  }

  const pick = (option: string) => {
    onChange(option)
    openList(false)
  }

  return (
    <PopoverPrimitive.Root onOpenChange={openList} open={expanded}>
      <PopoverPrimitive.Anchor asChild>
        <div className={cn('relative', className)} data-slot="combobox-input" ref={anchorRef}>
          <Input
            aria-autocomplete="list"
            aria-controls={expanded ? listId : undefined}
            aria-expanded={expanded}
            aria-label={ariaLabel}
            className="w-full pr-7"
            disabled={disabled}
            onChange={e => {
              onChange(e.target.value)
              openList(true)
            }}
            onFocus={() => openList(true)}
            onKeyDown={e => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()

                if (expanded) {
                  moveActive(e.key === 'ArrowDown' ? 1 : -1)
                } else {
                  openList(true)
                }

                return
              }

              if (isSubmitEnter(e) && expanded && active !== IDLE && visible.includes(active)) {
                e.preventDefault()
                pick(active)

                return
              }

              if (e.key === 'Escape' || e.key === 'Tab' || isSubmitEnter(e)) {
                openList(false)
              }
            }}
            placeholder={placeholder}
            ref={inputRef}
            role="combobox"
            value={value}
          />
          <button
            aria-label={t.settings.config.showOptions}
            className="absolute inset-y-0 right-1.5 flex items-center text-(--okvevo-text-tertiary) disabled:opacity-50"
            disabled={disabled}
            onClick={() => {
              openList(!expanded)
              inputRef.current?.focus()
            }}
            tabIndex={-1}
            type="button"
          >
            <Codicon name={expanded ? 'chevron-up' : 'chevron-down'} size="1rem" />
          </button>
        </div>
      </PopoverPrimitive.Anchor>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          className={cn(
            'z-50 min-w-(--radix-popover-trigger-width) origin-(--radix-popover-content-transform-origin) rounded-[length:var(--okvevo-radius-lg)] border border-(--okvevo-line-subtle) bg-(--okvevo-surface-overlay) p-1 text-[length:13px] text-(--okvevo-text-primary) shadow-[var(--okvevo-shadow-overlay)] outline-hidden data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95'
          )}
          onInteractOutside={e => {
            if (anchorRef.current?.contains(e.target as Node)) {
              e.preventDefault()
            }
          }}
          onOpenAutoFocus={e => e.preventDefault()}
          sideOffset={4}
        >
          <ul className="max-h-72 overflow-auto" id={listId} role="listbox">
            {visible.map(option => {
              const selected = option === value
              const highlighted = option === active

              return (
                <li key={option} role="presentation">
                  <button
                    aria-selected={selected}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-[length:var(--okvevo-radius-sm)] px-2 py-1 text-left text-[length:13px]',
                      highlighted || selected
                        ? 'bg-(--okvevo-surface-hover) text-(--okvevo-text-primary)'
                        : 'text-(--okvevo-text-secondary) hover:bg-(--okvevo-surface-hover) hover:text-(--okvevo-text-primary)'
                    )}
                    onClick={() => pick(option)}
                    onMouseEnter={() => setActive(option)}
                    role="option"
                    type="button"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {renderOption?.(option) ?? optionLabels?.[option] ?? option}
                    </span>
                    {selected ? <Codicon className="shrink-0 opacity-80" name="check" size="0.75rem" /> : null}
                  </button>
                </li>
              )
            })}
          </ul>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
