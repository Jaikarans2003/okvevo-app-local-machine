/**
 * OkVevo desktop settings lockdown — which controls stay visible, and the
 * values forced on every launch so a leftover localStorage/config.yaml
 * cannot keep a hidden pref off-default.
 */

import type { TranslucencyBook, TranslucencyValues } from '@hermes/shared/translucency'

import { setTerminalTakeover } from '@/app/right-sidebar/store'
import { setTerminalFontFamilyFromConfig } from '@/app/right-sidebar/terminal/terminal-font'
import { $layoutEditMode } from '@/components/pane-shell/edit-mode'
import { hasDeclaredDefaultTree, resetLayoutTree } from '@/components/pane-shell/tree/store'
import { DEFAULT_LOCALE, localeConfigValue, normalizeLocale } from '@/i18n/languages'
import { isByokChromeVisible } from '@/lib/build-channel'
import { IS_MAC } from '@/lib/keybinds/combo'
import { isWindowsPlatform } from '@/lib/platform'
import { setBackdrop } from '@/store/backdrop'
import { setComposerPopoutGesturesEnabled } from '@/store/composer-popout'
import { setDisableF12 } from '@/store/disable-f12'
import { setEmbedMode } from '@/store/embed-consent'
import { setIntroSplash } from '@/store/intro-splash'
import { setBinding } from '@/store/keybinds'
import { $okvevoLayoutLock, setFileBrowserOpen } from '@/store/layout'
import { $petInfo, setPetInfo } from '@/store/pet'
import { $petGallery } from '@/store/pet-gallery'
import { setReactionsEnabled } from '@/store/reactions-enabled'
import { setReasoningCollapsedByDefault } from '@/store/reasoning-disclosure'
import { $statusbarHiddenIds, $statusbarVisible } from '@/store/statusbar-prefs'
import { setTipsEnabled } from '@/store/tips'
import { setTitlebarAppActionsSide } from '@/store/titlebar-app-actions'
import { setToursEnabled } from '@/store/tours'
import { $translucencyBook, GLASS_SUPPORTED } from '@/store/translucency'
import { setVibeHeartsEnabled } from '@/store/vibe-hearts-enabled'
import { LOCKED_ZOOM_PERCENT, setZoomPercent } from '@/store/zoom'

import { SECTIONS } from './constants'
import type { SettingsView } from './types'

export { isByokChromeVisible }

export const HIDDEN_CONFIG_KEYS = new Set([
  'desktop.repo_scan_roots',
  'desktop.repo_scan_exclude_paths',
  'terminal.persistent_shell',
  'terminal.env_passthrough',
  'file_read_max_chars',
  'approvals.mcp_reload_confirm',
  'security.allow_private_urls',
  'browser.allow_private_urls',
  'browser.auto_local_for_private_urls'
])

export const HIDDEN_APPEARANCE_SETTING_IDS = new Set([
  'appearance.backdrop',
  'appearance.embeds',
  'appearance.intro-splash',
  'appearance.translucency'
])

export const PUBLIC_HIDDEN_CONFIG_SECTION_IDS = new Set([
  'appearance',
  'chat',
  'memory',
  'model',
  'workspace'
])

export const PUBLIC_FALLBACK_SETTINGS_VIEW = 'billing' as const

export const PUBLIC_HIDDEN_SETTINGS_VIEWS = new Set<SettingsView>([
  'connections',
  'gateway',
  'keybinds',
  'keys',
  'plugins',
  'providers',
  'web-access'
])

/** Tools & Keys env rows hidden on public (filter keys, not the whole tab). */
export const PUBLIC_HIDDEN_TOOL_ENV_KEYS = new Set(['FAL_KEY', 'TAVILY_API_KEY'])

/**
 * Public Capabilities provider rows — fail-closed allowlist keyed by backend
 * `provider.name`. Unknown toolsets and new upstream rows stay hidden.
 * Image/video: no provider rows; the panel renders `OkvevoMediaModelPicker`.
 */
export const PUBLIC_TOOL_PROVIDER_ALLOWLIST: Readonly<Record<string, ReadonlySet<string>>> = {
  browser: new Set(['Local Browser']),
  web: new Set([
    'OkVevo',
    'DuckDuckGo (ddgs)',
    'Exa · Free (keyless)',
    'Keenable · Free (keyless)'
  ]),
  image_gen: new Set(),
  video_gen: new Set(),
  tts: new Set(['Microsoft Edge TTS']),
  stt: new Set(['Local Whisper'])
}

/** True when a provider row must not appear on public builds. */
export function isPublicHiddenToolProvider(toolset: string, name: string): boolean {
  if (isByokChromeVisible()) {
    return false
  }

  const allowed = PUBLIC_TOOL_PROVIDER_ALLOWLIST[toolset]

  if (allowed === undefined) {
    return true
  }

  return !allowed.has(name)
}

/** Public-visible providers for a toolset (identity on internal builds). */
export function filterPublicToolProviders<T extends { name: string }>(toolset: string, providers: T[]): T[] {
  if (isByokChromeVisible()) {
    return providers
  }

  return providers.filter(provider => !isPublicHiddenToolProvider(toolset, provider.name))
}

const PUBLIC_VISIBLE_VOICE_KEYS = new Set(['tts.edge.voice', 'voice.max_recording_seconds'])

const PUBLIC_HIDDEN_ADVANCED_KEYS = SECTIONS.find(section => section.id === 'advanced')?.keys ?? []

const PUBLIC_HIDDEN_VOICE_KEYS = (SECTIONS.find(section => section.id === 'voice')?.keys ?? []).filter(
  key => !PUBLIC_VISIBLE_VOICE_KEYS.has(key)
)

const LOCKED_VOICE_SHORTCUT = IS_MAC ? 'ctrl+b' : 'ctrl+space'

export const PUBLIC_HIDDEN_CONFIG_KEYS = new Set([
  'command_allowlist',
  'security.redact_secrets',
  'voice.record_key',
  ...PUBLIC_HIDDEN_ADVANCED_KEYS,
  ...PUBLIC_HIDDEN_VOICE_KEYS
])

export const PUBLIC_HIDDEN_APPEARANCE_SETTING_IDS = new Set([
  'appearance.intro',
  'appearance.language',
  'appearance.session-density',
  'appearance.tab-strip',
  // Raw commands/stdout (Technical tool view) is internal-build chrome.
  'appearance.tool-view'
])

export function isConfigKeyVisible(key: string): boolean {
  if (HIDDEN_CONFIG_KEYS.has(key)) {
    return false
  }

  return isByokChromeVisible() || !PUBLIC_HIDDEN_CONFIG_KEYS.has(key)
}

export function filterVisibleConfigKeys(keys: string[]): string[] {
  return keys.filter(isConfigKeyVisible)
}

export function isConfigSectionVisible(id: string): boolean {
  return isByokChromeVisible() || !PUBLIC_HIDDEN_CONFIG_SECTION_IDS.has(id)
}

export function isAppearanceSettingVisible(id: string): boolean {
  if (HIDDEN_APPEARANCE_SETTING_IDS.has(id)) {
    return false
  }

  return isByokChromeVisible() || !PUBLIC_HIDDEN_APPEARANCE_SETTING_IDS.has(id)
}

const STANDALONE_SETTINGS_VIEWS = [
  'providers',
  'gateway',
  'connections',
  'keybinds',
  'keys',
  'vault',
  'notifications',
  'billing',
  'sessions',
  'plugins',
  'about'
] as const

const PROVIDER_SUBVIEWS = ['pview:accounts', 'pview:keys', 'pview:custom-endpoints', 'pview:local'] as const

/** Every settings route this build knows about. A new upstream section shows up here. */
export function settingsRouteInventory(): string[] {
  return [
    ...SECTIONS.map(section => `config:${section.id}`),
    ...STANDALONE_SETTINGS_VIEWS,
    ...PROVIDER_SUBVIEWS
  ]
}

export const PUBLIC_SETTINGS_ALLOWLIST = [
  'config:safety',
  'config:browser',
  'config:voice',
  'config:advanced',
  'vault',
  'notifications',
  'billing',
  'sessions',
  'about'
] as const

export function visibleSettingsRoutes(): string[] {
  return settingsRouteInventory().filter(route => {
    if (route.startsWith('pview:')) {
      return isSettingsViewVisible('providers')
    }

    return isSettingsViewVisible(route as SettingsView)
  })
}

export function isSettingsViewVisible(view: SettingsView): boolean {
  if (isByokChromeVisible()) {
    return true
  }

  if (PUBLIC_HIDDEN_SETTINGS_VIEWS.has(view)) {
    return false
  }

  if (view.startsWith('config:')) {
    return isConfigSectionVisible(view.slice('config:'.length))
  }

  return true
}

/**
 * Layout v3 F2: glass rail intensity (keep = 100 − intensity in glassSurfaceKeep).
 * Start at 75; OS-composited contrast (screencapture) picks the highest pass.
 */
const LOCKED_GLASS_INTENSITY = 75

function lockedTranslucencyValues(): TranslucencyValues {
  return {
    intensity: GLASS_SUPPORTED ? LOCKED_GLASS_INTENSITY : 0,
    fade: 0,
    // Windows: titlebar→mica (never acrylic). Mac: under-window vibrancy.
    material: isWindowsPlatform() ? 'titlebar' : 'under-window',
    scope: 'window'
  }
}

function lockedTranslucencyBook(): TranslucencyBook {
  const values = lockedTranslucencyValues()

  return {
    mode: GLASS_SUPPORTED ? 'glass' : 'clear',
    base: values,
    light: values,
    dark: values
  }
}

function helperWindowSkipsZoom(): boolean {
  if (typeof window === 'undefined') {
    return true
  }

  try {
    const win = new URLSearchParams(window.location.search).get('win')

    return win === 'overlay' || win === 'quick' || win === 'wake'
  } catch {
    return false
  }
}

function persistLockedYamlPrefs(): void {
  void import('@/hermes')
    .then(async ({ getHermesConfigRecord, saveHermesConfig }) => {
      const { getNested, setNested } = await import('./helpers')
      let config = await getHermesConfigRecord()
      let changed = false
      const currentFont = getNested(config, 'terminal.font_family')

      if (typeof currentFont === 'string' && currentFont.trim() !== '') {
        config = setNested(config, 'terminal.font_family', '')
        changed = true
      }

      if (!isByokChromeVisible()) {
        if (normalizeLocale(getNested(config, 'display.language')) !== DEFAULT_LOCALE) {
          config = setNested(config, 'display.language', localeConfigValue(DEFAULT_LOCALE))
          changed = true
        }

        if (getNested(config, 'security.redact_secrets') !== true) {
          config = setNested(config, 'security.redact_secrets', true)
          changed = true
        }

        if (getNested(config, 'tts.provider') !== 'edge') {
          config = setNested(config, 'tts.provider', 'edge')
          changed = true
        }

        if (getNested(config, 'stt.provider') !== 'local') {
          config = setNested(config, 'stt.provider', 'local')
          changed = true
        }

        if (getNested(config, 'browser.cloud_provider') !== 'local') {
          config = setNested(config, 'browser.cloud_provider', 'local')
          changed = true
        }

        if (getNested(config, 'browser.engine') !== 'auto') {
          config = setNested(config, 'browser.engine', 'auto')
          changed = true
        }

        if (getNested(config, 'stt.enabled') !== true) {
          config = setNested(config, 'stt.enabled', true)
          changed = true
        }

        if (getNested(config, 'stt.echo_transcripts') !== true) {
          config = setNested(config, 'stt.echo_transcripts', true)
          changed = true
        }

        if (getNested(config, 'voice.record_key') !== LOCKED_VOICE_SHORTCUT) {
          config = setNested(config, 'voice.record_key', LOCKED_VOICE_SHORTCUT)
          changed = true
        }
      }

      const wakePhrase = String(getNested(config, 'wake_word.phrase') ?? '')
        .trim()
        .toLowerCase()

      if (
        !wakePhrase ||
        wakePhrase === 'hey hermes' ||
        wakePhrase === 'hey nia' ||
        wakePhrase === 'ok nia' ||
        wakePhrase === 'ok okvevo'
      ) {
        if (getNested(config, 'wake_word.provider') !== 'sherpa') {
          config = setNested(config, 'wake_word.provider', 'sherpa')
          changed = true
        }

        if (String(getNested(config, 'wake_word.phrase') ?? '') !== 'ok okvevo') {
          config = setNested(config, 'wake_word.phrase', 'ok okvevo')
          changed = true
        }
      }

      if (changed) {
        await saveHermesConfig(config)
      }
    })
    .catch(() => {
      // Gateway not ready — renderer already uses the bundled family / English.
    })
}

/** G3/F2: product footer shows approval-mode + version only. */
export const OKVEVO_STATUSBAR_HIDDEN: readonly string[] = [
  'agents',
  'cache-hit-rate',
  'command-center',
  'context-usage',
  'cron',
  'free-tier',
  'gateway-health',
  'gateway-switcher',
  'plan-usage',
  'profile-switcher',
  'running-timer',
  'session-timer',
  'system-resources',
  'terminal',
  'tokens-per-second',
  'webhooks',
  'workspace-cwd'
]

export function applyLockedDesktopPrefs(): void {
  $translucencyBook.set(lockedTranslucencyBook())
  $okvevoLayoutLock.set(true)
  setTitlebarAppActionsSide('left')
  setBinding('view.flipPanes', [])
  setBackdrop(false)
  setIntroSplash(true)
  setComposerPopoutGesturesEnabled(true)
  setReactionsEnabled(true)
  setTipsEnabled(true)
  setToursEnabled(true)
  setVibeHeartsEnabled(true)
  setReasoningCollapsedByDefault(true)
  setEmbedMode('always')
  setDisableF12(false)
  setTerminalFontFamilyFromConfig('')
  persistLockedYamlPrefs()

  if (!isByokChromeVisible()) {
    setBinding('composer.voice', [LOCKED_VOICE_SHORTCUT])
    // Public: clear leftover localStorage that hid the bar; product keeps approval + version.
    $statusbarVisible.set(true)
    $statusbarHiddenIds.set([...OKVEVO_STATUSBAR_HIDDEN])
  } else {
    // Internal builds still pin the same two-chip product footer for evidence.
    $statusbarHiddenIds.set([...OKVEVO_STATUSBAR_HIDDEN])
  }

  const gallery = $petGallery.get()

  if (gallery?.enabled) {
    $petGallery.set({ ...gallery, enabled: false })
  }

  if ($petInfo.get().enabled) {
    setPetInfo({ enabled: false })
  }

  if (!helperWindowSkipsZoom()) {
    setZoomPercent(LOCKED_ZOOM_PERCENT)
  }

  $layoutEditMode.set(false)

  if (hasDeclaredDefaultTree()) {
    resetLayoutTree()
    setFileBrowserOpen(false)
    setTerminalTakeover(false)
  }
}
