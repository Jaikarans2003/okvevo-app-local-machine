import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { displayText, displayToolLabel } from '@/okvevo/display-text'

const here = dirname(fileURLToPath(import.meta.url))
const desktopRoot = join(here, '../..')
const srcRoot = join(here, '..')

describe('P8.9 Verify — sanitizer + approval payload round-trip', () => {
  it('sanitizer still maps Mac/Windows data folders, tools, and brand words', () => {
    expect(displayText('/Users/demo/.hermes/config.yaml')).toBe('OkVevo data/config.yaml')
    expect(displayText('C:\\Users\\demo\\AppData\\Local\\hermes\\sessions')).toBe(
      'OkVevo data/sessions'
    )
    expect(displayText("C:\\Users\\demo\\.hermes\\plans\\x.md")).toBe('OkVevo data/plans/x.md')
    expect(displayToolLabel('web_search')).toBe('Search')
    expect(displayText('Hermes Agent · Nous')).toBe('OkVevo agent · OkVevo')
    expect(displayText('ping @hermes')).toBe('ping @hermes')
  })

  it('approval paint uses displayText; respond path keeps raw request + choice only', () => {
    const approval = readFileSync(join(srcRoot, 'components/assistant-ui/tool/approval.tsx'), 'utf8')
    const prompts = readFileSync(join(srcRoot, 'store/prompts.ts'), 'utf8')
    const answerFn = prompts.slice(prompts.indexOf('export async function answerApproval'))

    expect(approval).toContain('displayText(descriptionTrimmed')
    expect(approval).toContain('displayText(commandTrimmed)')
    expect(approval).toContain('Paint-only: respond()/IPC still use request.command')
    expect(approval).toContain('sendApproval(request, choice)')
    expect(approval).toContain('answerApproval(gateway, request, choice)')
    expect(approval).not.toMatch(/answerApproval\([^)]*displayText/)
    expect(approval).not.toMatch(/sendApproval\([^)]*displayText/)

    expect(answerFn).toContain("'approval.respond'")
    expect(answerFn).toContain('choice,')
    expect(answerFn).toContain('request_id: request.requestId')
    expect(answerFn).toContain('session_id: request.sessionId')
    expect(answerFn).not.toContain('command:')
    expect(answerFn).not.toContain('description:')
    expect(answerFn).not.toContain('displayText')
  })

  it('existing e2e approval specs still assert click → one respond payload', () => {
    const group = readFileSync(join(desktopRoot, 'e2e/group-approval-click-submits.spec.ts'), 'utf8')

    const interactive = readFileSync(
      join(desktopRoot, 'e2e/core/interactive-prompts.spec.ts'),
      'utf8'
    )

    expect(group).toContain("frame.method === 'approval.respond'")
    expect(group).toContain('__approvalResponds')
    expect(group).toContain("toContain('once')")
    expect(interactive).toContain('clarify and approval prompts round-trip exactly once')
    expect(interactive).toContain('[data-approval-run]')
    expect(interactive).toContain('[data-approval-deny]')
  })
})
