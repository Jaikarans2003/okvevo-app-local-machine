import { describe, expect, it } from 'vitest'

import { summarizeToolRun, type ToolCallLike } from './run-summary'

describe('run-summary override (G14)', () => {
  it('uses Used N tools · M didn\'t work for multi-tool failure runs', () => {
    const tools: ToolCallLike[] = [
      { toolName: 'mystery_a', result: { ok: false }, isError: true },
      { toolName: 'mystery_b', result: { ok: true } },
      { toolName: 'mystery_c', result: { ok: false }, isError: true }
    ]

    expect(summarizeToolRun(tools, false)).toBe("Used 3 tools · 2 didn't work")
  })
})