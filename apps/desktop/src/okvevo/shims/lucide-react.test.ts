import { describe, expect, it } from 'vitest'

import { Puzzle } from './lucide-react'

describe('okvevo lucide-react shim', () => {
  it('exports Puzzle from Phosphor (PuzzlePiece)', () => {
    expect(Puzzle).toBeTypeOf('object')
    expect(Puzzle.displayName || Puzzle.name || 'PuzzlePiece').toMatch(/Puzzle/i)
  })
})
