import { describe, expect, it } from 'vitest'

import {
  encodeObaShape,
  isDefaultProductBot,
  isObaShape,
  OBA_SHAPE_IDS,
  obaStillSvg,
  parseObaShape,
  randomObaShape
} from './oba-face'

describe('oba-face (F10)', () => {
  it('round-trips oba encoding', () => {
    const encoded = encodeObaShape('mug', '#ff6d1f')
    expect(encoded).toBe('oba:mug:#ff6d1f')
    expect(isObaShape(encoded)).toBe(true)
    expect(parseObaShape(encoded, 'x')).toEqual({ shapeId: 'mug', color: '#ff6d1f', material: 'fluffy' })
  })

  it('legacy shapes hash to a catalog id', () => {
    const a = parseObaShape('blobatar:1', 'bot-alpha')
    const b = parseObaShape(null, 'bot-alpha')
    expect(a.shapeId).toBe(b.shapeId)
    expect(OBA_SHAPE_IDS.includes(a.shapeId)).toBe(true)
  })

  it('default product bot is always fluffy + brand orange', () => {
    expect(isDefaultProductBot('default')).toBe(true)
    expect(isDefaultProductBot('OkVevo agent')).toBe(true)
    expect(isDefaultProductBot('Senior Developer')).toBe(false)
    expect(parseObaShape(null, 'default')).toEqual({
      shapeId: 'chat',
      color: '#ff6d1f',
      material: 'fluffy'
    })
    expect(parseObaShape('oba:mug:#2c5a55:glass', 'default')).toEqual({
      shapeId: 'mug',
      color: '#ff6d1f',
      material: 'fluffy'
    })
    expect(parseObaShape('squircle', 'OkVevo agent')).toEqual({
      shapeId: 'chat',
      color: '#ff6d1f',
      material: 'fluffy'
    })
  })

  it('still svg renders for every catalog shape', () => {
    for (const id of OBA_SHAPE_IDS) {
      const svg = obaStillSvg(id, '#ff6d1f', 36)
      expect(svg, id).toContain('<svg')
    }
  })

  it('randomize returns oba wire shape', () => {
    expect(isObaShape(randomObaShape())).toBe(true)
  })
})
