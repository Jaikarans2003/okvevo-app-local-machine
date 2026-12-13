/**
 * OkVevo shadow of `components/ui/search-field.tsx`.
 * Clear control uses aria-label only (no Tip — close/clear glyph is the label).
 */
import { type KeyboardEventHandler, type ReactNode, type RefObject, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { useI18n } from '@/i18n'
import { Loader2, Search } from '@/lib/icons'
import { cn } from '@/lib/utils'

interface SearchFieldProps {
  placeholder: string
  value: string
  onChange: (value: string) => void
  hints?: string[]
  containerClassName?: string
  inputClassName?: string
  loading?: boolean
  onClear?: () => void
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>
  inputRef?: RefObject<HTMLInputElement | null>
  trailingAction?: ReactNode
  leadingContent?: ReactNode
  variant?: 'underline' | 'box'
  'aria-label'?: string
}

export function SearchField({
  placeholder,
  value,
  onChange,
  hints,
  containerClassName,
  inputClassName,
  loading = false,
  onClear,
  onKeyDown,
  inputRef,
  trailingAction,
  leadingContent,
  variant = 'underline',
  'aria-label': ariaLabel
}: SearchFieldProps) {
  const { t } = useI18n()
  const clear = onClear ?? (() => onChange(''))
  const boxed = variant === 'box'

  const [hintIndex] = useState(() => Math.floor(Math.random() * 4096))
  const hintCount = hints?.length ?? 0
  const effectivePlaceholder = hintCount > 0 ? hints![hintIndex % hintCount] : placeholder

  return (
    <div
      className={cn(
        'inline-flex min-w-0 max-w-full items-center gap-1.5 transition-[color,border-color,opacity] duration-[var(--okvevo-dur-fast)] ease-[var(--okvevo-ease-out)]',
        boxed
          ? 'w-full gap-2 rounded-[length:var(--okvevo-radius-pill)] border border-(--okvevo-line-subtle) bg-(--okvevo-surface-raised) px-3.5 py-2 hover:border-(--okvevo-line-control) has-[>input:focus]:border-(--okvevo-focus-ring)'
          : cn(
              'border-b border-transparent px-0.5 has-[>input:focus]:border-(--okvevo-focus-ring)',
              !value && 'opacity-30 focus-within:opacity-100'
            ),
        containerClassName
      )}
      data-slot="search-field"
    >
      <Search
        className={cn('pointer-events-none shrink-0 text-(--okvevo-text-tertiary)', boxed ? 'size-4' : 'size-3.5')}
      />
      {leadingContent}
      <input
        aria-label={ariaLabel ?? placeholder}
        className={cn(
          'h-7 min-w-0 max-w-full flex-1 bg-transparent text-[length:13px] text-(--okvevo-text-primary) [field-sizing:content] placeholder:text-(--okvevo-text-tertiary) focus:outline-hidden',
          boxed && 'h-auto w-full flex-1 text-sm leading-5 [field-sizing:initial]',
          inputClassName
        )}
        onChange={event => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={effectivePlaceholder}
        ref={inputRef}
        type="text"
        value={value}
      />
      {trailingAction}
      {loading ? (
        <Loader2 className="pointer-events-none size-3.5 shrink-0 animate-spin text-(--okvevo-text-tertiary)" />
      ) : value ? (
        <Button
          aria-label={t.ui.search.clear}
          className="shrink-0 text-(--okvevo-text-tertiary) hover:bg-(--okvevo-surface-hover) hover:text-(--okvevo-text-primary)"
          onClick={clear}
          size="icon-xs"
          variant="ghost"
        >
          <Codicon name="close" size="0.875rem" />
        </Button>
      ) : null}
    </div>
  )
}
