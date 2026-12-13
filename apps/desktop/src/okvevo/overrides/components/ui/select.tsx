/**
 * OkVevo shadow of `components/ui/select.tsx`.
 * Menu chrome inlined (P5.2 owns shared menu.ts); Radix Select is headless.
 */
import { Select as SelectPrimitive } from 'radix-ui'
import * as React from 'react'

import { Codicon } from '@/components/ui/codicon'
import { cn } from '@/lib/utils'

import { type ControlVariantProps, controlVariants } from './control'
import { usePopoverPortalContainer } from './dialog-portal-context'

const menuSurfaceClass =
  'dt-portal-scrollbar rounded-[length:var(--okvevo-radius-lg)] border border-(--okvevo-line-subtle) bg-(--okvevo-surface-overlay) p-1 text-[length:13px] text-(--okvevo-text-primary) shadow-[var(--okvevo-shadow-overlay)]'

const menuMotionClass =
  'data-[side=bottom]:slide-in-from-top-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1 data-[side=top]:slide-in-from-bottom-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 origin-(--radix-select-content-transform-origin)'

const menuItemClass =
  "relative flex cursor-pointer items-center gap-2 rounded-[length:var(--okvevo-radius-sm)] px-2 py-1 text-[length:13px] focus-visible:outline-hidden select-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5"

const menuItemFocusClass =
  'focus:bg-(--okvevo-surface-hover) focus:text-(--okvevo-text-primary)'

const menuLabelClass = 'px-2 py-1 text-xs font-medium text-(--okvevo-text-tertiary)'

function Select({ ...props }: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

function SelectTrigger({
  className,
  children,
  size,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & ControlVariantProps) {
  return (
    <SelectPrimitive.Trigger
      className={cn(
        controlVariants({ size }),
        'flex items-center justify-between gap-2 whitespace-nowrap data-placeholder:text-(--okvevo-text-tertiary) [&_svg]:pointer-events-none [&_svg]:shrink-0',
        className
      )}
      data-slot="select-trigger"
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <Codicon className="opacity-60" name="chevron-down" size="1rem" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

function SelectValue({ ...props }: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />
}

function SelectContent({
  className,
  children,
  collisionPadding = 8,
  position = 'popper',
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  const container = usePopoverPortalContainer()

  return (
    <SelectPrimitive.Portal container={container}>
      <SelectPrimitive.Content
        className={cn(
          menuSurfaceClass,
          menuMotionClass,
          'relative z-(--z-modal-popover) max-h-72 min-w-36 overflow-hidden p-0',
          position === 'popper' &&
            'max-h-[min(18rem,var(--radix-select-content-available-height))]',
          className
        )}
        collisionPadding={position === 'popper' ? collisionPadding : undefined}
        data-slot="select-content"
        position={position}
        sideOffset={position === 'popper' ? sideOffset : undefined}
        {...props}
      >
        <SelectPrimitive.Viewport
          className={cn(
            'dt-portal-scrollbar p-1',
            position === 'popper' && 'w-full min-w-(--radix-select-trigger-width)'
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

function SelectGroup({ ...props }: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />
}

function SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return <SelectPrimitive.Label className={cn(menuLabelClass, className)} data-slot="select-label" {...props} />
}

function SelectItem({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      className={cn(
        menuItemClass,
        menuItemFocusClass,
        'w-full pr-7 data-disabled:pointer-events-none data-disabled:cursor-default data-disabled:opacity-50',
        className
      )}
      data-slot="select-item"
      {...props}
    >
      <span className="absolute right-2 flex size-3.5 items-center justify-center text-(--okvevo-text-primary)">
        <SelectPrimitive.ItemIndicator>
          <Codicon name="check" size="0.75rem" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      className={cn('-mx-1 my-1 h-px bg-(--okvevo-line-subtle)', className)}
      data-slot="select-separator"
      {...props}
    />
  )
}

export { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue }
