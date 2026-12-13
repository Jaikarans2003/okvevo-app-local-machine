/**
 * Remark plugin: paint data-folder paths in prose text nodes via `displayPaths`.
 * Skips link / linkReference / inlineCode / code / html (and descendants).
 */

import { displayPaths } from '@/okvevo/display-text'

export interface MdastNode {
  children?: MdastNode[]
  type: string
  value?: string
}

const SKIP_TYPES = new Set(['link', 'linkReference', 'inlineCode', 'code', 'html'])

/** mdast walk — mutate `text` values with displayPaths outside skipped subtrees. */
export function remarkDisplayPaths() {
  return (tree: MdastNode) => {
    const visit = (node: MdastNode, skip: boolean) => {
      if (SKIP_TYPES.has(node.type)) {
        skip = true
      }

      if (!skip && node.type === 'text' && typeof node.value === 'string' && node.value.length > 0) {
        node.value = displayPaths(node.value)
      }

      if (!node.children) {
        return
      }

      for (const child of node.children) {
        visit(child, skip)
      }
    }

    visit(tree, false)
  }
}
