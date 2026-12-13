import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { displayText } from '@/okvevo/display-text'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = join(here, '..')

describe('P8.7 display sanitizer wired at render (PROMPT §5)', () => {
  it('sanitizer still maps Mac and Windows data-folder samples', () => {
    expect(displayText('/Users/demo/.hermes/config.yaml')).toBe('OkVevo data/config.yaml')
    expect(displayText('C:\\Users\\demo\\AppData\\Local\\hermes\\sessions')).toBe(
      'OkVevo data/sessions'
    )
    expect(displayText('Hermes under ~/.hermes')).toBe('OkVevo under OkVevo data')
  })

  it('paint sites import displayText; copy/approval payloads stay on originals', () => {
    const fallback = readFileSync(join(srcRoot, 'components/assistant-ui/tool/fallback.tsx'), 'utf8')
    expect(fallback).toContain("from '@/okvevo/display-text'")
    expect(fallback).toContain('paintToolText(')
    expect(fallback).toContain('toolCopyPayload(stablePart, view)')
    expect(fallback).toContain('text={copyAction.text}')

    const approval = readFileSync(join(srcRoot, 'components/assistant-ui/tool/approval.tsx'), 'utf8')
    expect(approval).toContain("from '@/okvevo/display-text'")
    expect(approval).toContain('displayText(')
    expect(approval).toContain('sendApproval(request, choice)')

    // AI replies: paths via remarkDisplayPaths composed in soft-breaks override (not whole-source).
    const markdown = readFileSync(join(srcRoot, 'components/assistant-ui/markdown-text.tsx'), 'utf8')

    expect(markdown).not.toContain('displayText(rawText)')
    expect(markdown).toContain("from '@/lib/remark-soft-breaks'")

    const softBreaksOverride = readFileSync(
      join(srcRoot, 'okvevo/overrides/lib/remark-soft-breaks.ts'),
      'utf8'
    )

    expect(softBreaksOverride).toContain('remarkDisplayPaths')
    expect(softBreaksOverride).toContain('@upstream/lib/remark-soft-breaks')

    const notifications = readFileSync(join(srcRoot, 'components/notifications.tsx'), 'utf8')

    expect(notifications).toMatch(/text=\{detail\}/)

    const ansi = readFileSync(join(srcRoot, 'components/assistant-ui/ansi-text.tsx'), 'utf8')
    expect(ansi).toContain('displayText(text)')

    const terminal = readFileSync(join(srcRoot, 'components/chat/terminal-output.tsx'), 'utf8')
    expect(terminal).toContain('displayText(text)')

    const overlays = readFileSync(join(srcRoot, 'components/prompt-overlays.tsx'), 'utf8')
    expect(overlays).toContain('displayText(request.description')
    expect(overlays).toContain('displayText(request.command)')
    expect(overlays).toContain('respondToServerRequest')

    const errors = readFileSync(join(srcRoot, 'lib/user-facing-error.ts'), 'utf8')
    expect(errors).toContain('displayText(')

    const status = readFileSync(
      join(srcRoot, 'app/chat/composer/status-stack/status-row.tsx'),
      'utf8'
    )

    expect(status).toContain('displayToolLabel')
    expect(status).toContain('displayText(item.title)')

    // View-model clamp stays raw (paint layer sanitizes).
    const format = readFileSync(
      join(srcRoot, 'components/assistant-ui/tool/fallback-model/format.ts'),
      'utf8'
    )

    expect(format).not.toContain('displayText')
  })
})
