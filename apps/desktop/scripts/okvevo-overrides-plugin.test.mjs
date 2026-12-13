import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, test } from 'vitest'

import {
  okvevoOverridesPlugin,
  overridePathForResolved,
  splitIdQuery
} from './okvevo-overrides-plugin.mjs'

/** @type {string[]} */
const tmpRoots = []

afterEach(() => {
  while (tmpRoots.length) {
    fs.rmSync(tmpRoots.pop(), { recursive: true, force: true })
  }
})

function makeTree() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'okvevo-overrides-'))
  tmpRoots.push(root)
  const srcRoot = path.join(root, 'src')
  const overridesRoot = path.join(srcRoot, 'okvevo', 'overrides')
  fs.mkdirSync(path.join(srcRoot, 'components'), { recursive: true })
  fs.mkdirSync(path.join(overridesRoot, 'components'), { recursive: true })
  fs.writeFileSync(path.join(srcRoot, 'components', 'button.tsx'), 'export const Button = "up"\n')
  fs.writeFileSync(path.join(overridesRoot, 'components', 'button.tsx'), 'export const Button = "ov"\n')
  fs.writeFileSync(path.join(srcRoot, 'components', 'plain.tsx'), 'export const Plain = 1\n')
  return { srcRoot, overridesRoot }
}

test('splitIdQuery keeps vite query suffixes', () => {
  assert.deepEqual(splitIdQuery('/a/b.tsx'), { file: '/a/b.tsx', query: '' })
  assert.deepEqual(splitIdQuery('/a/b.tsx?v=1'), { file: '/a/b.tsx', query: '?v=1' })
})

test('overridePathForResolved swaps only when the mirror file exists', () => {
  const { srcRoot, overridesRoot } = makeTree()
  const hit = overridePathForResolved(path.join(srcRoot, 'components', 'button.tsx'), {
    srcRoot,
    overridesRoot
  })
  assert.equal(hit, path.join(overridesRoot, 'components', 'button.tsx'))

  const miss = overridePathForResolved(path.join(srcRoot, 'components', 'plain.tsx'), {
    srcRoot,
    overridesRoot
  })
  assert.equal(miss, null)
})

test('overridePathForResolved never remaps files already under overrides/', () => {
  const { srcRoot, overridesRoot } = makeTree()
  assert.equal(
    overridePathForResolved(path.join(overridesRoot, 'components', 'button.tsx'), {
      srcRoot,
      overridesRoot
    }),
    null
  )
})

test('VITEST skips resolveId so unit tests see upstream modules', () => {
  const plugin = okvevoOverridesPlugin({ env: { VITEST: '1' } })
  assert.equal(plugin.name, 'okvevo:overrides')
  assert.equal(plugin.enforce, 'pre')
  assert.equal('resolveId' in plugin, false)
})

test('resolveId maps src hits to overrides and honours @upstream/', async () => {
  const { srcRoot, overridesRoot } = makeTree()
  const plugin = okvevoOverridesPlugin({
    srcRoot,
    overridesRoot,
    env: {}
  })
  assert.equal(typeof plugin.resolveId, 'function')

  const upstreamFile = path.join(srcRoot, 'components', 'button.tsx')
  const overrideFile = path.join(overridesRoot, 'components', 'button.tsx')

  const ctx = {
    async resolve(source, _importer, options) {
      if (options?.custom?.['okvevo-overrides']?.pass && source === '@/components/button') {
        return { id: upstreamFile }
      }
      if (options?.custom?.['okvevo-overrides']?.pass && source === './button') {
        return { id: upstreamFile }
      }
      if (options?.custom?.['okvevo-overrides']?.pass && source === '@/components/plain') {
        return { id: path.join(srcRoot, 'components', 'plain.tsx') }
      }
      return null
    }
  }

  const swapped = await plugin.resolveId.call(ctx, '@/components/button', '/importer.tsx', {})
  assert.equal(swapped, overrideFile)

  const untouched = await plugin.resolveId.call(ctx, '@/components/plain', '/importer.tsx', {})
  assert.equal(untouched, null)

  const viaUpstream = await plugin.resolveId.call(ctx, '@upstream/components/button', '/ov.tsx', {})
  assert.equal(viaUpstream.id, upstreamFile)
})
