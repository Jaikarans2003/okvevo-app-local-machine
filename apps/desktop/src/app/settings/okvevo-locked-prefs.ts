/**
 * Boot-time side-effect module: force-applies the OkVevo-locked desktop prefs
 * before React mounts, so leftover localStorage/config.yaml cannot resurrect
 * hidden settings. Also pins the pet surfaces off on every launch.
 *
 * Layout v2: layout-edit mode is a no-op (listen + force false). Boot reset of
 * the layout tree is deferred via queueMicrotask because policy runs at
 * main.tsx before the default tree is declared in controller.
 *
 * Layout v4: sessions zone must not stay minimized; side-pane accordion; Advanced
 * config surface trimmed to Terminal fields only.
 */
import { setTerminalTakeover } from '@/app/right-sidebar/store'
import { CONFIG_SUBPAGES, configSubpageForField } from '@/app/settings/config-subpages'
import { SECTIONS } from '@/app/settings/constants'
import {
  applyLockedDesktopPrefs,
  HIDDEN_CONFIG_KEYS,
  OKVEVO_STATUSBAR_HIDDEN
} from '@/app/settings/settings-ui-policy'
import { $layoutEditMode } from '@/components/pane-shell/edit-mode'
import { findGroupOfPane, type LayoutNode } from '@/components/pane-shell/tree/model'
import {
  $layoutTree,
  $paneVisible,
  collapseTreePane,
  hasDeclaredDefaultTree,
  resetLayoutTree,
  restoreTreePane,
  setTreeGroupMinimized,
  setTreeGroupTabStrip
} from '@/components/pane-shell/tree/store'
import { setFileBrowserOpen, setSidebarOpen } from '@/store/layout'
import { $petInfo, setPetInfo } from '@/store/pet'
import { $petGallery } from '@/store/pet-gallery'
import { $statusbarHiddenIds } from '@/store/statusbar-prefs'

function statusbarHiddenMatchesProduct(ids: readonly string[]): boolean {
  if (ids.length !== OKVEVO_STATUSBAR_HIDDEN.length) {
    return false
  }

  const have = new Set(ids)

  return OKVEVO_STATUSBAR_HIDDEN.every(id => have.has(id))
}

const ADVANCED_TERMINAL_KEYS = ['terminal.backend', 'terminal.timeout'] as const

// Files|Terminal share one tab group (layout-presets override) — do not
// accordion-collapse siblings or the inactive tab's zone folds away.
const SIDE_ACCORDION_PANES = ['hermes-bots:routines'] as const

function trimAdvancedSettingsSurface(): void {
  const advanced = SECTIONS.find(section => section.id === 'advanced')

  if (advanced) {
    advanced.keys.length = 0
    advanced.keys.push(...ADVANCED_TERMINAL_KEYS)
  }

  CONFIG_SUBPAGES.advanced = [{ id: 'terminal', labelKey: 'advancedTerminal' }]

  HIDDEN_CONFIG_KEYS.add('toolsets')
  HIDDEN_CONFIG_KEYS.add('agent.tool_use_enforcement')
  HIDDEN_CONFIG_KEYS.add('agent.image_input_mode')
  HIDDEN_CONFIG_KEYS.add('image_generate.provider')
  HIDDEN_CONFIG_KEYS.add('video_generate.provider')

  // Ensure trimmed keys route nowhere if a stale schema row slips through.
  for (const key of [...ADVANCED_TERMINAL_KEYS]) {
    void configSubpageForField('advanced', key)
  }
}

function sessionsZoneMinimized(tree: LayoutNode | null): boolean {
  if (!tree) {
    return false
  }

  return Boolean(findGroupOfPane(tree, 'sessions')?.minimized)
}

function installSessionsCollapseGuard(): () => void {
  let prior = sessionsZoneMinimized($layoutTree.get())
  let reentrant = false

  const unsub = $layoutTree.listen(tree => {
    if (reentrant) {
      return
    }

    const next = sessionsZoneMinimized(tree)

    if (next === prior) {
      return
    }

    prior = next

    if (!next) {
      return
    }

    reentrant = true

    try {
      restoreTreePane('sessions')
      setSidebarOpen(false)
      prior = sessionsZoneMinimized($layoutTree.get())
    } finally {
      reentrant = false
    }
  })

  return unsub
}

function installSidePaneAccordion(): () => void {
  const stores = SIDE_ACCORDION_PANES.map(id => $paneVisible(id))
  const prior = new Map<string, boolean>(SIDE_ACCORDION_PANES.map((id, i) => [id, stores[i]!.get()]))
  let reentrant = false

  const sync = () => {
    if (reentrant) {
      return
    }

    let opened: string | null = null

    for (const id of SIDE_ACCORDION_PANES) {
      const visible = $paneVisible(id).get()
      const was = prior.get(id) ?? false

      if (visible && !was) {
        opened = id
      }

      prior.set(id, visible)
    }

    if (!opened) {
      return
    }

    reentrant = true

    try {
      for (const id of SIDE_ACCORDION_PANES) {
        if (id !== opened && $paneVisible(id).get()) {
          // F1: closer-style collapse can leave an empty zone chrome; also
          // fold the group so the minimise chevron always has a truthful target.
          collapseTreePane(id)

          const tree = $layoutTree.get()
          const group = tree ? findGroupOfPane(tree, id) : null

          if (group && !group.minimized) {
            setTreeGroupMinimized(group.id, true)
          }

          prior.set(id, false)
        }
      }

      ensureSideToolTabStrips()
    } finally {
      reentrant = false
    }
  }

  const unsubs = stores.map(store => store.listen(sync))

  return () => {
    for (const off of unsubs) {
      off()
    }
  }
}

trimAdvancedSettingsSurface()
applyLockedDesktopPrefs()

// F2: statusbarHidden.v2 is a shared UI pref. After this module pins the product
// list, startUiPreferencesSync (main.tsx, later) may prune keys the machine
// store lacks — wiping gateway-health/workspace-cwd and restoring Hermes
// defaults. Re-pin on every drift so the footer stays approval + version.
// queueMicrotask: prune adopts via storage while persistentAtom.adopting=true;
// a nested .set would skip writeKey and never reach the machine store.
const disposeStatusbarPin = $statusbarHiddenIds.listen(ids => {
  if (statusbarHiddenMatchesProduct(ids)) {
    return
  }

  queueMicrotask(() => {
    if (!statusbarHiddenMatchesProduct($statusbarHiddenIds.get())) {
      $statusbarHiddenIds.set([...OKVEVO_STATUSBAR_HIDDEN])
    }
  })
})

/** F1: Files is hide-style (not collapse), so a lone zone drops its strip — force always for the chevron. */
function ensureSideToolTabStrips(): void {
  const tree = $layoutTree.get()

  if (!tree) {
    return
  }

  for (const paneId of ['files', 'terminal', 'hermes-bots:routines'] as const) {
    const group = findGroupOfPane(tree, paneId)

    if (group && group.tabStrip !== 'always') {
      setTreeGroupTabStrip(group.id, 'always')
    }
  }
}

const disposeSessionsGuard = installSessionsCollapseGuard()
const disposeAccordion = installSidePaneAccordion()

const disposeFilesStrip = $layoutTree.listen(() => {
  ensureSideToolTabStrips()
})

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    disposeSessionsGuard()
    disposeAccordion()
    disposeFilesStrip()
    disposeStatusbarPin()
  })
}

$layoutEditMode.listen(value => {
  if (value) {
    $layoutEditMode.set(false)
  }
})

// Policy at main.tsx:22 runs before declareDefaultTree in controller — defer
// so hasDeclaredDefaultTree() sees the production default.
queueMicrotask(() => {
  if (hasDeclaredDefaultTree()) {
    resetLayoutTree()
    // F5: match applyLockedDesktopPrefs — right panel + terminal stay closed after boot reset.
    setFileBrowserOpen(false)
    setTerminalTakeover(false)
    ensureSideToolTabStrips()
  }
})

$petGallery.listen(gallery => {
  if (gallery?.enabled) {
    $petGallery.set({ ...gallery, enabled: false })
  }
})

$petInfo.listen(info => {
  if (info.enabled) {
    setPetInfo({ enabled: false })
  }
})