# OkVevo desktop UI/UX revamp — autonomous agent loop

You are the lead engineer on this job. Run it end to end as a self-continuing loop, verify every phase, and report back only when everything is done (or truly blocked).
**First action:** save this entire prompt verbatim to `docs/okvevo/ui-revamp/PROMPT.md`. Every loop iteration re-reads it.

## 0. Goal
Completely redesign how the OkVevo desktop app (Electron shell + React renderer in `apps/desktop`) looks and feels: colors, typography, icons, illustrations, motion, layout, copy, tool-call display and permission prompts. It must read as unmistakably OkVevo and share the OkVevo website's design language. Dark mode only. Zero feature loss. Zero backend change. Built so future upstream Hermes Agent merges stay smooth, and any new upstream UI gets OkVevo-styled before it ships.

## 1. Hard rules (the judge checks these every phase)
1. **Backend frozen.** No change to any Python file or anything the agent runs. Allowed paths only: `apps/desktop/**`, `brand/**`, `docs/okvevo/**`, `scripts/okvevo/**`, `.cursor/**`. The stop hook rejects anything else.
2. **Feature parity.** Every feature, screen, setting, menu item, shortcut, dialog, tool card and approval option that exists today stays and stays reachable. The current show/hide policy stays exactly as it is: `settings-ui-policy.ts`, `okvevo-locked-prefs.ts`, `OKVEVO_BUILD_CHANNEL` gating (`src/lib/build-channel.ts`), `LOCAL_ONLY_V1`. Don't unhide anything and don't hide anything.
3. **No upstream brand visible to users.** None of "Hermes", "Hermes Agent", "hermes-agent", "Nous", "Nous Research", `~/.hermes`, `.hermes`, `HERMES_*` may appear anywhere a user can see it. That covers text, tooltips, aria-labels, placeholders, alt text, window titles, native menus, tray, notifications, toasts, errors, empty states, onboarding, About, tool-call rows, tool output, approvals and terminal output.
   - This **replaces** the current exception that keeps "Built on Hermes Agent by Nous Research". Remove that line from the UI.
   - Keep upstream's MIT `LICENSE`/copyright notice shipped inside the app bundle, because the licence requires it, but don't display it.
   - Internal identifiers stay unchanged: package name `hermes`, `~/.hermes`, CLI, IPC/protocol names, CSS variable names, file names.
4. **No upstream visual identity.** Remove upstream's icons (Tabler, Codicons, and the few Lucide uses), the Collapse font / `@nous-research/ui` visuals, `nous*` theme values, Nous images, and upstream's signature motion.
   - Plumbing libraries stay: React, Tailwind, Radix/shadcn primitives, `motion`, assistant-ui, nanostores. They're invisible infrastructure, and replacing them would break upstream merges.
5. **Upstream-mergeable by construction** (the Brave/VSCodium pattern). Use these in order of preference:
   - (a) design tokens, CSS variables and the theme preset;
   - (b) the existing copy-override layer (`brand/locales/desktop/okvevo-overrides.ts` via `src/i18n/catalog.ts`);
   - (c) shadow override files (§4);
   - (d) last resort: edit an upstream file with the smallest possible diff, recorded in `docs/okvevo/PATCHES.md`.

   Follow `docs/okvevo/UI-CONTRACT.md` ("overrides, not edits").
6. **Shadow presentation only, never logic.** Never shadow stores, IPC, the gateway client, tool view-models (`tool/fallback-model/`), routing data or i18n catalogs. Behaviour, data, event handlers and every value sent to the backend stay identical.
7. **Dependencies.** Add only the new icon library and font files. No other new packages. Use pnpm only (npm is refused).
8. **Tests.** Never edit or delete upstream tests to make them pass.
   - If an upstream test fails purely because of an intentional visual or copy change, list it in the report with the test name and reason.
   - If it fails because behaviour changed, that's a regression: fix your code.
9. **Reference apps (Claude, Grok).** Borrow layout, hierarchy, spacing rhythm and interaction patterns only. Never copy their code, icons, logos, fonts, illustrations or copy text, and never produce a look close enough to be mistaken for theirs.
10. **Mac and Windows parity.** Handle Windows paths (`C:\Users\…`) and Windows title-bar controls; fonts must render on both.
11. **Industry-standard, documented approaches only.**
    - When unsure, follow upstream `apps/desktop/DESIGN.md` conventions, the okvevo-web design skills and this prompt. Don't invent architecture.
    - Make surgical changes; no refactors of unrelated code.
    - After Phase 0, don't stop to ask questions: take the most reasonable reading and log the assumption.
12. **Git.**
    - Work on branch `feat/okvevo-ui-revamp`, cut from the latest `origin/staging`.
    - Commit once per completed checklist item (Conventional Commits).
    - Never push to or merge into `staging`, `main` or `production`. Never force-push, never use `--no-verify`, never run `gh pr merge`.
    - At the end, push the branch and open a PR into `staging`. Karan merges.

## 2. Known facts about this repo (verify each; if one is wrong, trust the code and note the correction)
- **Renderer stack:** Electron 44, Vite 8, React 19 (+ React compiler), TypeScript, Tailwind v4 (`@theme inline` in `apps/desktop/src/styles.css`), shadcn "new-york" on `radix-ui`, `motion`, nanostores, `@assistant-ui/react`. HashRouter; routes are in `src/app/routes.ts`.
- **Theme:**
  - `src/themes/presets.ts` holds the locked dark `okvevo` preset (`DEFAULT_SKIN_NAME = 'okvevo'`).
  - The palette is also in `brand/nia.json`, and `presets.test.ts` asserts the two match.
  - The theme model in `src/themes/types.ts` includes typography.
- **Icons:** the alias module `src/lib/icons.ts` re-exports Tabler under lucide-style names. Codicons are used elsewhere.
- **Fonts:** Collapse comes from `@nous-research/ui` (`styles.css` @font-face and `lib/boot-failure.ts`).
- **Brand single sources** (per UI-CONTRACT):

  | What | Where |
  |---|---|
  | Colors | `themes/presets.ts` |
  | Orange | `brand/nia.json` |
  | Names | `okvevo/config/identity.json` |
  | Logos | `brand/` overlay (`brand/ASSET-SPEC.md`) |
  | Copy | `okvevo-overrides.ts` |

- **Tool calls:**
  - `src/components/assistant-ui/thread/message-parts.tsx` defines `MESSAGE_PARTS_COMPONENTS` and `TOOL_CARDS`.
  - The generic row is `tool/fallback.tsx` (`ToolFallback`, `ToolGroupSlot`), with its view-model in `tool/fallback-model/`.
- **Approvals and prompts:**
  - `tool/approval.tsx` (`PendingApprovalStack`, `ApprovalQueue`; choices once / session / always / deny) on top of `components/ui/card-stack.tsx`.
  - Sudo, secret and vault dialogs are in `components/prompt-overlays.tsx`.
  - The approval-mode menu is `app/shell/approval-mode-menu.tsx`.
  - Command output is `components/chat/terminal-output.tsx` and its siblings.
  - Approval copy lives in `src/i18n/*_approval.ts`.
- **Bots:** the `src/plugins/hermes-bots/` plugin covers the roster, group chat, canonical chat, create dialog, model picker, screen pane and skills hub.
- **Sessions and shell:** the sidebar is in `src/app/chat/sidebar/` and the shell in `src/app/shell/`.
- **Fork docs:** `docs/okvevo/{PATCHES,UI-CONTRACT,SYNC,DESKTOP-PARITY,FORK-INVENTORY,NOUS-TOUCHPOINTS,VENDOR-TOUCHPOINTS,TESTING}.md`.
- **Gates:** `scripts/okvevo/check_upstream_delta.sh`, `check_branding.py`, `check_vendor_keys.py`.
- **Visual contract:** `apps/desktop/e2e/okvevo-ui-contract.spec.ts` covers 6 screens with per-OS baselines (`maxDiffPixelRatio ≤ 0.01`). Packed end-to-end (e2e) tests live in `apps/desktop/e2e/okvevo/`.
- **Trap:** `--radius-scalar` silently scales every Tailwind `rounded-*` class. Use raw, unscaled CSS variables for radius-sensitive surfaces (composer, bubbles, HUD).

## 3. Inputs
- **Karan's references** (these override everything else on look and feel), all in `docs/okvevo/ui-revamp/references/`:
  - `sessions/`: normal chat sessions, Claude-style.
  - `bots/`: the Bots section, Grok-style.
  - `other/`: anything else, plus any new logo, app icon or loading art.
  - `BRIEF.md`: his per-screen instructions.
- **Website design language:** sibling repo `../okvevo-web` (Next.js).
  - Extract colors, fonts, radii, shadows, spacing and motion from its real source (global CSS, Tailwind theme, next/font), recording file:line for each.
  - Where the website and `brand/nia.json` differ, the website wins (e.g. orange `#ff6d1f` vs `#ff6f20`). Update the preset and `brand/nia.json` together, and list every change.
- **Design skills:** the Cursor skills used to build okvevo-web. Locate them (`../okvevo-web/.cursor/skills`, `.cursor/skills`, `~/.cursor/skills`, `.agents/skills`, `~/.agents/skills`, `.claude/skills`), read each SKILL.md, and follow them for every design decision so the app and website share one vibe.
- **rea** (reverse-engineering MCP + skill `reverse-engineer-anything`, already installed):
  - Use it to study the reference apps Karan points to in `BRIEF.md`. For Electron and web apps, use its target listing, page inspection, screenshot and scenario-capture tools to record layout structure, navigation, states and interaction flows.
  - rea yields structure and screenshots, not design tokens, so measure spacing and sizes from the screenshots.
  - Save evidence (text/JSON + screenshots only, no extracted code or assets) under `docs/okvevo/ui-revamp/references/evidence/`. Respect rea's usage terms.

## 4. Override mechanism (build once, in Phase 3)
1. First check whether the fork already has a source-override mechanism (look at the asset overlay `assetOverlay.root` in `brand/nia.json` and at `vite.config.ts`). If it can shadow modules, reuse or extend it.
2. Otherwise add the standard Vite plugin pattern (the idea behind Brave's `chromium_src`):
   - The overlay root `apps/desktop/src/okvevo/overrides/` mirrors the paths under `apps/desktop/src/`.
   - A fork-owned Vite plugin (`enforce: 'pre'`, `resolveId` using `this.resolve(source, importer, { skipSelf: true })`) swaps any resolved `src/<path>` for `src/okvevo/overrides/<path>` whenever that file exists.
   - An override can import the untouched original through a reserved prefix (e.g. `@upstream/…`) that bypasses the swap, so it can wrap the original instead of copying it.
   - Register the plugin in `vite.config.ts` (already fork-owned) with a one-line change.
3. Each override exports the same names with compatible prop types. Add a type-level contract check so `tsc` fails if upstream changes those exports.
4. Record every override in `docs/okvevo/PATCHES.md`, together with the upstream original's git blob SHA (secure hash) at the base upstream tag.
   - Extend `scripts/okvevo/check_upstream_delta.sh` (or add `scripts/okvevo/check_overrides.mjs` wired into the same gate) so it fails when an original's SHA changes.
   - That failure tells each future sync exactly which overrides must absorb upstream changes.
5. Global OkVevo styling lives in one fork-owned stylesheet (e.g. `src/okvevo/okvevo.css`), loaded after `styles.css`, that overrides variables and classes. Don't rewrite upstream `styles.css`.
6. Testing split:
   - Upstream unit tests keep testing the untouched upstream files.
   - The e2e and packaged builds test the overridden app.
   - Overrides get their own small tests.

## 5. Tool calls and permissions spec (Phase 8)
This follows the industry pattern of Claude Code, VS Code Copilot and Vercel AI Elements (`Tool` / `Confirmation`).

**Tool-call rows**
- One compact row per tool call, made of:
  - an OkVevo icon;
  - a human verb phrase from the existing view-model ("Reading invoice.pdf", "Running a command", "Searching the web");
  - a status: Running / Done / Failed / Waiting for your approval / Denied;
  - the duration.
- Rows are collapsed by default; expanding shows input and output.
- Consecutive calls are grouped into one collapsible summary (reuse `ToolGroupSlot` behaviour).
- Red is used only for real failures.
- The polished-status lines behave identically on every Bots surface: default bot, user bots, group chats and bot-to-bot DMs.

**Approval card**
- A plain-language headline of what will happen.
- The exact command or target in monospace.
- Any risk signal upstream already provides.
- Buttons mapped 1:1 to the existing choices: Allow once / Allow for this session / Always allow / Deny (with reason). Same handlers, IDs, keyboard shortcuts and queue order.
- Never drop information needed for a safe decision.

**Other prompts:** sudo, secret and vault dialogs and the approval-mode menu are restyled only. Never display or log secret values.

**Display sanitizer**
- One pure, fork-owned function (e.g. `src/okvevo/display-text.ts`) applied at render time in:
  - tool rows and tool output;
  - approvals and statuses;
  - errors (reuse `user-facing-error.ts` where it exists);
  - assistant message text.
- What it maps:
  - real data-folder paths to "OkVevo data" (derive the actual Mac and Windows locations from the code; don't guess);
  - internal tool names to their friendly labels;
  - stray "Hermes"/"Nous" words to OkVevo.
- Display only:
  - Stored messages, IPC payloads, approval responses and anything sent to the backend stay byte-identical.
  - Copy-to-clipboard copies the original text.
- Unit-test it with Mac and Windows path samples.

## 6. Loop setup (Phase 0)
Before writing these files, check cursor.com/docs/hooks for the exact current field names and adjust if needed. If `.cursor/hooks.json` already exists, merge into it.

`.cursor/hooks.json`
```json
{
  "version": 1,
  "hooks": {
    "stop": [{ "command": "node .cursor/hooks/ui-revamp-loop.mjs", "loop_limit": 120, "timeout": 30 }],
    "beforeShellExecution": [{ "command": "node .cursor/hooks/ui-revamp-guard.mjs", "timeout": 10 }]
  }
}
```

`.cursor/hooks/ui-revamp-loop.mjs`
```js
// Continues the UI-revamp loop until done. Inert unless .cursor/ui-revamp/ACTIVE exists.
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';

const root = process.env.CURSOR_PROJECT_DIR || process.cwd();
const state = join(root, '.cursor', 'ui-revamp');
const active = join(state, 'ACTIVE');
const reply = (o = {}) => { process.stdout.write(JSON.stringify(o)); process.exit(0); };

let input = {};
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch {}
if (!existsSync(active) || input.status !== 'completed') reply(); // not armed, user pressed Stop, or error

const owner = readFileSync(active, 'utf8').trim(); // bind the loop to one conversation
if (!owner) writeFileSync(active, String(input.conversation_id ?? ''));
else if (owner !== input.conversation_id) reply();

const sh = (c) => execSync(c, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
let outside = [];
try {
  const base = sh('git merge-base HEAD origin/staging');
  const allowed = /^(apps\/desktop\/|brand\/|docs\/okvevo\/|scripts\/okvevo\/|\.cursor\/)/;
  const changed = `${sh(`git diff --name-only ${base}`)}\n${sh('git ls-files --others --exclude-standard')}`;
  outside = changed.split('\n').filter((f) => f && !allowed.test(f));
} catch {}
if (outside.length) reply({ followup_message: `GUARDRAIL: files outside the allowed UI paths changed: ${outside.join(', ')}. Revert them (backend and other upstream-owned files stay untouched), log it in progress.md, then continue.` });

const pf = join(state, 'progress.md');
const progress = existsSync(pf) ? readFileSync(pf, 'utf8') : '';
const done = progress.includes('ALL_PHASES_DONE') && !progress.includes('- [ ]')
  && existsSync(join(root, 'docs', 'okvevo', 'ui-revamp', 'REPORT.md'));
if (done) { rmSync(active); reply(); }

const n = (input.loop_count ?? 0) + 1;
if (n > 110) reply({ followup_message: 'Loop budget reached. Finish the current item, write docs/okvevo/ui-revamp/REPORT.md (done / remaining / blockers), push the branch, open the PR into staging, then stop.' });
reply({ followup_message: `[OkVevo UI revamp · loop ${n}] Re-read docs/okvevo/ui-revamp/PROMPT.md, .cursor/plans/okvevo-ui-revamp.plan.md and .cursor/ui-revamp/progress.md. Do the next unchecked item only: implement, verify, run the ui-revamp-judge subagent at phase ends, commit, tick it, append one line to the run log. Blocked? Mark it "- [!] BLOCKED: <what you need from Karan>" and move to the next independent item.` });
```

`.cursor/hooks/ui-revamp-guard.mjs`
```js
// Blocks risky git commands while the loop is armed. Outputs {} otherwise so Cursor's normal approval setting applies.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.env.CURSOR_PROJECT_DIR || process.cwd();
let input = {};
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch {}
const cmd = String(input.command ?? '');
const rules = [
  [/git\s+push\b.*(--force|\s-f\b|\s\+)/, 'force-push'],
  [/git\s+push\b.*\b(staging|main|production)\b/, 'push to a protected branch'],
  [/gh\s+pr\s+merge\b/, 'merging a PR (Karan merges)'],
  [/git\s+reset\s+--hard\b/, 'hard reset'],
  [/git\s+clean\s+-\w*f/, 'git clean'],
  [/--no-verify\b/, 'skipping git hooks'],
];
const hit = existsSync(join(root, '.cursor', 'ui-revamp', 'ACTIVE')) && rules.find(([re]) => re.test(cmd));
process.stdout.write(JSON.stringify(hit
  ? { permission: 'deny', user_message: `Blocked: ${hit[1]}.`, agent_message: `ui-revamp guard blocked ${hit[1]}. Use a safe alternative (git merge --abort, git worktree remove).` }
  : {}));
```

`.cursor/agents/ui-revamp-judge.md`
```md
---
name: ui-revamp-judge
description: Strict read-only reviewer for the OkVevo UI revamp. Run at the end of every phase, before the phase commit.
model: inherit
readonly: true
---
Read docs/okvevo/ui-revamp/PROMPT.md (§1 hard rules), .cursor/ui-revamp/progress.md, docs/okvevo/ui-revamp/FEATURE-INVENTORY.md and the git diff since the previous phase commit. Check:
1. Nothing changed outside the allowed paths; no Python changed.
2. Nothing in the inventory was removed, hidden or made unreachable; the show/hide policy is unchanged.
3. No user-visible Hermes/Nous/.hermes text was added or left on the touched screens.
4. No upstream icons, fonts or visual identity remain on the touched screens.
5. Overrides were preferred over edits; every override and every upstream-file edit is in PATCHES.md with its SHA.
6. Overrides changed presentation only: same handlers, props, IPC and backend payloads.
7. This phase's verification actually ran and passed (evidence in the run log).
Reply PASS, or FAIL with file:line and the rule broken. Fix nothing yourself.
```

Also create:
- `.cursor/plans/okvevo-ui-revamp.plan.md`, with `isProject: false`, a mermaid diagram, the root cause / why, an explicit out-of-scope list and found → changed → verified sections.
- `.cursor/ui-revamp/progress.md`, holding the §7 phases expanded into iteration-sized checklist items (`- [ ]`), plus a run log. Write `ALL_PHASES_DONE` only at the very end.

Arm the loop last by creating an empty `.cursor/ui-revamp/ACTIVE` file. Then confirm in Cursor's Hooks output that the stop hook fired after your turn.

Loop discipline (Ralph-loop style):
- Every iteration re-reads the prompt, plan and progress files instead of relying on chat memory.
- One item per iteration: implement, verify, commit, tick.
- Blockers never stop the loop; log them and move on.

## 7. Phases (each phase ends: verify → judge PASS → commit → tick)

**P0 — Pre-flight and loop setup**
1. Save this prompt.
2. Run `git fetch --all --tags`, create the branch, and run `git config rerere.enabled true`.
3. Read `apps/desktop/AGENTS.md`, `apps/desktop/DESIGN.md`, the fork docs in §2 and the existing `.cursor/rules`.
4. Confirm the inputs exist: references with `BRIEF.md`, `../okvevo-web`, the design skills and the rea tools.
   - **If the references or okvevo-web are missing:** stop here without arming the loop, and tell Karan exactly what's missing and where to put it. This is the only allowed stop.
5. Create the loop files (§6) and arm the loop.

**P1 — Baseline and inventory (no UI changes)**
1. Install and build (pnpm). Run typecheck, lint, vitest, the UI-contract spec and the packed e2e. Record the pass/fail baseline in progress.md.
2. Write `docs/okvevo/ui-revamp/FEATURE-INVENTORY.md`, starting from `DESKTOP-PARITY.md` and `FORK-INVENTORY.md`. Cover:
   - every route (`routes.ts`), sidebar/nav item and plugin surface (Bots and every other built-in plugin);
   - every settings tab and control, marking which ones the policy hides;
   - dialogs and overlays, command-palette commands, context menus, keyboard shortcuts and statusbar items;
   - every `TOOL_CARDS` entry and approval/prompt type;
   - sign-in, billing/credits, onboarding/intro, and empty/loading/error states.
3. Take "before" screenshots of every inventory screen with Playwright Electron (`_electron.launch`), saved to `docs/okvevo/ui-revamp/screens/before/`.
4. Record a brand-leak baseline: every user-visible Hermes/Nous occurrence (rendered text, attributes, window and menu titles), with a count.
5. Merge drill (baseline):
   - Create a throwaway `git worktree` of this branch.
   - Fetch the latest upstream Hermes tag (remote name per `SYNC.md`) and run `git merge --no-commit <tag>`.
   - Record the conflicted files and their count, then run `git merge --abort` and remove the worktree.

**P2 — Design spec**
1. Read the design skills and extract the okvevo-web tokens (file:line).
2. Per screen, write `docs/okvevo/ui-revamp/REFERENCE-SPEC.md` from `BRIEF.md`, the images and the rea evidence. Cover:
   - layout regions and widths, spacing rhythm, type scale and hierarchy;
   - states: hover / focus / active / disabled / loading / empty / error;
   - interactions and animation.
3. Write `docs/okvevo/DESIGN-OKVEVO.md`, the fork's dark-only design contract:
   - color roles (surface / foreground / accent / border / state), type scale, radius, elevation, motion durations and easings;
   - icon rules, component recipes, and tool-call and approval recipes.
4. Screens with no reference are derived from the website and the design skills and marked "needs Karan's review".
5. **Verify:** a small contrast script (no new dependencies) passes WCAG 2.2 AA:
   - text 4.5:1;
   - large text 3:1;
   - UI components and focus indicators 3:1 against adjacent colors.

**P3 — Foundation**
1. Build the override mechanism (§4) and `okvevo.css`.
2. Set preset and `brand/nia.json` values from the website.
3. Bundle the website fonts locally with their licence files (confirm the licences allow bundling). Collapse must never render.
4. **Verify:**
   - The app builds and every screen renders, with only colors and fonts changed.
   - vitest and the contract spec pass, apart from the expected screenshot diffs.
   - The override SHA check passes.

**P4 — Icons and motion**
1. Choose the icon set:
   - Use okvevo-web's icon library unless it is Tabler, Codicons or Lucide.
   - Otherwise use Phosphor (`@phosphor-icons/react`, MIT licence).
2. Wire it in through an override of `src/lib/icons.ts` that keeps every alias name. Replace visible Codicon/Lucide uses through overrides.
3. Add motion tokens, `<MotionConfig reducedMotion="user">` and `prefers-reduced-motion` CSS.
4. Build new OkVevo thinking, streaming and loading animations per the spec, and give card-stack/approval choreography OkVevo timing.
5. **Verify:** the DOM on the touched screens contains no `.tabler-icon`, `.codicon` or `.lucide` elements, and a reduced-motion check passes.

**P5 — Shell and sessions** (Claude-style, from `references/sessions`)
- App frame and title bar: Mac traffic lights plus Windows controls.
- Sidebar and session list, new chat, composer, message list.
- Intro/empty state, model menu, statusbar.

**P6 — Bots** (Grok-style, from `references/bots`)
- Roster, bot profile, create dialog, canonical chat, group chat, bot DMs.
- Screen pane, skills hub, mentions.

**P7 — Everything else**
- Capabilities (skills, connectors, MCP, plugins, toolsets) and settings (including billing/credits and account).
- Sign-in, onboarding/intro splash, command palette, context menus, dialogs, toasts.
- The other plugin surfaces in the inventory, the boot-failure screen, and empty/loading/error states.

**P8 — Tool calls, approvals, prompts and the display sanitizer** (§5)

**P9 — Verification gate** (everything must pass)
1. **Typecheck, lint, vitest.** Upstream failures are allowed only for intentional visual/copy changes, and each one is listed.
2. **Parity:** new `e2e/okvevo/ui-parity.spec.ts` reaches every inventory item and asserts its key control is visible and enabled.
3. **Brand leak:** new `e2e/okvevo/no-upstream-brand.spec.ts`.
   - It walks every inventory screen plus a seeded session containing tool calls, approvals and outputs that include Mac and Windows `.hermes` paths.
   - It asserts no `/hermes|nous/i` in `innerText`; the `title`, `aria-label`, `placeholder` and `alt` attributes; the window title; or the native menu labels (read via `electronApp.evaluate`).
   - It asserts there are no `.tabler-icon`, `.codicon` or `.lucide` elements.
   - It reuses the existing e2e gateway mocks/fixtures (see `e2e/core/interactive-prompts` and the group-approval spec); don't invent a mock server.
   - `check_branding.py` must also pass.
4. **Accessibility:**
   - A keyboard-only pass through the main flows, with a visible focus indicator (WCAG 2.4.7) that is never obscured (2.4.11).
   - Targets of at least 24×24 CSS px (2.5.8).
   - The contrast script.
   - `@axe-core/playwright` only if it's already installed, with its `target-size` rule enabled.
5. **Visual contract:**
   - Intentionally regenerate the 6 darwin baselines.
   - Check whether `okvevo-ui-visual-baselines.yml` can regenerate the win32 baselines in CI. If yes, run it after opening the PR; if no, write exact manual steps for Karan.
   - Save "after" screenshots of every inventory screen to `screens/after/`.
6. **Packaged build:**
   - Build the packaged Mac app on the public channel (per `docs/okvevo/TESTING.md`) and run the packed e2e.
   - Inspect computed styles in the packaged app, not in dev mode.
7. **Merge drill again** (same method as P1). Conflicts must be no more than the baseline and limited to ledgered files; list them.
8. **Backend frozen:** `git diff --name-only origin/staging...HEAD` contains nothing outside the allowed paths, and no `.py` file outside `scripts/okvevo/`.

**P10 — Future-sync wiring and handover**
1. Update `UI-CONTRACT.md`: token sources, the override mechanism, the new e2e gates and the removed attribution line.
2. Update `SYNC.md`:
   - Run the override SHA check, then port any upstream changes into the overrides.
   - New upstream UI must be skinned through tokens/overrides before it merges; no Hermes UI ships un-reskinned.
   - Note that rerere is enabled.
3. Update `PATCHES.md` so the ledger matches the real diff. If the upstream-owned edit count is already over its cap on staging, report that; don't change it.
4. Add `.cursor/rules/okvevo-ui.mdc` (globs `apps/desktop/**`, under 500 lines) covering the §1 rules, the override order, where tokens/icons/copy live, and "no upstream UI ships un-reskinned". If an existing rule already describes the Hermes-vs-OkVevo differences, update that rule instead.
5. Write `REPORT.md`.
6. Push the branch and open the PR into `staging`, with the report summary as the PR body.
7. Add `ALL_PHASES_DONE`.

## 8. Final report — `docs/okvevo/ui-revamp/REPORT.md`
Write it in plain, non-technical language, and give the full form of every abbreviation (e.g. "e2e = end-to-end tests").

1. A one-paragraph summary.
2. Screen-by-screen before/after (image paths).
3. Found → Changed → Verified table, per phase.
4. Tests: commands run, pass/fail counts, and upstream tests failing for intentional reasons.
5. Merge drill: conflicted files before vs after.
6. Override and patch ledger summary.
7. Brand-leak result.
8. Decisions made where the references were silent (for Karan's review).
9. Blockers.
10. Manual steps for Karan, each spelled out (where to go, what to click, what to type). At minimum: testing the PR's packaged Mac and Windows builds.

Then post a short summary in chat.

## 9. Out of scope
- The Python agent.
- The real upstream sync (only the drill is in scope).
- okvevo-web changes.
- New features.
- Billing/credit logic.
- Electron main-process behaviour beyond window chrome.
- New app icon, installer or loading-GIF art, unless it is provided in `references/other/`.

Update Graphify and use Graphify to skim through the codebase. Follow the prompt completely. Do not skip anything. Use industry-standard approach only.

---

# Addendum 1

ADDENDUM TO PROMPT.md. Append this verbatim to the end of docs/okvevo/ui-revamp/PROMPT.md when you save it. Where it conflicts with PROMPT.md, this addendum wins.

A. References are already in place
- Karan's images are in docs/okvevo/ui-revamp/references/sessions/ (normal chat sessions, Claude-style) and references/bots/ (Bots section, Grok-style). Skip the copy step (P0 step 5). other/ is optional.
- First action, before any commit: create docs/okvevo/ui-revamp/references/.gitignore containing `*`, `!.gitignore`, `!BRIEF.md`. Then confirm git status --porcelain shows no image or evidence file. The repo is public.
- If BRIEF.md is missing, don't stop. Write references/BRIEF-DRAFT.md describing what each image shows, mark it "needs Karan's review", and continue.

B. Look-and-feel precedence
1. Karan's BRIEF.md and images.
2. OkVevo-web (Nia/okvevo-web) and its design skills. Every color, font, radius, shadow, spacing scale and motion feel comes from here. Dark mode only. The app must feel like the OkVevo website.
3. The Claude desktop and Grok app teardown, for structure and behaviour only: layout regions, hierarchy, spacing rhythm, component anatomy, states, interaction flows and motion timing. Never their colors, fonts, icons, illustrations, copy or code.

C. Reference teardown with rea in Phase 2, done clean-room
Clean-room is the standard practice for studying other products without copying them: one role examines the reference and writes a spec in its own words, and the builder works only from that spec.
- Create .cursor/agents/ui-reference-analyst.md (model: inherit).
  - Only this subagent uses rea (skill reverse-engineer-anything). It reads that skill's SKILL.md first and uses its real tool names.
  - It writes only docs/okvevo/ui-revamp/REFERENCE-SPEC.md and files under references/evidence/.
  - The main agent builds only from REFERENCE-SPEC.md, BRIEF.md and Karan's images. It never opens rea output or extracted files.
- Work on copies only. Copy each app bundle into ~/rea-work/okvevo-refs/, outside the repo. Never modify, patch, re-sign or change fuses on the installed apps, and never bypass any protection.
- Claude desktop (/Applications/Claude.app, Electron):
  - Static: run rea's JavaScript/Electron analysis on the copied app.asar (analyze_javascript_application → inspect_analysis_view → trace_application_feature). Trace these areas: sidebar/session list, new chat, composer, message streaming, tool-call rows, permission/approval prompts, settings.
  - Runtime: check fuses with inspect_electron_fuses. Only if remote debugging is allowed, relaunch with: open -a Claude --args --remote-debugging-port=9222. Then use list_electron_targets and capture_web_screenshot / capture_browser_scenario to capture and measure each state. If it isn't allowed, skip runtime capture.
- Grok app: first check whether it is Electron (Contents/Resources/app.asar) or native.
  - Electron: same method as Claude, focused on the Bots/agents areas.
  - Native: don't decompile it, because native code gives no usable layout. Use Karan's bots/ images plus window screenshots of the running app (screencapture -l <windowID>).
- REFERENCE-SPEC.md, per screen, written in our own words with numbers:
  - layout regions and widths;
  - spacing (px), type scale (size/weight), radii;
  - component anatomy;
  - every state (empty, typing, streaming, tool running/done/failed, awaiting approval, denied, error, loading);
  - interaction flow and motion (duration in ms, easing).
- Never bring into the repo: their source code, CSS, class or component names, SVGs/icons, fonts, images, illustrations, copy text or animation code. Screenshots and rea output stay in the gitignored references/evidence/ and in ~/rea-work/.
- When REFERENCE-SPEC.md is done, delete ~/rea-work/okvevo-refs/.
- Add judge check 8: FAIL any phase whose diff contains strings, class names, SVG paths or assets traceable to Claude or Grok.

D. Translate, don't trace
Map each REFERENCE-SPEC.md screen onto OkVevo tokens and components from DESIGN-OKVEVO.md, with OkVevo icons and OkVevo copy. The finished screens must read as OkVevo-web's design, not as Claude or Grok.

---

# Addendum 2

ADDENDUM 2. Append it verbatim to docs/okvevo/ui-revamp/PROMPT.md after Addendum 1. It wins over everything earlier on conflict, and the judge enforces it.

A. Look and feel
- The result must feel premium and easy to use, matching Karan's references in structure and polish.
- Dark mode only, always. No light theme and no theme switcher.
- Every color, style, vibe, spacing scale, radius, shadow and motion feel comes from the OkVevo-Web repo (Nia/OkVevo-Web) and its design skills.
- Every surface the user sees is OkVevo-designed: loading/boot screen, intro splash, boot-failure screen, empty/loading/error states, dialogs, toasts, menus, tooltips, scrollbars, tool calls, approvals, settings, Bots, sessions. Nothing may look like Hermes.

B. Font: Ubuntu only
- Ubuntu is the only typeface in the whole app. Code blocks, terminal output and command text use Ubuntu Mono, from the same family, because code needs fixed-width characters.
- Reuse the Ubuntu files already bundled in the app, or bundle them locally with the Ubuntu Font Licence. No network font loading.
- Remove every other font-family from what renders, including Collapse, the system stack and JetBrains Mono.
- P9 adds a Playwright check: on every inventory screen, each visible element's computed font-family resolves to Ubuntu or Ubuntu Mono only.

C. No Hermes UI is reused
- No Hermes visual component, block, layout or template is reused or restyled. Every presentation component the user sees is built new for OkVevo inside src/okvevo/overrides/, including OkVevo's own versions of the styled components/ui/* pieces.
- An override may import only non-visual upstream code: stores, hooks, IPC, view-models, i18n and types. It may also use headless Radix primitives for accessibility behaviour. Never import upstream visual components through @upstream/ or any other route.
- Behaviour, data and backend calls stay identical (rule 6), so upstream syncs stay clean.
- Judge check 9: FAIL any OkVevo presentation file that imports an upstream visual component, and any rendered font other than Ubuntu or Ubuntu Mono.

D. Asking Karan for components
- Don't stop the loop to ask. Build every component OkVevo-native from the OkVevo-Web design.
- If a premium component or block from Karan would clearly improve a screen, add it under "REQUESTS FOR KARAN" in progress.md (what it is, which screen, why) and keep going.
- Anything Karan adds to Nia/okvevo-ui-references/other/ gets copied into references/ and used from the next round on.

---

# Addendum 3

ADDENDUM 3 (Karan, 2026-12-01). Append after Addendum 2. **It wins over Addendum 2 C on conflict.** Every other Addendum 2 rule stays. The ui-revamp-judge and `scripts/okvevo/check_overrides.mjs` enforce this.

## A. Theme layer first (industry-standard order)

1. For every large Hermes shell (sidebar, composer, bubbles, intro, model pills, statusbar, and the same kind of file in P6–P8), style through OkVevo tokens and `okvevo.css`. Remap token values and add selectors there instead of swapping classes inside Hermes files.
2. Revert in-place class swaps in those upstream shells wherever the token/CSS layer gives the same visual result, so those files go back to upstream content.
3. Where a remap would wrongly change other screens, keep the smallest possible class edit, record it in `docs/okvevo/PATCHES.md`, and mark it in `.cursor/ui-revamp/progress.md`.
4. Write a full OkVevo override component only where the reference design needs a **layout or structure** the token layer cannot produce (new structure, not just a new look). **Never mirror Hermes files wholesale.**

## B. Shell waiver (judge checks 5 and 9)

1. Maintain a **shell waiver list** in `.cursor/ui-revamp/progress.md` naming each waived file and its reason.
2. Waived shells **PASS** judge checks 5 and 9 when:
   - styling comes from OkVevo tokens / `okvevo.css` (plus any PATCHES-listed micro edits), and
   - the visible result is fully OkVevo (Ubuntu only, OkVevo palette and icons, no user-visible Hermes/Nous text).
3. `scripts/okvevo/check_overrides.mjs` treats waived shells as exempt from “must be a full override mirror”; it still enforces the import gate and SHA ledger for real overrides under `src/okvevo/overrides/`.

## C. Circuit breaker (no-progress definition)

1. **Progress** means: the `[x]` count in `progress.md` rose, **or** a commit changed files outside `.cursor/ui-revamp/`.
2. Rounds that only log BLOCKED or “waiting” **do not commit** and **do not count as progress**.
3. Three no-progress stops in a row → CIRCUIT OPEN, log what is needed, stop follow-ups.
4. Self-test both cases (progress resets streak; three idle stops open the circuit).

## D. Post-launch rewrite log

Keep a “post-launch: full OkVevo rewrite candidates” list in `docs/okvevo/ui-revamp/REPORT.md`, screen by screen, for a later native rewrite. Waiver is interim, not the end state.

---

## Precedence

Addendum 3 wins over Addendum 2 C on conflict. Then Addendum 2 wins over everything earlier, then Addendum 1 over the original prompt. The ui-revamp-judge enforces Addenda 1–3.

Phase 0 decisions made with Karan (see `.cursor/plans/okvevo-ui-revamp.plan.md`): hooks are registered only in `Nia/.cursor/hooks.json` (not in this worktree), npm replaces pnpm (the repo pins npm 12 via `engines` + `engine-strict`), and the branch is cut from `okvevo/staging` (the fork remote), not `origin/staging`.
