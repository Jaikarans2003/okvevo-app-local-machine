import { describe, expect, it } from 'vitest'

import {
  encodeObaShape,
  materialForName,
  OBA_COLOR_HEX,
  OBA_SHAPE_IDS,
  parseObaShape
} from './oba-face'

describe('oba-face v4 (G9)', () => {
  it('ships 23 catalog shapes', () => {
    expect(OBA_SHAPE_IDS.length).toBe(23)
  })

  it('round-trips 3-part (fluffy) and 4-part materials', () => {
    const three = encodeObaShape('mug', '#ff6d1f')
    expect(three).toBe('oba:mug:#ff6d1f')
    expect(parseObaShape(three, 'bot')).toEqual({
      shapeId: 'mug',
      color: '#ff6d1f',
      material: 'fluffy'
    })

    const four = encodeObaShape('mug', '#ff6d1f', 'glass')
    expect(parseObaShape(four, 'bot')).toEqual({
      shapeId: 'mug',
      color: '#ff6d1f',
      material: 'glass'
    })
  })

  it('maps material names to library objects', () => {
    expect(materialForName('flat')).toBe('flat')
    expect(materialForName('fluffy')).toBeTruthy()
    expect(materialForName('glass')).toBeTruthy()
  })

  it('keeps nine F6 palette entries', () => {
    expect(OBA_COLOR_HEX).toHaveLength(9)
  })
})