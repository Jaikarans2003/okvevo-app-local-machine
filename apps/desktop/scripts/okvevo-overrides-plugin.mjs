/**
 * Vite plugin: shadow `src/<path>` with `src/okvevo/overrides/<path>` when present.
 * `@upstream/<path>` resolves to the untouched `src/<path>` (no swap).
 * Disabled when `process.env.VITEST` is set so upstream unit tests see originals.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const CUSTOM_KEY = 'okvevo-overrides'
const UPSTREAM_PREFIX = '@upstream/'

/**
 * @param {string} id
 * @returns {{ file: string, query: string }}
 */
export function splitIdQuery(id) {
  const q = id.indexOf('?')
  if (q === -1) return { file: id, query: '' }
  return { file: id.slice(0, q), query: id.slice(q) }
}

/**
 * @param {string} resolvedFile absolute path without query
 * @param {{ srcRoot: string, overridesRoot: string, exists?: (p: string) => boolean }} opts
 * @returns {string | null} absolute override path, or null if no swap
 */
export function overridePathForResolved(resolvedFile, opts) {
  const { srcRoot, overridesRoot, exists = fs.existsSync } = opts
  const file = path.normalize(resolvedFile)
  const root = path.normalize(srcRoot)
  const overrides = path.normalize(overridesRoot)

  if (file === overrides || file.startsWith(overrides + path.sep)) return null

  const rel = path.relative(root, file)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null

  const candidate = path.join(overrides, rel)
  if (!exists(candidate)) return null
  return candidate
}

/**
 * @param {{ srcRoot?: string, overridesRoot?: string, env?: NodeJS.ProcessEnv }} [opts]
 * @returns {import('vite').Plugin}
 */
export function okvevoOverridesPlugin(opts = {}) {
  const env = opts.env ?? process.env
  const srcRoot = path.normalize(
    opts.srcRoot ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src')
  )
  const overridesRoot = path.normalize(opts.overridesRoot ?? path.join(srcRoot, 'okvevo', 'overrides'))

  if (env.VITEST) {
    return { name: 'okvevo:overrides', enforce: 'pre' }
  }

  return {
    name: 'okvevo:overrides',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (options?.custom?.[CUSTOM_KEY]?.pass) return null

      const pass = { custom: { ...(options?.custom ?? {}), [CUSTOM_KEY]: { pass: true } } }

      if (source.startsWith(UPSTREAM_PREFIX)) {
        const rest = source.slice(UPSTREAM_PREFIX.length)
        return this.resolve(`@/${rest}`, importer, { skipSelf: true, ...pass })
      }

      const resolved = await this.resolve(source, importer, { skipSelf: true, ...pass })
      if (!resolved?.id) return null

      const { file, query } = splitIdQuery(resolved.id)
      const overrideFile = overridePathForResolved(file, { srcRoot, overridesRoot })
      if (!overrideFile) return null

      return overrideFile + query
    }
  }
}
