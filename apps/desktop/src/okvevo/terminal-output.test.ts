import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { ansiColorClass } from '@/lib/ansi'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P8.5 Terminal output + ANSI (Addendum 3)', () => {
  it('okvevo.css themes terminal-output, transcript, and ANSI palette', () => {
    const css = readFileSync(join(here, 'okvevo.css'), 'utf8')
    expect(css).toContain("[data-slot='terminal-output']")
    expect(css).toContain("[data-slot='terminal-transcript']")
    expect(css).toContain("[data-slot='ansi-text']")
    expect(css).toContain('.ansi-fg-red')
    expect(css).toContain('.ansi-fg-green')
    expect(css).toContain('var(--okvevo-type-mono)')
    expect(css).toContain('var(--okvevo-surface-sunken)')
    expect(css).toContain('var(--okvevo-state-danger)')
    expect(css).toContain('var(--okvevo-state-success)')
  })

  it('TerminalOutput and AnsiText expose slots; ansi classes are OkVevo not Tailwind', () => {
    const terminal = readFileSync(join(srcRoot, 'components/chat/terminal-output.tsx'), 'utf8')
    expect(terminal).toContain('data-slot="terminal-output"')
    expect(terminal).toContain('displayText(text)')
    expect(terminal).toContain('{painted}')

    const ansiText = readFileSync(join(srcRoot, 'components/assistant-ui/ansi-text.tsx'), 'utf8')
    expect(ansiText).toContain('data-slot="ansi-text"')
    expect(ansiText).toContain('ansiColorClass')

    const ansi = readFileSync(join(srcRoot, 'lib/ansi.ts'), 'utf8')
    expect(ansi).toContain('ansi-fg-red')
    expect(ansi).not.toContain('text-emerald-700')
    expect(ansi).not.toContain('text-red-700')
    expect(ansiColorClass('red')).toBe('ansi-fg-red')
    expect(ansiColorClass('bright-green')).toBe('ansi-fg-bright-green')

    const fallback = readFileSync(join(srcRoot, 'components/assistant-ui/tool/fallback.tsx'), 'utf8')
    expect(fallback).toContain('data-slot="terminal-transcript"')
    expect(fallback).toContain('AnsiText')
  })
})
