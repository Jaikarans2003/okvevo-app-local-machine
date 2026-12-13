import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const src = readFileSync(join(here, 'codicon.tsx'), 'utf8')

describe('okvevo overrides/components/ui/codicon', () => {
  it('maps codicons to Phosphor and never emits the codicon font class', () => {
    expect(src).toContain('@phosphor-icons/react')
    expect(src).toContain('CODICON_TO_PHOSPHOR')
    expect(src).not.toMatch(/className=\{cn\('codicon'/)
    expect(src).not.toContain('codicon-${name}')
    expect(src).not.toContain('@vscode/codicons')
  })
})
