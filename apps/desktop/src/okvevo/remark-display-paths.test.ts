import { describe, expect, it } from 'vitest'

import { type MdastNode, remarkDisplayPaths } from './remark-display-paths'

function run(tree: MdastNode): MdastNode {
  remarkDisplayPaths()(tree)

  return tree
}

describe('remarkDisplayPaths', () => {
  it('paints paths in prose text nodes', () => {
    const tree: MdastNode = {
      type: 'root',
      children: [
        {
          type: 'paragraph',
          children: [{ type: 'text', value: 'Wrote /Users/demo/.hermes/plans/x.md today' }]
        }
      ]
    }

    run(tree)
    expect(tree.children?.[0]?.children?.[0]?.value).toBe('Wrote OkVevo data/plans/x.md today')
  })

  it('skips link, inlineCode, code, and html subtrees', () => {
    const tree: MdastNode = {
      type: 'root',
      children: [
        {
          type: 'paragraph',
          children: [
            {
              type: 'link',
              children: [{ type: 'text', value: '/Users/demo/.hermes/a.md' }]
            },
            { type: 'inlineCode', value: '~/.hermes/config.yaml' },
            { type: 'code', value: 'cat ~/.hermes/x' },
            { type: 'html', value: '<!-- ~/.hermes -->' },
            { type: 'text', value: ' and ~/.hermes/ok.md' }
          ]
        }
      ]
    }

    run(tree)
    const kids = tree.children?.[0]?.children ?? []
    expect(kids[0]?.children?.[0]?.value).toBe('/Users/demo/.hermes/a.md')
    expect(kids[1]?.value).toBe('~/.hermes/config.yaml')
    expect(kids[2]?.value).toBe('cat ~/.hermes/x')
    expect(kids[3]?.value).toBe('<!-- ~/.hermes -->')
    expect(kids[4]?.value).toBe(' and OkVevo data/ok.md')
  })

  it('does not brand Hermes words in prose', () => {
    const tree: MdastNode = {
      type: 'root',
      children: [
        {
          type: 'paragraph',
          children: [{ type: 'text', value: 'Compare Hermes and Gucci bags' }]
        }
      ]
    }

    run(tree)
    expect(tree.children?.[0]?.children?.[0]?.value).toBe('Compare Hermes and Gucci bags')
  })
})
