#!/usr/bin/env node
// WCAG 2.2 AA contrast gate for docs/okvevo/DESIGN-OKVEVO.md.
//
// The design contract lists every foreground/background pair in a fenced
// block tagged `contrast`, one pair per line:
//
//   <foreground> <background> <kind> <label…>
//
// kind: text (4.5:1), large (3:1, ≥24px or ≥18.66px bold), ui (3:1: component
// boundaries, icons, focus indicators against adjacent colours).
// Colours: #rgb, #rrggbb or #rrggbbaa. A translucent foreground is composited
// over its background; backgrounds must be opaque. A line starting with "# "
// (hash then space) is a comment.
//
//   node scripts/okvevo/check_contrast.mjs [path]   exit 1 on any failure
//   node scripts/okvevo/check_contrast.mjs --self-test
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const MIN = { text: 4.5, large: 3, ui: 3 }

function parseHex(value) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(value)

  if (!m) {
    throw new Error(`not a hex colour: ${value}`)
  }

  let hex = m[1]

  if (hex.length === 3) {
    hex = [...hex].map(c => c + c).join('')
  }

  const n = i => parseInt(hex.slice(i, i + 2), 16)

  return { r: n(0), g: n(2), b: n(4), a: hex.length === 8 ? n(6) / 255 : 1 }
}

function composite(fg, bg) {
  const mix = (f, b) => Math.round(f * fg.a + b * (1 - fg.a))

  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a: 1 }
}

function luminance({ r, g, b }) {
  const lin = c => {
    const s = c / 255

    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }

  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

export function contrast(fgHex, bgHex) {
  const bg = parseHex(bgHex)

  if (bg.a !== 1) {
    throw new Error(`background must be opaque: ${bgHex}`)
  }

  const [hi, lo] = [luminance(composite(parseHex(fgHex), bg)), luminance(bg)].sort((x, y) => y - x)

  return (hi + 0.05) / (lo + 0.05)
}

export function parsePairs(markdown) {
  const pairs = []

  for (const block of markdown.matchAll(/^```contrast[^\n]*\n([\s\S]*?)^```/gm)) {
    for (const raw of block[1].split('\n')) {
      const line = raw.trim()

      if (!line || line.startsWith('# ')) {
        continue
      }

      const [fg, bg, kind, ...label] = line.split(/\s+/)

      if (!(kind in MIN)) {
        throw new Error(`unknown kind "${kind}" in: ${line}`)
      }

      pairs.push({ fg, bg, kind, label: label.join(' ') })
    }
  }

  return pairs
}

function selfTest() {
  const near = (a, b) => Math.abs(a - b) < 0.01
  const checks = [
    [contrast('#000', '#fff'), 21],
    [contrast('#fff', '#fff'), 1],
    [contrast('#777777', '#ffffff'), 4.48],
    [contrast('#ffffff80', '#000000'), 5.32],
  ]

  for (const [got, want] of checks) {
    if (!near(got, want)) {
      throw new Error(`self-test: got ${got.toFixed(2)}, want ${want}`)
    }
  }

  const pairs = parsePairs('x\n```contrast\n# comment\n#fff #000 text body\n```\n')

  if (pairs.length !== 1 || pairs[0].label !== 'body') {
    throw new Error('self-test: parsePairs')
  }

  console.log('check_contrast self-test: ok')
}

function main(argv) {
  if (argv.includes('--self-test')) {
    return selfTest()
  }

  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
  const file = resolve(argv[0] ?? `${root}/docs/okvevo/DESIGN-OKVEVO.md`)
  const pairs = parsePairs(readFileSync(file, 'utf8'))

  if (pairs.length === 0) {
    console.error(`check_contrast: no \`contrast\` block in ${file}`)
    process.exit(1)
  }

  let failed = 0

  for (const { fg, bg, kind, label } of pairs) {
    const ratio = contrast(fg, bg)
    const ok = ratio >= MIN[kind]
    failed += ok ? 0 : 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${ratio.toFixed(2).padStart(5)}:1  ≥${MIN[kind]}  ${kind.padEnd(5)}  ${fg} on ${bg}  ${label}`)
  }

  console.log(`${pairs.length - failed}/${pairs.length} pairs pass WCAG 2.2 AA`)
  process.exit(failed ? 1 : 0)
}

main(process.argv.slice(2))
