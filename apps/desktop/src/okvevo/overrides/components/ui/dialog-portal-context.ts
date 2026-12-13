import * as React from 'react'

/**
 * OkVevo shadow of `components/ui/dialog-portal-context.ts`.
 * Same Context identity for every Vite-resolved importer (Dialog + Select).
 */
export const DialogPortalContainerContext = React.createContext<HTMLElement | null>(null)

export function usePopoverPortalContainer(explicit?: HTMLElement | null): HTMLElement | undefined {
  const fromDialog = React.useContext(DialogPortalContainerContext)

  return explicit ?? fromDialog ?? undefined
}
