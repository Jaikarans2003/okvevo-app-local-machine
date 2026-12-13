# Baseline: build, typecheck, lint, unit and end-to-end tests (P1.1, P1.2)

Captured 2026-12-01 on `feat/okvevo-ui-revamp` at `bcae135a06` (product code identical to `okvevo/staging` `8824f7e7cc`; only loop files and docs added). Node 26.13.0, npm 12.0.2, in `apps/desktop`.

Every failure below already exists on staging, before any UI change. P9 compares against this list: a failure listed here is pre-existing; a new failure is either an intentional visual/copy change (listed in REPORT.md with its reason) or a regression to fix.

| Command | Result |
|---|---|
| `npm run build` | pass |
| `npm run typecheck` | **fail**. The script chains four `tsc` stages with `&&`, so it stops at the first. Each stage run separately: `tsc -p .` 25 errors; `tsc -p tsconfig.electron.json` 2 errors; `tsc -p tsconfig.e2e.json` 1 error; `electron-builder.config.cjs` check passes |
| `npm run lint` (`eslint src/ electron/`) | **fail**, 447 problems (19 errors, 428 warnings) |
| `npm test` (`vitest run`, ~13 min) | **fail**: test files 72 failed, 1942 passed, 11 skipped (2025); tests 156 failed, 17282 passed, 71 skipped (17509) |

## End-to-end baseline (P1.2)

### UI contract spec (`e2e/okvevo-ui-contract.spec.ts`, local, darwin)

Command (same as CI's `okvevo-ui-visual-baselines.yml`, without `--update-snapshots`): from `apps/desktop`, `HERMES_E2E_PYTHON=<W>/.venv/bin/python OPENROUTER_API_KEY= OPENAI_API_KEY= NOUS_API_KEY= npm run test:e2e:ui-contract`. The interpreter comes from `uv sync --locked --extra all --python 3.14` in the worktree (`.venv` is gitignored). Without `HERMES_E2E_PYTHON` the app has no backend and every screen fails (first run: chat timed out on "OkVevo couldn't start", sign-in sat on "Set up OkVevo Desktop", 4 did not run).

| Screen | Result |
|---|---|
| chat | pass |
| bots | pass |
| model menu | pass |
| settings | pass |
| about | pass |
| sign-in | **fail**: size and content mismatch (expected 931×613, received 1008×661, 95% of pixels differ). The stored `contract-sign-in-darwin.png` is stale: it shows the light signed-in shell, not a sign-in screen; the run captured a blank dark window. |

The last CI run of this workflow was 2026-11-11 on `feat/okvevo-polish-cleanup` (pass); it has not run on staging since. P9.6 regenerates all six darwin baselines on purpose.

Found in P1.6:
- `page.screenshot` clips this window on the right, and the stored contract baselines are clipped too (1008×661 of a 1109×727 CSS viewport). `e2e/okvevo/ui-screens.spec.ts` uses `webContents.capturePage()` for the whole 1220×800 window.
- Upstream dev-build chat specs cannot send a message. On a public build the main-process migration (`okvevo-config-migration.ts`, `enforce`) resets the mock provider to `okvevo`, so every turn fails with "No usable credentials found for provider 'okvevo'". `e2e/sidebar-states.spec.ts` fails all 3 tests locally this way. Setting `OKVEVO_BUILD_CHANNEL=internal` at launch keeps the mock provider; the renderer channel is baked at build time and stays public. CI does not set it.

### Packed-app end-to-end tests (`e2e/okvevo/`, CI)

Not run locally: a packed build needs the release pack-env secrets (`write-okvevo-pack-env.mjs --require`) and the bundled agent payload. Baseline taken from CI on this exact staging commit, run [45986540366](https://github.com/Jaikarans2003/OkVevo-Nia/actions/runs/45986540366) ("OkVevo desktop pack (pull request)", push to `staging` at `8824f7e7cc`, success):

| Job | Packed tests |
|---|---|
| macOS arm64 zip+dmg (public pack) | 3 passed, 2 skipped (of 5) |
| Windows x64 NSIS (public pack) | 1 passed, 4 skipped (of 5) |
| macOS sign-in E2E pack | sign-in chat 1 passed; mention menu 1 passed; quit/relaunch 2 passed |
| Windows sign-in E2E pack | sign-in chat 1 passed; mention menu 1 passed |

P9.7 compares against this: the packed build of the revamp branch must show the same passes and no new failures (the PR's own pack run produces it).

## Typecheck errors (25 + 2 + 1)

`tsc -p tsconfig.electron.json`:

```
electron/main.ts(1599,1): error TS2322: Type 'string' is not assignable to type '"light" | "dark" | "system"'.
electron/remote-lifecycle.ts(228,76): error TS2304: Cannot find name 'remoteOkVevoPath'.
```

`tsc -p tsconfig.e2e.json`:

```
e2e/okvevo/packed-quit-relaunch.spec.ts(194,18): error TS2345: Argument of type 'number | undefined' is not assignable to parameter of type 'number'.
```

`tsc -p .`:

```
src/app/settings/about-settings.test.ts(3,10): error TS2305: Module '"./about-settings"' has no exported member 'INSTALLER_URL'.
src/app/settings/about-settings.test.ts(3,25): error TS2305: Module '"./about-settings"' has no exported member 'RELEASE_NOTES_URL'.
src/app/settings/about-settings.test.ts(3,44): error TS2305: Module '"./about-settings"' has no exported member 'resolveAboutStatusKind'.
src/app/settings/billing/index.test.tsx(699,7): error TS2352: Conversion of type '{ getConnection: (profile?: string | null | undefined) => Promise<HermesConnection>; getConnectionFor?: ((payload: { connectionId?: string | null | undefined; profile?: string | ... 1 more ... | undefined; }) => Promise<...>) | undefined; ... 183 more ...; onOpenFindBarRequested?: ((callback: () => void) => () => vo...' to type '{ getOkvevoBilling: Mock<Procedure | Constructable>; }' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
src/app/settings/billing/index.test.tsx(729,7): error TS2352: Conversion of type '{ getConnection: (profile?: string | null | undefined) => Promise<HermesConnection>; getConnectionFor?: ((payload: { connectionId?: string | null | undefined; profile?: string | ... 1 more ... | undefined; }) => Promise<...>) | undefined; ... 183 more ...; onOpenFindBarRequested?: ((callback: () => void) => () => vo...' to type '{ getOkvevoBilling: Mock<Procedure | Constructable>; }' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
src/app/settings/billing/index.test.tsx(760,7): error TS2352: Conversion of type '{ getConnection: (profile?: string | null | undefined) => Promise<HermesConnection>; getConnectionFor?: ((payload: { connectionId?: string | null | undefined; profile?: string | ... 1 more ... | undefined; }) => Promise<...>) | undefined; ... 183 more ...; onOpenFindBarRequested?: ((callback: () => void) => () => vo...' to type '{ getOkvevoBilling: Mock<Procedure | Constructable>; }' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
src/app/settings/billing/index.test.tsx(792,7): error TS2352: Conversion of type '{ getConnection: (profile?: string | null | undefined) => Promise<HermesConnection>; getConnectionFor?: ((payload: { connectionId?: string | null | undefined; profile?: string | ... 1 more ... | undefined; }) => Promise<...>) | undefined; ... 183 more ...; onOpenFindBarRequested?: ((callback: () => void) => () => vo...' to type '{ getOkvevoBilling: Mock<Procedure | Constructable>; }' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
src/app/settings/billing/index.test.tsx(821,7): error TS2352: Conversion of type '{ getConnection: (profile?: string | null | undefined) => Promise<HermesConnection>; getConnectionFor?: ((payload: { connectionId?: string | null | undefined; profile?: string | ... 1 more ... | undefined; }) => Promise<...>) | undefined; ... 183 more ...; onOpenFindBarRequested?: ((callback: () => void) => () => vo...' to type '{ getOkvevoBilling: Mock<Procedure | Constructable>; }' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
src/app/settings/settings-search.test.ts(74,36): error TS2322: Type '"array"' is not assignable to type '"string" | "number" | "boolean" | "select" | "text" | "list" | undefined'.
src/app/shell/model-catalog-menu.tsx(371,25): error TS18048: 'provider.models' is possibly 'undefined'.
src/app/shell/titlebar-controls.tsx(267,47): error TS2339: Property 'signOut' does not exist on type '{ hideSidebar: string; showSidebar: string; search: string; searchTitle: string; swapSidebarSides: string; hideRightSidebar: string; showRightSidebar: string; unreadSessions: (count: number) => string; ... 8 more ...; layoutEditorTitle: (modifier: string) => string; }'.
src/app/shell/titlebar-controls.tsx(267,68): error TS2339: Property 'signIn' does not exist on type '{ hideSidebar: string; showSidebar: string; search: string; searchTitle: string; swapSidebarSides: string; hideRightSidebar: string; showRightSidebar: string; unreadSessions: (count: number) => string; ... 8 more ...; layoutEditorTitle: (modifier: string) => string; }'.
src/app/shell/titlebar-controls.tsx(270,24): error TS2339: Property 'signedInAs' does not exist on type '{ hideSidebar: string; showSidebar: string; search: string; searchTitle: string; swapSidebarSides: string; hideRightSidebar: string; showRightSidebar: string; unreadSessions: (count: number) => string; ... 8 more ...; layoutEditorTitle: (modifier: string) => string; }'.
src/app/shell/titlebar-controls.tsx(271,24): error TS2339: Property 'signOut' does not exist on type '{ hideSidebar: string; showSidebar: string; search: string; searchTitle: string; swapSidebarSides: string; hideRightSidebar: string; showRightSidebar: string; unreadSessions: (count: number) => string; ... 8 more ...; layoutEditorTitle: (modifier: string) => string; }'.
src/app/shell/titlebar-controls.tsx(272,22): error TS2339: Property 'signIn' does not exist on type '{ hideSidebar: string; showSidebar: string; search: string; searchTitle: string; swapSidebarSides: string; hideRightSidebar: string; showRightSidebar: string; unreadSessions: (count: number) => string; ... 8 more ...; layoutEditorTitle: (modifier: string) => string; }'.
src/components/assistant-ui/thread/assistant-message.tsx(1064,19): error TS2339: Property 'errorHelpEmail' does not exist on type '{ loadingSession: string; showEarlier: string; loadingResponse: string; loadingLocalModel: (model: string) => string; processingPrompt: string; resumeWhenBackgroundDone: (count: number) => string; ... 78 more ...; attachingFile: string; }'.
src/components/desktop-install-overlay.test.tsx(344,9): error TS2739: Type '{ platform: string; activeRoot: string; }' is missing the following properties from type 'DesktopBootstrapSetupChoice': local, bundled
src/components/desktop-install-overlay.test.tsx(388,9): error TS2739: Type '{ platform: string; activeRoot: string; }' is missing the following properties from type 'DesktopBootstrapSetupChoice': local, bundled
src/i18n/catalog.ts(18,3): error TS2322: Type '{ sharedMetrics?: { consentTitle?: string | undefined; dialogTitle?: string | undefined; consentBody?: string | undefined; whatIsCollected?: string | undefined; collectedActivity?: string | undefined; ... 17 more ...; stripDetails?: string | undefined; } | undefined; ... 58 more ...; connectorOffer?: { ...; } | unde...' is not assignable to type 'Translations'.
src/i18n/en.ts(544,5): error TS2353: Object literal may only specify known properties, and 'signIn' does not exist in type '{ hideSidebar: string; showSidebar: string; search: string; searchTitle: string; swapSidebarSides: string; hideRightSidebar: string; showRightSidebar: string; unreadSessions: (count: number) => string; ... 8 more ...; layoutEditorTitle: (modifier: string) => string; }'.
src/i18n/en.ts(4537,7): error TS2353: Object literal may only specify known properties, and 'errorHelpEmail' does not exist in type '{ loadingSession: string; showEarlier: string; loadingResponse: string; loadingLocalModel: (model: string) => string; processingPrompt: string; resumeWhenBackgroundDone: (count: number) => string; ... 78 more ...; attachingFile: string; }'.
src/lib/model-options.test.ts(317,21): error TS2741: Property 'name' is missing in type '{ models: string[]; slug: string; }' but required in type 'ModelOptionProvider'.
src/lib/model-options.test.ts(327,21): error TS2741: Property 'name' is missing in type '{ models: string[]; slug: string; }' but required in type 'ModelOptionProvider'.
src/lib/okvevo-billing-listener.selfcheck.ts(11,8): error TS5097: An import path can only end with a '.ts' extension when 'allowImportingTsExtensions' is enabled.
src/lib/provider-branding.test.ts(64,23): error TS2339: Property 'aliases' does not exist on type '{ models: string[]; name: string; slug: string; }'.
```

## Lint errors (19; the 428 warnings are not listed)

```
electron/okvevo-block-stack.test.ts:3:1 perfectionist/sort-imports — Missed spacing between "node:inspector" and "vitest"
electron/okvevo-block-stack.test.ts:6:1 perfectionist/sort-imports — Expected "./okvevo-block-stack" to come before "./okvevo-config-migration"
electron/okvevo-feed.ts:2:1 perfectionist/sort-imports — Expected "./okvevo-env" to come before "./updater/feed-config"
src/api/config.ts:18:1 perfectionist/sort-imports — Expected "@/lib/build-channel" to come before "@/types/hermes"
src/api/config.ts:18:1 perfectionist/sort-imports — Extra spacing between "@/types/hermes" and "@/lib/build-channel"
src/app/settings/index.tsx:67:1 perfectionist/sort-imports — Expected "./providers-settings" to come before "./settings-ui-policy"
src/app/settings/model-settings.tsx:34:1 perfectionist/sort-imports — Expected "@/lib/build-channel" to come before "@/lib/icons"
src/app/shell/titlebar-controls.tsx:26:1 perfectionist/sort-imports — Expected "@/store/layout" to come before "@/store/okvevo-auth"
src/components/chat/intro.tsx:7:1 perfectionist/sort-imports — Missed spacing between "../../../../../brand/assets/apps/desktop/public/okvevo-intro.gif" and "./intro-copy.jsonl?raw"
src/components/onboarding/index.tsx:7:1 perfectionist/sort-imports — Extra spacing between "@/app/settings/settings-ui-policy" and "@/components/ui/badge"
src/i18n/catalog.ts:4:1 perfectionist/sort-imports — Missed spacing between "../../../../brand/locales/desktop/okvevo-overrides" and "./ar"
src/i18n/okvevo-catalog.test.ts:15:63 curly — Expected { after 'if' condition
src/i18n/okvevo-catalog.test.ts:37:55 curly — Expected { after 'for-of'
src/i18n/okvevo-catalog.test.ts:44:67 curly — Expected { after 'for-of'
src/plugins/hermes-bots/create-dialog.tsx:42:1 no-restricted-imports — '@/lib/okvevo-provision' import is restricted from being used by a pattern. Plugins import only @hermes/plugin-sdk (and react). Missing something? Add it to the SDK
src/plugins/hermes-bots/model-picker.tsx:24:1 no-restricted-imports — '@/lib/build-channel' import is restricted from being used by a pattern. Plugins import only @hermes/plugin-sdk (and react). Missing something? Add it to the SDK
src/plugins/hermes-bots/model-picker.tsx:25:1 no-restricted-imports — '@/lib/provider-branding' import is restricted from being used by a pattern. Plugins import only @hermes/plugin-sdk (and react). Missing something? Add it to the SDK
src/plugins/hermes-bots/profile-ops.ts:13:1 no-restricted-imports — '@/lib/okvevo-provision' import is restricted from being used by a pattern. Plugins import only @hermes/plugin-sdk (and react). Missing something? Add it to the SDK
src/store/notifications.ts:9:1 perfectionist/sort-imports — Expected "@/lib/build-channel" to come before "@/store/recovery-requests"
```

## Failing unit test files (72)

```
src/api/remote-authority-wire.test.ts
src/app/chat/composer/hooks/slash-localization.test.tsx
src/app/chat/sidebar/gateway-groups-webapp.test.tsx
src/app/retirement-view.test.tsx
src/app/session-import/index.test.tsx
src/app/session/hooks/use-message-stream/gateway-event/theme-requests.test.ts
src/app/session/hooks/use-prompt-actions/slash-desktop-commands.test.tsx
src/app/settings/about-settings.test.ts
src/app/settings/about-settings.test.tsx
src/app/settings/billing/use-billing-state.test.ts
src/app/settings/connections-registry.test.tsx
src/app/settings/gateway-settings.test.tsx
src/app/settings/providers-settings.terminal-disconnect.test.tsx
src/app/settings/providers-settings.test.tsx [ src/app/settings/providers-settings.test.tsx ]
src/app/shell/hooks/use-statusbar-items.test.tsx
src/app/updates-overlay.manual.test.tsx
src/components/assistant-ui/connector-tool.test.tsx
src/components/assistant-ui/thread/streaming.test.tsx
src/components/assistant-ui/tool/fallback-model.test.ts
src/components/free-tier/sign-in-dialog.test.tsx
src/components/onboarding/free-tier-setup-notice.test.tsx
src/components/onboarding/index.test.tsx
src/components/onboarding/skip-gate.test.tsx
src/components/update-status.test.tsx
src/components/version-details.test.tsx
src/hooks/use-theme-epoch.test.tsx
src/i18n/catalog-completeness.test.ts
src/i18n/overlay-completeness.test.ts
src/i18n/runtime.test.ts
src/lib/commit-changelog.test.ts
src/lib/error-surface-copy.test.ts
src/lib/mcp-dashboard-oauth.test.ts
src/lib/plugin-catalog.test.ts
src/plugins/hermes-bots/data.hermes-handle.test.ts
src/plugins/hermes-bots/group-rounds.hermes-handle.test.ts
src/plugins/hermes-bots/group-rounds.test.ts
src/plugins/hermes-bots/group-transcript-speaker.test.ts
src/store/appearance-apply.test.ts
src/store/browser-tab-attention.test.ts
src/store/plugin-catalog-install.test.ts
src/store/projects.test.ts
src/store/quick-entry.test.ts
src/store/updates.test.ts
src/themes/classic-skin.test.tsx
src/themes/context.test.tsx
src/themes/persist-accent.test.tsx
src/themes/profile-theme.test.ts
|electron| electron/backend-ready.test.ts
|electron| electron/channel-build-version.test.ts
|electron| electron/dashboard-token.test.ts
|electron| electron/desktop-uninstall.test.ts
|electron| electron/gateway-file-download-transport.test.ts
|electron| electron/linux-nvidia-egl-recovery.native.test.ts
|electron| electron/local-gateway-python-runtime.test.ts
|electron| electron/local-gateway.test.ts
|electron| electron/managed-ssh-update.test.ts
|electron| electron/oauth-login-window.test.ts
|electron| electron/plugin-files-spellings.test.ts
|electron| electron/portal-session-live.test.ts
|electron| electron/product-identity.test.ts
|electron| electron/remote-lifecycle.test.ts
|electron| electron/remote-oauth-ticket.test.ts
|electron| electron/source-backend.test.ts
|electron| electron/updater/app-installer-strategy.test.ts
|electron| electron/updater/checkout-handoff.test.ts
|electron| electron/zoom.test.ts
|electron| scripts/before-pack.test.mjs
|electron| scripts/commit-stamp-identity.test.mjs
|electron| scripts/i18n-keys.test.mjs
|electron| scripts/overlay-brand-assets.test.mjs
|electron| scripts/prepared-native-deps.test.mjs
|electron| scripts/stage-native-deps.test.mjs
```

## Failing unit tests (156, plus 1 suite-level entry)

157 lines below: 156 failed tests and one suite that failed to load (`providers-settings.test.tsx [ … ]`), which vitest counts as a failed file, not a failed test.

```
src/api/remote-authority-wire.test.ts > a public dial refused keeps the transport failure for connect and for requests
src/app/chat/composer/hooks/slash-localization.test.tsx > desktop slash description localization > uses the active catalog across aliases and help while preserving unknown descriptions and usage syntax
src/app/chat/sidebar/gateway-groups-webapp.test.tsx > names the Webapp gateway section after the host instead of its raw `local` id
src/app/retirement-view.test.tsx > discontinued retirement shows the uninstall notice and persists dismissal per revision
src/app/session-import/index.test.tsx > browses without importing, then retries a failed import on the captured owner before opening
src/app/session-import/index.test.tsx > does not navigate when an import finishes after the view has closed
src/app/session/hooks/use-message-stream/gateway-event/theme-requests.test.ts > set_theme requests > parks a picker card and answers it with the applied pick
src/app/session/hooks/use-prompt-actions/slash-desktop-commands.test.tsx > /history > renders the owner's transcript snapshot
src/app/session/hooks/use-prompt-actions/slash-desktop-commands.test.tsx > /history > uses the transcript projection: archived turns shown, hidden rows skipped, display_content preferred
src/app/settings/about-settings.test.ts > About installer links > sends users to okvevo.com, never GitHub
src/app/settings/about-settings.test.ts > resolveAboutStatusKind > does not claim latest when the packaged shell is stale
src/app/settings/about-settings.test.ts > resolveAboutStatusKind > says latest only when the check succeeded and the shell is in sync
src/app/settings/about-settings.test.ts > resolveAboutStatusKind > still prefers a real update over the skew banner
src/app/settings/about-settings.test.tsx > AboutSettings > shows shared version details and refreshes each remote gateway independently
src/app/settings/billing/use-billing-state.test.ts > deriveBillingView > derives the deployed-today shape with fail-open disabled charge controls
src/app/settings/connections-registry.test.tsx > ConnectionsRegistrySection > signs a hand-registered Cloud connection in and saves it as oauth (#89529)
src/app/settings/gateway-settings.test.tsx > GatewaySettings > authenticates and saves only the chosen discovered instance with its friendly name
src/app/settings/gateway-settings.test.tsx > GatewaySettings > hides an empty cloud agent gateway status
src/app/settings/gateway-settings.test.tsx > GatewaySettings > hides an unknown cloud agent gateway status
src/app/settings/gateway-settings.test.tsx > GatewaySettings > keeps saved Cloud instances usable without discovery and marks the live source, not the default
src/app/settings/gateway-settings.test.tsx > GatewaySettings > reconnects a moved agent under its new team without replacing its saved identity or changing another default
src/app/settings/gateway-settings.test.tsx > GatewaySettings > saved cloud gateway re-auth > does not cascade for a non-reauth switch failure
src/app/settings/gateway-settings.test.tsx > GatewaySettings > saved cloud gateway re-auth > fails closed instead of cascading against an empty saved dashboard URL
src/app/settings/gateway-settings.test.tsx > GatewaySettings > saved cloud gateway re-auth > re-signs a lapsed saved gateway session via the portal cascade and retries the switch
src/app/settings/gateway-settings.test.tsx > GatewaySettings > saved cloud gateway re-auth > signs into the portal first when that session has lapsed too
src/app/settings/gateway-settings.test.tsx > GatewaySettings > shows a known cloud agent gateway status
src/app/settings/providers-settings.terminal-disconnect.test.tsx > connected external provider row > does not toast success when an API clear reports nothing was removed
src/app/settings/providers-settings.test.tsx [ src/app/settings/providers-settings.test.tsx ]
src/app/shell/hooks/use-statusbar-items.test.tsx > statusbar update channel vocabulary > names a stable release older than the checkout as a rollback
src/app/updates-overlay.manual.test.tsx > names the backend, not a local install, when a remote refusal carries a bare command
src/components/assistant-ui/connector-tool.test.tsx > ConnectorOffer named-account notice > says which name Hermes chose once the account connected, and Rename opens that account (by id) on the Connectors tab
src/components/assistant-ui/thread/streaming.test.tsx > assistant-ui streaming renderer > renders assistant text incrementally before completion
src/components/assistant-ui/tool/fallback-model.test.ts > buildToolView product mode > default-denies unrecognized raw errors to the generic fallback
src/components/assistant-ui/tool/fallback-model.test.ts > buildToolView product mode > falls back to the generic title when no intent was provided
src/components/assistant-ui/tool/fallback-model.test.ts > buildToolView product mode > headlines the model intent for terminal rows, never the command
src/components/assistant-ui/tool/fallback-model.test.ts > buildToolView product mode > maps recognized provider errors to the friendly copy
src/components/assistant-ui/tool/fallback-model.test.ts > buildToolView product mode > rotates media and vision pending titles from their decks
src/components/assistant-ui/tool/fallback-model.test.ts > buildToolView product mode > rotates read_file and file-edit pending titles with the basename only
src/components/assistant-ui/tool/fallback-model.test.ts > buildToolView product mode > rotates web_search pending titles from the phrasing deck with the real query
src/components/assistant-ui/tool/fallback-model.test.ts > buildToolView product mode > shows basenames only for file edits
src/components/assistant-ui/tool/fallback-model.test.ts > buildToolView product mode > uses the generic rotating deck for pending tools without their own set
src/components/free-tier/sign-in-dialog.test.tsx > FreeTierSignInDialog > sign-in offer > a finished free-tier turn re-reads the status, and a due offer opens with no user action
src/components/free-tier/sign-in-dialog.test.tsx > FreeTierSignInDialog > sign-in offer > waits for onboarding to leave the screen, then offers sign-in
src/components/onboarding/free-tier-setup-notice.test.tsx > FreeTierSetupNotice > shows the sentence, the sign-in door, and a retry for a retryable refusal
src/components/onboarding/index.test.tsx > onboarding Picker > keeps Nous Portal on top of the key form when the provider list failed to load
src/components/onboarding/skip-gate.test.tsx > DesktopOnboardingOverlay first-run skip gate > still opens when a real credential wall asked for it
src/components/update-status.test.tsx > VersionHero bundle banners > swap-pending: restart banner wired to relaunchApp, not the installer link
src/components/version-details.test.tsx > VersionDetails > opens the commit URL via the system-browser bridge without opening a preview tab
src/hooks/use-theme-epoch.test.tsx > theme repaint subscriptions > reads the provider paint after mount, skin/mode/font/accent changes, and same-palette customCSS edits
src/i18n/catalog-completeness.test.ts > ar renders localized retirement copy instead of English fallback
src/i18n/catalog-completeness.test.ts > de desktop catalog > keeps every interpolated argument that English renders
src/i18n/catalog-completeness.test.ts > de renders localized retirement copy instead of English fallback
src/i18n/catalog-completeness.test.ts > es renders localized retirement copy instead of English fallback
src/i18n/catalog-completeness.test.ts > fr desktop catalog > keeps every interpolated argument that English renders
src/i18n/catalog-completeness.test.ts > fr renders localized retirement copy instead of English fallback
src/i18n/catalog-completeness.test.ts > ja renders localized retirement copy instead of English fallback
src/i18n/catalog-completeness.test.ts > ru renders localized retirement copy instead of English fallback
src/i18n/catalog-completeness.test.ts > zh renders localized retirement copy instead of English fallback
src/i18n/catalog-completeness.test.ts > zh-hant renders localized retirement copy instead of English fallback
src/i18n/overlay-completeness.test.ts > adds no untranslated key to any locale overlay beyond the known gaps
src/i18n/runtime.test.ts > desktop i18n runtime translator > translates string paths for the active runtime locale
src/lib/commit-changelog.test.ts > formatFullChangelogText > formats conventional commit lines
src/lib/commit-changelog.test.ts > formatFullChangelogText > handles empty commits list gracefully
src/lib/error-surface-copy.test.ts > renders provider errors in ja without losing the failing provider identity
src/lib/error-surface-copy.test.ts > renders provider errors in zh without losing the failing provider identity
src/lib/error-surface-copy.test.ts > renders provider errors in zh-hant without losing the failing provider identity
src/lib/mcp-dashboard-oauth.test.ts > Desktop MCP client callback lifecycle > cleans up the owner before opening an unsafe authorization on legacy
src/lib/plugin-catalog.test.ts > sendWhenGatewayOpen > rejects when the backend never connects, so a startup link still ends in a visible error
src/plugins/hermes-bots/data.hermes-handle.test.ts > the @hermes handle > keeps each source separate: a remote hermes profile does not rename the local default
src/plugins/hermes-bots/data.hermes-handle.test.ts > the @hermes handle > names a DM sender in a row preview by its roster handle
src/plugins/hermes-bots/data.hermes-handle.test.ts > the @hermes handle > names the default @default once a real hermes profile holds the handle
src/plugins/hermes-bots/data.hermes-handle.test.ts > the @hermes handle > roster ["default","researcher"] shows one @hermes and a typed @hermes reaches default
src/plugins/hermes-bots/group-rounds.hermes-handle.test.ts > keeps @default and @hermes apart in a room whose live roster rows are gone
src/plugins/hermes-bots/group-rounds.test.ts > routing > resolves @hermes to the default member
src/plugins/hermes-bots/group-rounds.test.ts > turn prompt > addresses the default profile as @hermes
src/plugins/hermes-bots/group-transcript-speaker.test.ts > group transcript speaker > names a seated remote default by its machine, the local one as Hermes
src/store/appearance-apply.test.ts > applyAppearance > applies every value and reports the ids the agent reads
src/store/browser-tab-attention.test.ts > flagTabAttention > does not re-badge the favicon when its load finishes after the user returned
src/store/browser-tab-attention.test.ts > flagTabAttention > does nothing while the user is looking at the tab
src/store/browser-tab-attention.test.ts > flagTabAttention > retargets one flash and resets title, favicon and timer on return via focus
src/store/browser-tab-attention.test.ts > flagTabAttention > retargets one flash and resets title, favicon and timer on return via visibilitychange
src/store/plugin-catalog-install.test.ts > requestPluginCatalogInstallFromDeepLink > falls back to the live catalog feed on a backend without the lookup, and rejects unknown names
src/store/plugin-catalog-install.test.ts > requestPluginCatalogInstallFromDeepLink > unavailable → error toast, no dialog, no git fallback
src/store/plugin-catalog-install.test.ts > requestPluginCatalogInstallFromDeepLink > unknown → error toast, no dialog, no git fallback
src/store/projects.test.ts > createProject > does not retarget a project create when the profile changes during reconnect
src/store/quick-entry.test.ts > quickComposerReducer > quickEntryResultEvent maps timeout to submit-unknown, ok to submit-ok, else submit-error
src/store/updates.test.ts > maybeNotifyUpdateAvailable > notifies for an App Installer check even though it has no targetSha
src/themes/classic-skin.test.tsx > Classic Hermes is an explicit Desktop pick, never inferred from stock config (#76579) > /skin gold and /skin hermes select Classic; /skin default stays the Desktop default (Nous)
src/themes/classic-skin.test.tsx > Classic Hermes is an explicit Desktop pick, never inferred from stock config (#76579) > Classic follows the light/dark toggle: a light surface in light mode, gold on navy in dark, both readable
src/themes/classic-skin.test.tsx > Classic Hermes is an explicit Desktop pick, never inferred from stock config (#76579) > a Classic pick paints gold/navy (dark mode) and survives connect, reconnect and relaunch; a later Nous pick sticks
src/themes/classic-skin.test.tsx > Classic Hermes is an explicit Desktop pick, never inferred from stock config (#76579) > a cache left by the reverted #130015 build (CLI `default` as "Classic Hermes") shows ONE Classic and is purged
src/themes/classic-skin.test.tsx > Classic Hermes is an explicit Desktop pick, never inferred from stock config (#76579) > a stock user (display.skin unset) with no Desktop pick paints Nous on boot, connect and relaunch
src/themes/classic-skin.test.tsx > Classic Hermes is an explicit Desktop pick, never inferred from stock config (#76579) > a stock user (display.skin: default) with no Desktop pick paints Nous on boot, connect and relaunch
src/themes/context.test.tsx > ThemeProvider boot-failure palette > persists the resolved colours with explicit midground tokens: false
src/themes/context.test.tsx > ThemeProvider boot-failure palette > persists the resolved colours with explicit midground tokens: true
src/themes/context.test.tsx > ThemeProvider boot-failure palette > stores no snapshot for a theme whose accent is a var() the notice could not resolve
src/themes/context.test.tsx > ThemeProvider customCSS injection > applies customCSS for a built-in-named user skin without shadowing the built-in palette
src/themes/context.test.tsx > ThemeProvider customCSS injection > injects customCSS from an applied backend skin
src/themes/context.test.tsx > ThemeProvider customCSS injection > removes the style tag when switching to a CSS-less skin
src/themes/context.test.tsx > ThemeProvider customCSS injection > replaces customCSS in the SAME <style> tag when the active skin changes
src/themes/context.test.tsx > ThemeProvider highlight preview > a commit replaces the preview and persists
src/themes/context.test.tsx > ThemeProvider theme typography (#41766) > drops the inline vars when switching to a theme without them, restoring the styles.css defaults
src/themes/context.test.tsx > ThemeProvider theme typography (#41766) > paints baseSize/lineHeight/letterSpacing when the active theme provides them
src/themes/context.test.tsx > ThemeProvider ← backend skin sync > applies an activated backend skin
src/themes/context.test.tsx > ThemeProvider ← backend skin sync > does not repaint an edit to an INACTIVE skin
src/themes/context.test.tsx > ThemeProvider ← backend skin sync > paints a persisted backend skin once the connect-time seed makes it resolvable
src/themes/context.test.tsx > ThemeProvider ← backend skin sync > repaints an in-place edit of the ACTIVE skin (same name, new palette)
src/themes/context.test.tsx > ThemeProvider ← local bridge fallback > keeps a saved desktop appearance ahead of the local bridge fallback
src/themes/context.test.tsx > ThemeProvider ← local bridge fallback > uses the local bridge skin when a remote gateway has not connected yet
src/themes/persist-accent.test.tsx > persistAccent > never overwrites another profile's saved accent
src/themes/persist-accent.test.tsx > persistAccent > retints the active theme, keeping its own colours and CSS, exactly as the preview painted it
src/themes/persist-accent.test.tsx > persistAccent > saves an accent as the profile theme and returns to Nous on null
src/themes/profile-theme.test.ts > named-profile appearance seeds the global fallback (#101216) > keeps an explicit per-profile override over the global fallback
src/themes/profile-theme.test.ts > named-profile appearance seeds the global fallback (#101216) > lets a never-themed profile inherit the last named-profile assign
src/themes/profile-theme.test.ts > per-profile 'mode' > falls back to the default when unassigned
src/themes/profile-theme.test.ts > per-profile 'mode' > keeps each profile on its own value
src/themes/profile-theme.test.ts > per-profile 'mode' > normalizes an unknown stored value back to the default
src/themes/profile-theme.test.ts > per-profile 'skin' > keeps each profile on its own value
src/themes/profile-theme.test.ts > per-profile 'skin' > lets unassigned profiles inherit the default profile as the global fallback
|electron| electron/backend-ready.test.ts > a stalled completion banner is capped, not waited out forever
|electron| electron/channel-build-version.test.ts > actual MSIX manifest writer consumes the channel quad across rollover instead of semver patch
|electron| electron/dashboard-token.test.ts > adoptServedDashboardToken falls back to the spawn token when the fetch fails
|electron| electron/dashboard-token.test.ts > fetchPublicText rejects unsupported protocols
|electron| electron/desktop-uninstall.test.ts > POSIX cleanup executes full in its sandbox and preserves its sibling
|electron| electron/desktop-uninstall.test.ts > POSIX cleanup executes gui in its sandbox and preserves its sibling
|electron| electron/desktop-uninstall.test.ts > POSIX cleanup executes lite in its sandbox and preserves its sibling
|electron| electron/desktop-uninstall.test.ts > nativeRemovalInstructions names the steward per kind and OS
|electron| electron/gateway-file-download-transport.test.ts > cookie connection timeout aborts before headers and never opens a dialog
|electron| electron/linux-nvidia-egl-recovery.native.test.ts > native Electron locking and persisted NVIDIA recovery policy (no rendering) > a new stamped artifact recovers old booting state at the same app version
|electron| electron/linux-nvidia-egl-recovery.native.test.ts > native Electron locking and persisted NVIDIA recovery policy (no rendering) > a new stamped artifact recovers old fallback state at the same app version
|electron| electron/linux-nvidia-egl-recovery.native.test.ts > native Electron locking and persisted NVIDIA recovery policy (no rendering) > a secondary Electron process leaves state intact, then a normal restart stays native
|electron| electron/local-gateway-python-runtime.test.ts > backends with no interpreter to name stay refused
|electron| electron/local-gateway.test.ts > an ensure child that never reached the protocol boundary is diagnosed from stderr, not as a JSON parse error
|electron| electron/managed-ssh-update.test.ts > a committed update that still owes a step stays a success but names the owed step
|electron| electron/oauth-login-window.test.ts > an interactive sign-in opens visible on the provider chooser
|electron| electron/oauth-login-window.test.ts > an unattended sign-in never shows its window and gives up after the deadline
|electron| electron/plugin-files-spellings.test.ts > case on a case-sensitive macOS volume > a differently-cased spelling of the Hermes home still cannot be granted
|electron| electron/plugin-files-spellings.test.ts > case on a case-sensitive macOS volume > a granted Vault replaced by a differently-cased vault must be granted again
|electron| electron/plugin-files-spellings.test.ts > case on a case-sensitive macOS volume > a link from the granted Vault into a sibling vault is outside the folder
|electron| electron/portal-session-live.test.ts > real portal windows handle both providers, transitions and expired/rejected access
|electron| electron/product-identity.test.ts > bundled separates stable, canary and independent commits
|electron| electron/product-identity.test.ts > light and bundled retain distinct OS markers from the full client
|electron| electron/product-identity.test.ts > light separates stable, canary and independent commits
|electron| electron/product-identity.test.ts > undefined separates stable, canary and independent commits
|electron| electron/remote-lifecycle.test.ts > locateHermes throws (no silent fallback) when an EXPLICIT path is not executable
|electron| electron/remote-lifecycle.test.ts > pidIsOurDashboard recognizes an installer wrapper after it execs python + entrypoint
|electron| electron/remote-oauth-ticket.test.ts > resolveRemoteOauthTicket > distinguishes transport failure classes in user-facing copy (timeout vs refused vs other)
|electron| electron/source-backend.test.ts > a PM source launcher reaches real health and RPC without adopting a legacy venv (POSIX)
|electron| electron/updater/app-installer-strategy.test.ts > AppInstallerStrategy.apply > fails open: a marker-write failure never blocks the update
|electron| electron/updater/checkout-handoff.test.ts > a failed hand-off spawn keeps the app alive and reports the failure in plain copy
|electron| electron/zoom.test.ts > the shipped default zoom level is 100 percent
|electron| scripts/before-pack.test.mjs > beforePack on win32 preserves the previous build instead of wiping it
|electron| scripts/commit-stamp-identity.test.mjs > desktop stamp uses the admitted checkout rather than the dispatch SHA
|electron| scripts/i18n-keys.test.mjs > the committed locales/_keys.desktop.json matches the English catalog (run `npm run i18n:keys`)
|electron| scripts/overlay-brand-assets.test.mjs > CLI root walks to hermes-agent (not apps/desktop)
|electron| scripts/prepared-native-deps.test.mjs > native consumption copies admitted modules and helpers, rejecting changed sources, targets or bytes
|electron| scripts/stage-native-deps.test.mjs > a missing Linux HUD toolchain leaves no empty package directories
```
