/**
 * Display-only text sanitizer (PROMPT §5 / DESIGN §10 / PR103 two-tier).
 *
 * Two helpers:
 * - `displayPaths` — data-folder paths only → "OkVevo data/…" (AI reply prose via remark)
 * - `displayText` — paths, then brand phrases, then standalone Hermes/Nous → OkVevo (app chrome)
 *
 * Paint only — never feed the result to IPC, storage, approval responses, or clipboard-of-original.
 * Keep `@hermes`. Never emit "OkVevo Research" (phrase-replace Nous Research before \bNous\b).
 *
 * Brand words apply only when standalone — not inside hosts, repo paths, filenames, or env ids.
 */

import { capitalize } from '@/lib/text'

export const OKVEVO_DATA_LABEL = 'OkVevo data'

export interface DisplayTextOptions {
  /** Absolute HERMES_HOME from the running process (Mac or Windows). */
  dataHome?: null | string
}

/**
 * Platform default data-folder roots + optional trailing path.
 * Sources: `hermes_constants._platform_default_hermes_home` (POSIX `~/.hermes`,
 * Windows `%LOCALAPPDATA%\hermes`). Also matches `C:\Users\…\.hermes` because
 * HERMES_HOME overrides and e2e fixtures use that spelling on Windows.
 */
const DATA_ROOT_WITH_SUFFIX =
  /(~\/\.hermes|(?:\/Users\/[^/\s'"`]+|\/home\/[^/\s'"`]+)\/\.hermes|[A-Za-z]:[\\/]Users[\\/][^\\/\s'"`]+[\\/]\.hermes|%LOCALAPPDATA%[\\/]hermes|[A-Za-z]:[\\/]Users[\\/][^\\/\s'"`]+[\\/]AppData[\\/]Local[\\/]hermes)((?:[\\/][^\s'"`]*)?)/gi

/** Bare or path-segment `.hermes` left after rooted matches (e.g. "under .hermes", `…/checkout/.hermes`). */
const BARE_DOT_HERMES = /(^|[\\/\s'"`])\.hermes(?=$|[\\/\s'"`])/gi

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeDataHome(raw: string): string {
  return raw.replace(/\\/g, '/').replace(/\/+$/, '')
}

function withDataLabel(suffix: string): string {
  const clean = suffix.replace(/\\/g, '/')

  if (!clean || clean === '/') {
    return OKVEVO_DATA_LABEL
  }

  return `${OKVEVO_DATA_LABEL}${clean.startsWith('/') ? clean : `/${clean}`}`
}

/** Data-folder paths only. Used for AI reply prose (remark) — never brand words. */
export function displayPaths(raw: null | string | undefined, options: DisplayTextOptions = {}): string {
  if (raw == null || raw === '') {
    return ''
  }

  let out = raw

  if (options.dataHome) {
    const home = normalizeDataHome(options.dataHome)

    if (home) {
      const flexible = escapeRegExp(home).replaceAll('/', '[\\\\/]')
      const re = new RegExp(`${flexible}((?:[\\\\/][^\\s'\`"]*)?)`, 'gi')

      out = out.replace(re, (_full, suffix: string) => withDataLabel(suffix || ''))
    }
  }

  out = out.replace(DATA_ROOT_WITH_SUFFIX, (_full, _root: string, suffix: string) =>
    withDataLabel(suffix || '')
  )

  return out.replace(BARE_DOT_HERMES, `$1${OKVEVO_DATA_LABEL}`)
}

function replaceBrand(text: string): string {
  // Phrases before standalone words so "Nous Research" never becomes "OkVevo Research".
  // "Hermes Agent" / "hermes-agent" → "OkVevo agent" (product agent name; never collapse to bare OkVevo).
  // Media vendors (fal / Higgsfield) never appear in public chrome; model makers (Google, …) stay.
  return text
    .replace(/\bHermes Agent\b/gi, 'OkVevo agent')
    // Bare slug only — not inside URLs/paths (`…/hermes-agent`, `github.com/…`).
    .replace(/(?<![/@.\w])hermes-agent\b/gi, 'OkVevo agent')
    .replace(/\bNous Research\b/gi, 'OkVevo')
    // Keep wire handle `@hermes`, path segments (`bin/hermes`), repo slugs in URLs, hosts.
    .replace(/(?<!@)(?<![/.\\-])\bHermes\b(?!-)/g, 'OkVevo')
    .replace(/(?<!@)(?<![/.\\-])\bNous\b(?!Research)/g, 'OkVevo')
    .replace(/\bfal\.ai\b/gi, 'OkVevo')
    .replace(/\bHiggsfield\b/gi, 'OkVevo')
    // Endpoint ids like fal-ai/flux-2 → flux-2 (drop vendor prefix only).
    .replace(/\bfal-ai\//gi, '')
    .replace(/(?<![.@/\w])\bfal\b(?![\w.-])/gi, 'OkVevo')
}

/**
 * Friendly label for an internal tool id.
 * Matches fallback-model `titleForTool`: strip browser_/web_ prefix, Title Case.
 */
export function displayToolLabel(toolName: string): string {
  const normalized = toolName.replace(/^browser_/, '').replace(/^web_/, '')

  return normalized.split('_').filter(Boolean).map(capitalize).join(' ') || toolName
}

/** Sanitize free text for chrome: data paths + brand phrases + standalone brand words. */
export function displayText(raw: null | string | undefined, options: DisplayTextOptions = {}): string {
  if (raw == null || raw === '') {
    return ''
  }

  return replaceBrand(displayPaths(raw, options))
}