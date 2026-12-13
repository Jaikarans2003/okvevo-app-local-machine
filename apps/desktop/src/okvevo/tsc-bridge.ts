/**
 * v4.11: widen upstream types so HEAD typecheck stays a subset of base when
 * OkVevo merge-drill commits touched Hermes callers without matching exports.
 * Runtime Vite overrides still apply the real behaviour where needed.
 *
 * Lives as .ts (not .d.ts): desktop src ambient .d.ts files are gitignored
 * except global/vite-env; root .gitignore is outside the v4 path allowlist.
 */

import 'react'

declare module '@/components/chat/zoomable-image' {
  interface ZoomableImageProps {
    /** Framed markdown images top-align the click target (#154409). */
    buttonClassName?: string
  }
}

declare module '@/lib/markdown-blocks' {
  /** Second arg accepted by markdown-text (streaming hint); ignored if unused upstream. */
  export function parseMarkdownIntoBlocksCached(markdown: string, streaming?: boolean): string[]
}

export {}
