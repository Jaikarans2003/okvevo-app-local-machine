import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const gifPath = join(here, '../../../../brand/assets/apps/desktop/public/okvevo-intro.gif')

describe('okvevo-intro.gif (Layout v2 play-once)', () => {
  it('has no NETSCAPE loop block and totals ≤5000 ms', () => {
    const data = readFileSync(gifPath)

    expect(data.includes(Buffer.from('NETSCAPE2.0'))).toBe(false)

    // Sum Graphic Control Extension delays (centiseconds). Missing delay → 100 ms.
    let totalMs = 0
    let i = 0

    while (i < data.length - 3) {
      if (data[i] === 0x21 && data[i + 1] === 0xf9 && data[i + 2] === 0x04) {
        const delayCs = data[i + 4] | (data[i + 5] << 8)
        totalMs += delayCs === 0 ? 100 : delayCs * 10
        i += 8

        continue
      }

      i += 1
    }

    expect(totalMs).toBeGreaterThan(0)
    expect(totalMs).toBeLessThanOrEqual(5000)
  })
})
