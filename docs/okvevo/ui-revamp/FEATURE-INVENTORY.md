# OkVevo desktop feature inventory (UI revamp baseline)

Everything a user can reach in the desktop app on `okvevo/staging` at `8824f7e7cc`, before the revamp. The revamp may restyle any of it, but nothing here may be removed, hidden, unhidden or made unreachable (PROMPT.md §1 rule 2). The P9 parity spec (`e2e/okvevo/ui-parity.spec.ts`) reaches each item by its ID.

Short file names in the tables refer to: `wiring.tsx` = `app/contrib/wiring.tsx`, `controller.tsx` = `app/contrib/controller.tsx`, `use-statusbar-items.tsx` = `app/shell/hooks/use-statusbar-items.tsx`, `surfaces.tsx` = `app/contrib/surfaces.tsx`.

Sources: [`DESKTOP-PARITY.md`](../DESKTOP-PARITY.md) (OkVevo features), [`FORK-INVENTORY.md`](../FORK-INVENTORY.md) (KEEP-UI files), and a code walk of `apps/desktop` on 2026-12-01. Paths are relative to `apps/desktop/src/` unless they start with `electron/` or `apps/`.

## Visibility rules (unchanged by the revamp)

- **Public** = customer build: `isByokChromeVisible()` is false (`lib/build-channel.ts:2-3`, driven by `OKVEVO_BUILD_CHANNEL`). **Internal** builds show everything.
- Settings policy: `app/settings/settings-ui-policy.ts`. Public settings routes equal `PUBLIC_SETTINGS_ALLOWLIST` (`settings-ui-policy.ts:173-183`), enforced by `settings-ui-policy.test.ts`.
- Boot-time locks: `app/settings/okvevo-locked-prefs.ts:11` and `applyLockedDesktopPrefs` (`settings-ui-policy.ts:321-364`).
- `LOCAL_ONLY_V1 = true` (`lib/product.ts:2`): no Cloud, remote or SSH connection UI.
- Labels below: **VISIBLE**, **HIDDEN (public)**, **HIDDEN (always)**, **LOCKED** (shown or applied with a fixed value), **SIMPLE-HIDDEN** (hidden in Simple interface mode).

## OkVevo-specific features (from DESKTOP-PARITY.md)

| ID | Feature | Where | Existing test |
|---|---|---|---|
| OK1 | Sign in / sign out / token refresh (`hermes://auth-callback`) | `electron/okvevo-auth.ts`, titlebar `app/shell/titlebar-controls.tsx:266-267`, `store/okvevo-auth.ts` | `electron/okvevo-auth.test.ts`; packed `packed-signin-chat.spec.ts` |
| OK2 | Credits %, plan and top-up links from the portal summary | `lib/okvevo-billing-listener.ts`, Settings › Billing | `okvevo-billing-listener.test.ts` |
| OK3 | Model picker locked to the OkVevo router (one row; no MoA / custom model on public) | `lib/provider-branding.ts`, `app/shell/model-catalog-menu.tsx` | `model-catalog-menu.test.tsx`; packed `packed-chat.spec.ts` |
| OK4 | 401 "session expired" / 402 "out of credits" copy | `plugins/okvevo/provider_profile.py` (backend), error bar `components/assistant-ui/thread/assistant-message.tsx` | `assistant-message.test.tsx` |
| OK5 | Settings hidden by build channel | `settings-ui-policy.ts` | `settings-ui-policy.test.ts` |
| OK6 | Default profile chat reply; default bot opens and answers | `okvevo/config/okvevo-defaults.yaml`, `electron/okvevo-config-migration.ts` | packed `packed-chat.spec.ts` |
| OK7 | Bots: create, edit, delete, group, bot-to-bot | `plugins/hermes-bots/` | `group-chat.test.ts`, `routing.test.ts`, packed `packed-chat.spec.ts` |
| OK8 | Locked theme, zoom 110%, wake word, intro gif, onboarding | `settings-ui-policy.ts`, `components/chat/intro.tsx`, `store/zoom.ts:14` | `settings-ui-policy.test.ts`, `intro.test.tsx` |
| OK9 | About: company line + "Built on Hermes Agent by Nous Research" attribution (the attribution line is removed per PROMPT.md §1 rule 3, see `BASELINE-BRAND-LEAK.md` L36; the About surface and company line stay) | `electron/okvevo-about.ts`, `app/settings/about-settings.tsx` | `okvevo-about.test.ts`, `about-settings.test.ts` |
| OK10 | Composer disclaimer below the dock | `app/chat/composer/composer-disclaimer.tsx` | `composer-disclaimer.test.tsx` |
| OK11 | `@okvevo` default mention alias (row reads `@okvevo — OkVevo agent`) | `plugins/hermes-bots/okvevo-mention-alias.ts`, `plugin.tsx`, `data.ts` | packed `packed-mention-menu.spec.ts` |
| OK12 | Boot-failure recovery ("OkVevo couldn't start": Retry, Repair install, Gateway settings, Open logs) | `components/boot-failure-overlay.tsx` | `boot-failure-overlay.test.tsx` |

Non-UI items in DESKTOP-PARITY (feed URL, bundled agent, DMG layout, portal media/web search) are out of the revamp's reach and are covered by pack CI.

## 1. Routes (`app/routes.ts:11-23, 64-77`; `app/contrib/surfaces.tsx:187-218`)

| ID | Path | Renders | Kind |
|---|---|---|---|
| R1 | `/` | `ChatView`, new chat | page |
| R2 | `/:sessionId` | `ChatView`, existing session | page |
| R3 | `/capabilities` | `CapabilitiesView` | page |
| R4 | `/messaging` | `MessagingView` | page |
| R5 | `/artifacts` | `ArtifactsView` | page |
| R6 | `/agents` | Agents overlay (`wiring.tsx:1378-1381`) | overlay |
| R7 | `/command-center` | Command Center overlay (`wiring.tsx:1365-1375`) | overlay |
| R8 | `/cron` | Scheduled jobs overlay (`wiring.tsx:1384-1387`) | overlay |
| R9 | `/profiles` | Profiles overlay (`wiring.tsx:1396-1399`) | overlay |
| R10 | `/settings?tab=…` | Settings overlay (`wiring.tsx:1334-1350`) | overlay |
| R11 | `/starmap` | Starmap overlay (`wiring.tsx:1402-1405`) | overlay |
| R12 | `/webhooks` | Webhooks overlay (`wiring.tsx:1390-1393`) | overlay |
| R13 | `/session-import` | Session import overlay (`wiring.tsx:1353-1362`) | overlay |
| R14 | `/new`, `/sessions/:id`, `*` | redirects to `/` or `/:id` (`surfaces.tsx:215-217`) | redirect |
| R15 | plugin pages (e.g. `/kanban` when Kanban is enabled) | `routeContributions` (`surfaces.tsx:204-214`, `routes.ts:106-117`) | page |

## 2. Sidebar and navigation (`app/chat/sidebar/index.tsx`)

| ID | Item | Where | Visibility |
|---|---|---|---|
| N1 | New session (`session.new`) | `index.tsx:212-219` | VISIBLE |
| N2 | Capabilities | `index.tsx:221-226` | VISIBLE |
| N3 | Messaging | `index.tsx:228-233` | VISIBLE |
| N4 | Artifacts | `index.tsx:237-243` | VISIBLE; SIMPLE-HIDDEN |
| N5 | Scheduled jobs | `index.tsx:245-251` | VISIBLE; SIMPLE-HIDDEN |
| N6 | Contributed nav rows (e.g. Kanban) | `index.tsx:419-443` | plugin-dependent |
| N7 | Sessions / Bots tabs (Bots pane stacked with Sessions) | `plugins/hermes-bots/plugin.tsx:467-509` | VISIBLE |
| N8 | Profile rail and profile switcher | `index.tsx:161`, `profile-switcher.tsx` | VISIBLE |
| N9 | Session search (full-text) | `index.tsx:15-16` | VISIBLE |
| N10 | Filter menu | `SidebarFilterMenu`, `index.tsx:156` | VISIBLE |
| N11 | Pinned sessions | `index.tsx:1570+` | VISIBLE |
| N12 | Recent sessions list | `SidebarSessionsSection`, `index.tsx:194` | VISIBLE |
| N13 | Gateway profile groups | `gateway-groups.tsx` | VISIBLE |
| N14 | Projects: overview, entered project, back row, project menu, worktrees; "New project" | `app/chat/sidebar/projects/*` (`overview-row.tsx`, `entered-content.tsx`, `project-menu.tsx`, `worktree-dialog.tsx`); "New project" is wired from `sidebar/index.tsx` and `app/contrib/wiring.tsx` | VISIBLE |
| N15 | Messaging platform rows | `index.tsx:121-122` | VISIBLE |
| N16 | Cron jobs section | `cron-jobs-section.tsx` | VISIBLE |
| N17 | Load more | `load-more-row.tsx` | VISIBLE |
| N18 | Screen portal on profile group header (Bots) | `plugins/hermes-bots/plugin.tsx:462-465`, `screen-portal.tsx` | VISIBLE |
| N19 | Sidebar collapse / right sidebar toggles (titlebar) | `app/shell/titlebar-controls.tsx` | VISIBLE |

## 3. Plugin surfaces

Bundled plugins come from `discoverBundledPlugins()` (`app/contrib/controller.tsx:453`). Runtime plugins in `~/.hermes/desktop-plugins` contribute to the same areas and are not part of this list.

**Bots** (`plugins/hermes-bots/plugin.tsx`):

| ID | Surface | Where |
|---|---|---|
| B1 | Bots roster pane (create, edit, delete, open) | `BotsPane`, `plugin.tsx:467-509`, `roster-pane-dialogs.tsx` |
| B2 | Create bot dialog; edit profile dialog | `create-dialog.tsx`, `edit-profile-dialog.tsx` |
| B3 | Bot chat empty state | `BotChatEmpty`, `plugin.tsx:752-757`, `chat-empty.tsx` |
| B4 | Routines pane (per-bot cron) when Bot Mode owns the workspace | `plugin.tsx:524-548, 565-748`, `cron.tsx` |
| B5 | Group chat workspace (room, members, attachments, settings, approvals) | `canonical-group-*.tsx`, `group-chat-view.tsx`, `group-room-ui.tsx` |
| B6 | Skills hub picker (bot profile) | `skills-hub.tsx` |
| B7 | MCP setup (bot) | `mcp-setup.tsx` |
| B8 | `@` completions in the composer (incl. OK11) | `plugin.tsx:147-149` |
| B9 | Palette "New Bot…" | `plugin.tsx:760-774` |
| B10 | Composer middleware (`/new` → `/compact` in a canonical bot chat) | `plugin.tsx:783-826` |
| B11 | Pet | `pet.tsx`; HIDDEN, LOCKED off (`okvevo-locked-prefs.ts:13-22`) |

**Kanban** (`plugins/kanban/plugin.tsx`, `defaultEnabled: false`, so off unless the user enables it):

| ID | Surface | Where |
|---|---|---|
| K1 | Board page `/kanban` with board switcher header | `plugin.tsx:107-113`, `board-switcher.tsx` |
| K2 | Sidebar nav row | `plugin.tsx:125-128` |
| K3 | Status bar in-flight count | `plugin.tsx:115-119` |
| K4 | Palette "open board" / "new task"; keybind `kanban.newTask` | `plugin.tsx:131-150` |

**Core panes** (`controller.tsx:194-292`): P1 sessions, P2 workspace, P3 terminal, P4 files, P5 review. P6 transcript directive `::preview` (`controller.tsx:347-352`).

## 4. Settings (`app/settings/index.tsx:284-452`)

Default tab on public builds is **Billing**, because Model is hidden (`settings-ui-policy.ts:67`, `index.tsx:127`). Footer: Export config / Reset config (`index.tsx:546+`). `?tab=mcp` redirects to Capabilities (`moved-tabs.ts`).

| ID | Tab | Route id | Public |
|---|---|---|---|
| S1 | Model | `config:model` | HIDDEN (public) |
| S2 | Chat | `config:chat` | HIDDEN (public) |
| S3 | Appearance | `config:appearance` | HIDDEN (public) |
| S4 | Workspace | `config:workspace` | HIDDEN (public) |
| S5 | Memory & Context | `config:memory` | HIDDEN (public) |
| S6 | Safety | `config:safety` | VISIBLE |
| S7 | Browser | `config:browser` | VISIBLE |
| S8 | Voice | `config:voice` | VISIBLE (only `tts.edge.voice`, `voice.max_recording_seconds` shown) |
| S9 | Advanced | `config:advanced` | VISIBLE tab with five VISIBLE subsections (P1.6 screens `27*`): Desktop & startup, Agent limits, Tool access, Terminal backend, Output limits. The `advanced` keys hidden by `settings-ui-policy.ts:99, 111` are a different set |
| S10 | Providers (+ `pview:*`) | `providers` | HIDDEN (public) |
| S11 | Gateway / Connections | `gateway` | HIDDEN (public); remote modes also hidden by `LOCAL_ONLY_V1` (`gateway-settings.tsx:1063-1072, 1483-1484`) |
| S12 | Web access | `web-access` | HIDDEN (public) |
| S13 | Keybinds | `keybinds` | HIDDEN (public) |
| S14 | Tools & Keys (+ `kview:*`) | `keys` | HIDDEN (public); `FAL_KEY`, `TAVILY_API_KEY`, image/video rows hidden (`keys-settings.tsx:79-94`) |
| S15 | Vault | `vault` | VISIBLE |
| S16 | Notifications | `notifications` | VISIBLE |
| S17 | Billing: overview and plans (`bview`) | `billing` | VISIBLE |
| S18 | Sessions (archived) | `sessions` | VISIBLE |
| S19 | Plugins | `plugins` | HIDDEN (public) |
| S20 | About | `about` | VISIBLE |

**Config controls** (`app/settings/constants.ts` `SECTIONS:710-869`, shown when the section is visible and `isConfigKeyVisible(key)`):

- **Model** (`711-724`): `model_context_length`, `fallback_providers`, `delegation.*`.
- **Chat** (`726-731`): `display.personality`, `timezone`, `display.show_reasoning`, `agent.image_input_mode`.
- **Workspace** (`739-755`): `terminal.cwd`, `desktop.repo_scan_*`, `code_execution.mode`. HIDDEN (always): `desktop.repo_scan_roots`, `desktop.repo_scan_exclude_paths`, `terminal.persistent_shell`, `terminal.env_passthrough`, `file_read_max_chars` (`settings-ui-policy.ts:40-49`).
- **Safety** (`757-765`): `approvals.*`, `security.*`, `checkpoints.enabled` VISIBLE. HIDDEN (public): `command_allowlist`, `security.redact_secrets`. LOCKED: `security.redact_secrets = true` (`settings-ui-policy.ts:264-267`).
- **Browser** (`767-771`): `browser.use_real_profile`, `browser.allow_private_urls`, `browser.auto_local_for_private_urls`.
- **Memory & Context** (`773-789`): memory, compression and context keys.
- **Voice** (`797-845`): public shows `tts.edge.voice`, `voice.max_recording_seconds` only. LOCKED: `tts.provider = edge`, `stt.enabled`, `stt.echo_transcripts`, `voice.record_key` (`ctrl+b` Mac, `ctrl+space` Windows) (`settings-ui-policy.ts:269-287, 337`).
- **Advanced** (`847-868`): toolsets, terminal backends, tool output limits, agent limits, `updates.non_interactive_local_changes`. Not hidden on public: the S9 tab shows five subsections (see the S9 row and "To confirm"; P1.6 screens `27*`).

**Appearance rows** (`settings-manifest.ts:57-148`, `isAppearanceSettingVisible`): language, theme, UI scale, chat font, interface mode, session density, tab strip, tray, translucency, file browser, composer popout, bubble opacity, text direction, thread timeline, reactions, vibe hearts, tool view, code diffs, reasoning, pet, tips, tours, resume session, model pricing.
- HIDDEN (always): `appearance.backdrop`, `appearance.embeds`, `appearance.intro-splash` (`settings-ui-policy.ts:52-57`).
- HIDDEN (public): `appearance.intro`, `appearance.language`, `appearance.session-density`, `appearance.tab-strip`, `appearance.tool-view` (`settings-ui-policy.ts:115-122`).
- LOCKED on boot: intro splash on, embeds always, backdrop off, reactions, tips, tours, vibe hearts, reasoning collapsed, composer popout gestures, zoom 110% (`settings-ui-policy.ts:323-355`).

## 5. Dialogs and overlays (`app/contrib/wiring.tsx:1280-1435` unless noted)

| ID | Dialog / overlay | Where |
|---|---|---|
| D1 | Remote display banner | `1281` |
| D2 | Desktop install / first-run backend choice (remote options HIDDEN by `LOCAL_ONLY_V1`) | `1282`, `components/desktop-install-overlay.tsx` |
| D3 | Desktop onboarding overlay; skip-setup control | `1284-1293`, `components/onboarding/index.tsx`, `onboarding/skip-setup.tsx` |
| D4 | Onboarding end | `1295` |
| D5 | Shared metrics consent | `1297-1301` |
| D6 | Free tier / sign-in dialog | `1306` |
| D7 | Model picker overlay | `1307-1313` |
| D8 | Session picker overlay | `1314` |
| D9 | Model visibility overlay | `1315-1320` |
| D10 | Updates overlay; update hold | `1321`, `1324` |
| D11 | Gateway connecting; startup overlay | `1322`, `1323` |
| D12 | Command palette | `1325` |
| D13 | Plugin install modal | `1326` |
| D14 | Pet generate (pet off on OkVevo) | `1327`; HIDDEN |
| D15 | Session switcher | `1328` |
| D16 | File action dialogs | `1329` |
| D17 | MCP install deep link | `1330` |
| D18 | Remote folder picker | `1331` |
| D19 | Find in page bar | `1332` |
| D20 | Notification stack (toasts) | `1409` |
| D21 | Confirm dialog host | `1412` |
| D22 | Send diagnostics | `1416`, `components/send-diagnostics-dialog.tsx` |
| D23 | External open failed | `1420` |
| D24 | Floating pet | `1424`; HIDDEN |
| D25 | Tips / coach marks | `1429` |
| D26 | Persistent terminal host | `1433-1435` |
| D27 | Boot failure (OK12) | `components/boot-failure-overlay.tsx` |
| D28 | Credit / plan step-up | `app/settings/billing/use-step-up.ts` |
| D29 | New project; worktree dialog | `app/chat/sidebar/index.tsx`, `app/chat/sidebar/projects/worktree-dialog.tsx` |
| D30 | Secondary windows: HUD / quick entry, wake indicator, pet overlay | `main.tsx:86-91` |

## 6. Command palette (`app/command-palette/index.tsx:770-1450`, `contrib.ts`)

- **CP1 Navigation:** `nav-new`, `nav-new-window`, `nav-settings`, `nav-skills`, `nav-messaging`, `nav-artifacts`, `nav-cron`, `nav-profiles`, `nav-agents`, `nav-starmap`, plus contributed nav.
- **CP2 Command Center:** `cc-sessions`, `session-import`, `cc-system`, `cc-usage`, `cc-restart-gateway`, `cc-update-hermes`, `cc-reload-window`, `cc-open-browser`.
- **CP3 Appearance:** `appearance-theme`, `appearance-mode`, `appearance-pets`, `appearance-generate-pet`.
- **CP4 Settings:** `set-config-${section}`, `set-${tab}`, settings search hits `sp-*`, `goto-*`, `open-folder-*`. The palette follows the same visibility policy as the Settings tabs.
- **CP5 Capabilities:** `cap-skills`, `cap-toolsets`, `cap-connectors`, `cap-plugins`.
- **CP6 Theme and mode search:** `search-theme-*`, `search-mode-*`.
- **CP7 Sessions:** `pinned-*`, `session-*`, `archived-*`.
- **CP8 MCP:** `mcp-${name}`.
- **CP9 Projects:** `project-open-folder`, `project-*`, `worktree-*`.
- **CP10 Core registry** (`controller.tsx:303-443`): `plugins.reload`, `layout.reset`, toggles for status bar, profile rail, simple mode and tabs, `keybinds.panel`, `profile.export`, `profile.import`, layout edit mode. Layout editor / flip panes **hidden by product decision (Karan, 2026-12-03)** — `$okvevoLayoutLock` + `$layoutEditMode` no-op.
- **CP11 Plugin commands:** `hermes-bots.new-agent`, `kanban.open`, `kanban.newTask`.
- **CP12 Palette pages:** `settings`, `theme`, `pets` (`store/command-palette.ts:19-27`).

## 7. Context menus

| ID | Menu | Where |
|---|---|---|
| M1 | Shell right-click: new chat, new window, command palette, toggle status bar / profile rail / tab strip, settings, check for updates | `app/context-menu/shell-menu-items.tsx:17-97` |
| M2 | Session row: open in new tab / window / terminal, rename, pin, read/unread, branch, export, reload/close zone, archive, delete, hide tab bar | `app/chat/sidebar/session-actions-menu.tsx:312-537, 602+` |
| M3 | Sidebar filter, project and split menus | `filter-menu.tsx`, `project-menu.tsx`, `split-submenu.tsx` |
| M4 | Pane chrome menus (terminal, file browser, preview) | pane shells |
| M5 | Status bar cwd menu: copy, reveal | `use-statusbar-items.tsx:594-614` |
| M6 | Native app menu: OkVevo (About, Check for Updates, Services, Hide, Quit); File (New Window, Open Folder…, Close); Edit; View (Reload, Force Reload, DevTools, Actual Size, Full Screen); Window; Help | `electron/main.ts:6436-6553` |
| M7 | Tray: Show OkVevo, Quit | `electron/minimize-to-tray.ts:189-192` |

## 8. Keyboard shortcuts (`lib/keybinds/actions.ts`)

Rebindable `KEYBIND_ACTIONS` (`137-281`):
- **KB1 Composer:** `composer.focus`, `composer.modelPicker`, `composer.voice` (LOCKED on public, `settings-ui-policy.ts:337`), `composer.dictate`, `composer.reasoningUp`, `composer.reasoningDown`.
- **KB2 Profiles:** `profile.default`, `profile.switch.1-18`, `profile.next`, `profile.prev`, `profile.toggleAll`, `profile.create`.
- **KB3 Session:** `session.new`, `session.newTab`, `session.newWindow`, `session.next`, `session.prev`, `session.slot.1-9`, `session.focusSearch`, `session.togglePin`, page scroll, `session.archive`, `workspace.newWorktree`, `workspace.openFolder`.
- **KB4 Navigation:** `nav.commandPalette`, `nav.commandCenter`, `nav.settings`, `nav.profiles`, `nav.capabilities`, `nav.messaging`, `nav.artifacts`, `nav.cron`, `nav.agents`.
- **KB5 View:** sidebar, right sidebar, status bar, tab strip, profile rail, simple mode, review, files, browser, HUD, terminal family, pane flip, close/reopen tab, find in page / next / previous, theme toggle `shift+x`, `keybinds.openPanel`; tab slots `view.tabSlot.1-9`. Pane flip **hidden by product decision (Karan, 2026-12-03)** (`view.flipPanes` cleared).
- **KB6 Contributed:** `layout.editMode`, `kanban.newTask`; plugin-allowed actions `PLUGIN_APP_ACTIONS` (`288-313`). `layout.editMode` **hidden by product decision (Karan, 2026-12-03)** (listen forces false).

**KB7 Read-only** (`KEYBIND_READONLY`, `403-433`): send, newline, steer, queue (`mod+enter`), mention `@`, slash `/`, help `?`, history arrows, escape, `mod+l`, terminal copy/paste, HUD `mod+shift+g`.

## 9. Status bar (`app/shell/hooks/use-statusbar-items.tsx:514-793`)

On public builds the status bar is **on** at boot so leftover `false` prefs clear (`settings-ui-policy.ts` sets `$statusbarVisible` true). CSS hides every item except the approval menu and version chip (G3). It is always hidden in the onboarding solo layout (`surfaces.tsx:111`).

Items (IDs SB1–SB21): `command-center`, `gateway-switcher`, `profile-switcher`, `gateway-health`, `free-tier` (opens D6), `workspace-cwd` (M5), `agents`, `cron`, `webhooks`, `running-timer`, `context-usage` (with popover), `cache-hit-rate`, `tokens-per-second`, `session-timer`, `plan-usage`, `terminal`, `version-client`, `version-backend` (`119-128`), approval mode menu, system resources, contributed left/right items. **Other items** hidden by product decision (Karan, 2026-12-06); the bar is kept with **two** visible affordances (approval + version).

## 10. Tool cards (`components/assistant-ui/thread/message-parts.tsx:124-132`)

| ID | `TOOL_CARDS` key | Component |
|---|---|---|
| TC1 | `clarify` | `ClarifyToolPart` |
| TC2 | `delegate_task` | `DelegateToolPart` |
| TC3 | `image_generate` | `ImageGenerateTool` |
| TC4 | `manage_catalog` | `CatalogInstallTool` |
| TC5 | `manage_connections` | `ConnectionsToolPart` |
| TC6 | `set_theme` | `ThemeToolPart` |
| TC7 | `setup_beat` | `SetupBeatToolPart` |

Also card-classified, though not in `TOOL_CARDS`: file edits `edit_file`, `patch`, `write_file` (TC8, diff card, `lib/tool-render-class.ts:11-15`), and the generic tool-call fallback card for every other tool (TC9).

## 11. Approvals and prompts

| ID | Type | Where |
|---|---|---|
| AP1 | Tool approval choices `once` / `session` / `always` / `deny`, inline or floating | `components/assistant-ui/tool/approval.tsx:45-76`, `store/prompts.ts` |
| AP2 | Approval modes `manual` / `smart` / `off` (status bar menu and Safety settings) | `app/settings/constants.ts:236`, `approval-mode.ts` |
| AP3 | Clarify question: pending, settled, undelivered notice | `clarify/pending.tsx`, `settled.tsx`, `undelivered-notice.tsx`, `store/clarify.ts` |
| AP4 | Setup beat (onboarding questions in chat) | `store/setup-beat.ts` |
| AP5 | Bot group approvals (allow once for the pending request) | `plugins/hermes-bots/canonical-group-approval.ts` |
| AP6 | Connection / catalog consent (TC4, TC5) | tool cards |
| AP7 | Embed consent; LOCKED `always` | `store/embed-consent.ts`, `settings-ui-policy.ts:331` |

## 12. Sign-in, billing, onboarding

| ID | Surface | Where |
|---|---|---|
| A1 | Titlebar Sign in / Sign out (OK1) | `app/shell/titlebar-controls.tsx:266-267` |
| A2 | Free tier sign-in dialog (D6), also from status bar `free-tier` | `wiring.tsx:1306`, `use-statusbar-items.tsx:575` |
| A3 | Billing overview: credits, usage, plan, top-up, open portal | `app/settings/billing/index.tsx` |
| A4 | Billing plans catalog (`bview=plans`) | `billing/index.tsx:57-58` |
| A5 | Billing notices (credit warnings) | `lib/okvevo-billing-listener.ts` |
| A6 | First-run install / backend choice (D2) | `components/desktop-install-overlay.tsx` |
| A7 | Onboarding overlay and skip (D3) | `components/onboarding/` |
| A8 | Intro greeting and wordmark (OK8) | `components/chat/intro.tsx`, `wordmark.tsx` |
| A9 | Onboarding solo chat (status bar hidden) | `surfaces.tsx:111` |
| A10 | Shared metrics consent (D5) | `wiring.tsx:1297-1301` |

## 13. Empty, loading and error states

| ID | State | Where |
|---|---|---|
| E1 | Sidebar "No sessions yet" | `app/chat/sidebar/section-states.tsx:52-67` |
| E2 | Pinned empty | `section-states.tsx:76-86` |
| E3 | Project load failed | `section-states.tsx:92-106` |
| E4 | Corrupt session store notice | `section-states.tsx:119+` |
| E5 | Session list skeletons | `section-states.tsx:18-29` |
| E6 | Capabilities load error with retry | `app/capabilities/index.tsx:115-119` |
| E7 | Boot failure (OK12) | `components/boot-failure-overlay.tsx` |
| E8 | Gateway connecting / startup | D11 |
| E9 | Bot chat empty (B3) | `plugins/hermes-bots/chat-empty.tsx` |
| E10 | Clarify not delivered | AP3 |
| E11 | Shared `PanelEmpty` in overlays, Command Center, Messaging, Artifacts | `PanelEmpty` users |
| E12 | Assistant error bar (401 / 402 copy, OK4) | `assistant-message.tsx` |

## 14. Composer (`app/chat/composer/index.tsx`)

| ID | Feature | Where |
|---|---|---|
| C1 | Text input, send, queue, steer | `actions.ts:404-408` |
| C2 | Attachments: file, image, paste, screenshot | composer, `use-prompt-actions` |
| C3 | Model picker pill + menu (OK3) | `surfaces.tsx:132-144`, `app/shell/model-menu-panel.tsx` |
| C4 | Reasoning effort picker | `surfaces.tsx:147-158` |
| C5 | Voice: dictation, auto-TTS, voice conversation | `voice-menu.tsx`, `voice-fan.tsx`, `voice-engine-rows.tsx` |
| C6 | Wake word; LOCKED phrase `ok okvevo` | `settings-ui-policy.ts:306-308` |
| C7 | `@` mention menu (OK11, B8) | `plugins/hermes-bots/plugin.tsx:147` |
| C8 | Slash commands (`/`, `?` help; desktop verbs + gateway catalog) | `slash.ts`, `slash-desktop-commands.ts`, `utils.ts:583` |
| C9 | Composer popout; LOCKED gestures on | `settings-ui-policy.ts:325` |
| C10 | Status stack (voice live, queue, credits notice) | `composer/status-stack/` |
| C11 | Disclaimer below dock (OK10) | `composer-disclaimer.tsx` |
| C12 | Group room composer (B5) | `plugins/hermes-bots/group-room-ui.tsx:246+` |

## Screens to capture (P1.6 "before", P9.6 "after")

Public build, darwin, using the e2e fixtures (`setupMockBackend` / `setupNoProvider` from `e2e/fixtures.ts`). The mock-backend launch sets `OKVEVO_BUILD_CHANNEL=internal` in the test process (see `BASELINE-BRAND-LEAK.md`, P1.6 "Run:"); the renderer stays public. P9.6 "after" screens use the same setting:

1. New chat, empty (R1, A8, C3, C4, C11)
2. Session with messages, tool cards (TC1–TC9), an approval (AP1) and a clarify (AP3), including Mac and Windows `.hermes` paths
3. Sidebar: sessions (N1–N17), empty (E1), pinned
4. Bots pane (N7, B1), bot chat empty (B3), group chat (B5)
5. Capabilities (R3), Messaging (R4), Artifacts (R5)
6. Overlays: Command Center (R7), Agents (R6), Scheduled jobs (R8), Profiles (R9), Starmap (R11), Webhooks (R12), Session import (R13)
7. Settings, every public tab: S6 Safety, S7 Browser, S8 Voice, S9 Advanced, S15 Vault, S16 Notifications, S17 Billing overview and plans, S18 Sessions, S20 About
8. Command palette (D12); model menu (C3); reasoning menu (C4); `@` menu (C7); slash menu (C8)
9. Context menus: shell (M1), session row (M2)
10. Sign-in dialog (A2 / D6); titlebar signed in and signed out (A1)
11. First-run: install overlay (A6), onboarding (A7)
12. Boot failure (E7 / OK12)
13. Status bar toggled on (SB items)
14. Windows variants where the titlebar differs (window controls): captured on Windows by Karan or CI

## To confirm during P1.6 and P9

- Answered in P1.6: the public Advanced tab (S9) is not empty. It shows Desktop & startup (keep awake, disable F12 DevTools, external links, Quick Entry and its shortcut, run onboarding again), Agent limits (max agent steps, API retries, service tier), Tool access (enabled toolsets `hermes-cli`, tool-use enforcement), Terminal backend (execution backend, command timeout, Docker / Modal / Daytona image `nousresearch/hermes-sandbox:desktop`) and Output limits (terminal output, file page, line length, checkpoint).
- Answered in P1.6: the status bar is visible on a fresh public dev build (every `screens/before` screen). The boot lock (`settings-ui-policy.ts:336-340`) sets it off, but `$statusbarVisible` is mode-bound (`store/statusbar-prefs.ts:24`), which likely puts it back. Not verified on a packed build.
- The exact runtime slash-command list (gateway catalog + skills); C8 is checked by opening the menu, not by matching a fixed list. P1.6 screen `05-slash-menu` shows the list on a mock backend.
- Command Center sub-panels and preview-webview context menus were not walked line by line.
- Internal-channel-only surfaces (`OKVEVO_BUILD_CHANNEL=internal`) keep their current visibility; the parity spec runs on public.


## Upstream hook PR (later) — UI v4.7

- **G5 Messaging page card:** no stable page-root marker (route attr / ARIA landmark / heading / `:has()` on `ingress-url` is detail-only). Leave Messaging CSS unchanged until `data-slot="messaging-page"` lands upstream.
- **G12 uninstall trash line:** electron `native_removal_instructions` — leave unchanged this round.
