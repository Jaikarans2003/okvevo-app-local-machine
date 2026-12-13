/**
 * Compose upstream soft-breaks with OkVevo `remarkDisplayPaths` (paths-only in prose).
 * Re-exports the soft-breaks helper so callers still get the same named export.
 */
import {
  type MdastNode,
  remarkSoftBreaks as upstreamRemarkSoftBreaks
} from '@upstream/lib/remark-soft-breaks'

import { remarkDisplayPaths } from '@/okvevo/remark-display-paths'

export type { MdastNode }

/** Soft-breaks first, then path paint — same plugin slot markdown-text already uses. */
export function remarkSoftBreaks() {
  const softBreaks = upstreamRemarkSoftBreaks()
  const displayPathsPlugin = remarkDisplayPaths()

  return (tree: MdastNode) => {
    softBreaks(tree)
    displayPathsPlugin(tree)
  }
}
