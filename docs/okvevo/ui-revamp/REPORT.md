# OkVevo UI revamp — final report

Status: **complete** (`ALL_PHASES_DONE`).

## 1. Summary

We rebuilt the OkVevo desktop look so the app matches the OkVevo brand (charcoal, orange `#ff6d1f`, sand, Ubuntu type) without renaming the Hermes wiring under the hood. Screens use design tokens and optional Vite overrides; Hermes / Nous / Nia stay out of customer-facing text. Gates cover inventory parity, brand leak, fonts, accessibility, screenshot baselines (UI-CONTRACT = visual contract pictures), and a packaged build from continuous integration (CI).

## 2. Screen-by-screen before / after

Before: `docs/okvevo/ui-revamp/screens/before/` (40 PNG files)  
After: `docs/okvevo/ui-revamp/screens/after/`  
Manifest: `screens/after/manifest.json` — **37 reached**; screens **08–10** skipped (mock harness one-send limit).

Pair any `NN-*.png` in both folders. Highlights: new chat / intro, model and slash menus, settings billing, bots, first-run, boot failure.

## 3. Found → Changed → Verified (per phase)

| Phase | Found | Changed | Verified |
| --- | --- | --- | --- |
| P0–P1 | Staging baselines red; 40 before screens; merge drill 18 conflicts | Inventory, brand-leak, merge-drill docs | Judge PASS; branch pushed |
| P2 | Need structure specs + tokens | `REFERENCE-SPEC-sessions.md`, `REFERENCE-SPEC-bots.md`, `DESIGN-OKVEVO.md` §11–13, contrast script | Contrast 34/34; judge PASS |
| P3 | No Vite override path; mixed fonts | Overrides plugin, `okvevo.css`, Ubuntu faces, brand orange sync | Vitest 48/48; judge PASS |
| P4 | Lucide / Codicon in UI | Phosphor icons, motion tokens, Loader | Banned-icon DOM check; judge PASS |
| P5 | Chrome still Hermes | Button/dialog/titlebar/sidebar/composer/intro/statusbar tokens; Addendum 3 theme-layer waiver | Judge PASS under Addendum 3 |
| P6 | Bots layout | Theme slots on roster/profile/create/chat/group/DM/screen/skills/mentions | Bots vitest + judge PASS |
| P7 | Settings / sign-in / boot / menus | Capabilities, settings, overlays, palette, toasts, plugins | Judge PASS |
| P8 | Tool / approval / terminal brand leaks | Tool cards, approval, prompt overlays, ANSI, display sanitizer | Unit 61/61; judge PASS |
| P9 | Need gates + baselines + pack | Parity/brand/fonts/a11y specs; darwin+win32 baselines; CI pack; merge drill 23 | P9 end judge PASS |
| P10 | Docs / rule / handover | UI-CONTRACT, SYNC, PATCHES (already ledgered), `okvevo-ui.mdc`, this REPORT | Checklist complete |
| Layout v2 + R1 | Glass shell, 1-tab strip hide, layout lock, Sessions\|Bots pills, statusbar rail, intro GIF once; R1 path paint | `okvevo.css` / titlebar / sidebar / intro / `layout-v2.spec`; PATCHES + overrides | e2e parity→layout-v2; visual/final judges; merge drill **20** |

## 4. What stayed Hermes vs what is OkVevo

| Layer | OkVevo owns | Still Hermes under the hood |
| --- | --- | --- |
| Look (color, type, chrome) | `okvevo.css`, presets, Phosphor icons | — |
| Copy | brand locales + display sanitizer | Internal strings may still say hermes in code |
| Structure | Prefer overrides; many shells theme-only (Addendum 3) | Large hosts until later rewrite |
| Wire / data | Portal credits, OkVevo identity | `~/.hermes`, `hermes` CLI, `@hermes` protocol |

## 5. Tests (commands, counts)

| Gate | Command / source | Result |
| --- | --- | --- |
| Static | typecheck / lint / `test:ui` vs `BASELINE-TESTS.md` | Baseline-or-better; intentional visual fails listed in `P9.1-STATIC.md` |
| Overrides | `node scripts/okvevo/check_overrides.mjs` | Pass (47 overrides, 77 waived) |
| Branding | `python3 scripts/okvevo/check_branding.py` | Pass |
| Upstream delta | `scripts/okvevo/check_upstream_delta.sh` | Pass |
| Contrast | `node scripts/okvevo/check_contrast.mjs` | 34/34 |
| Parity (e2e = end-to-end) | `npx playwright test e2e/okvevo/ui-parity.spec.ts` | **9/9** (2026-12-04; shell on `#/` then settings) |
| Brand runtime | `… no-upstream-brand.spec.ts` | **7/7** |
| Fonts | `… ubuntu-fonts.spec.ts` | **5/5** |
| Accessibility | `… a11y.spec.ts` | **2/2** |
| Layout v2 | `… layout-v2.spec.ts` | **2/2** (radii/sash + reduced-motion still) |
| Visual contract | `npm run test:e2e:ui-contract` | Darwin + Win32 refreshed from tip CI (`0455e5554d`; L3 + Layout v2 bots/chat) |
| Packaged | Actions pack on PR #103 tip | See Checks; Win packed-chat e2eroom = button after L2 |

Intentional unit failures: classic-skin / theme / catalog / onboarding / tool-group tests that expect old Hermes paints — see `P9.1-STATIC.md`.

## 6. Merge drill

| | P1 baseline | P9.8 | R1 | Follow-ups |
| --- | --- | --- | --- | --- |
| Tag | `v0.23.5` | `v0.23.5` | `v0.23.5` | `v0.23.5` |
| Conflicts | 18 | **23** | **20** | **20** (target ≤20 **PASS**) |
| Unledgered | 0 | 0 | 0 | 0 |

Follow-ups cleared `markdown-text.tsx`, `canonical-group-send.ts`, `fallback-model.test.ts` (reset to `v0.23.5`). Detail: `V3-FOLLOWUPS-MERGE-DRILL.md`.

`create-dialog.tsx` stays a KEEP-PATCH (provision + epoch retry + `data-group-capability`). Path paint for prose stays in the `remark-soft-breaks` override.

## 7. Override and patch ledger

- Vite shadows: `apps/desktop/src/okvevo/overrides/**` (SHA-checked).
- Upstream touch list: `docs/okvevo/PATCHES.md` (KEEP-PATCH hard cap remains **3**; staging was already over that cap before this branch — reported, not changed).
- Theme-only shells: listed under post-launch rewrite candidates below (copied from the loop waiver list before machinery removal).

## 8. Brand-leak result

- Before (P1): runtime hits on 9 of 40 screens (`BASELINE-BRAND-LEAK.md`).
- After (P9.3): `no-upstream-brand.spec.ts` **3/3** pass — no user-visible Hermes/Nous; no Tabler/Codicon/Lucide classes in the shipped UI.
- About / LICENSE Hermes attribution **kept**.

## 9. Decisions where references were silent

| Decision | Choice | Why |
| --- | --- | --- |
| Addendum 3 | Theme-layer first + shell waiver | Large Hermes hosts stay presentation-only; full rewrite later |
| Icon set | Phosphor (not Lucide) | OkVevo-Web Lucide banned for desktop |
| Orange | `#ff6d1f` from website | Website wins over older `#ff6f20` |
| Mock e2e crash | Harness-only; no app fix | Real staging app OK (Karan 2026-12-02) |
| Root lockfile | Allow single Phosphor entry | Required for CI `npm ci` / pack |

## 10. Blockers / follow-ups

- Remove the `open-bot-avatar` `min-release-age-exclude` in root `.npmrc` on or after **2026-12-10** (0.5.2 released 2026-11-26; then it passes the 14-day gate without an exception). Deferred on 2026-12-06 (before that date); confirm `npm ci` still works after removal.
- Fixed 2026-12-04: macOS `contract-bots-darwin.png` was a duplicate of chat (Bots click too soft). Spec now waits for `bots-roster`; snapshot regenerated.
- Mock e2e: second chat send can crash the workspace tile (`getSnapshot`). Real app fine — investigate mock path post-launch.
- Merge conflict count 23→≤20 on `fix/okvevo-ui-followups` (markdown-text, canonical-group-send, fallback-model.test reset to `v0.23.5`; soft-breaks path paint stays in the Vite override).
- Mac sign-in packed job may cancel on GitHub arm64 capacity — re-run if needed.
- Code signing still required before public launch; unsigned beta allowed (`PROD_ALLOW_UNSIGNED`).
- Staging typecheck/lint/unit baseline already red (`BASELINE-TESTS.md`) — out of scope for this PR.

### Hand-seeded `~/.hermes/hermes-agent` (local only)

Karan hand-seeded `~/.hermes/hermes-agent` at commit `da85f8b2ca` (ui-revamp pack tip) for local packed testing. That clone is not part of the git product; it can drift (observed later at `812b961d34` on `feat/okvevo-ui-revamp`).

Undo (lets the app re-clone a clean runtime on next need):

```bash
rm -rf ~/.hermes/hermes-agent
```

## 11. Manual steps for Karan

1. Open PR **#103** → https://github.com/Jaikarans2003/OkVevo-Nia/pull/103 (into `staging`).
2. On the PR, open **Checks** → **OkVevo desktop pack (pull request)** (or the latest pack run). Download Mac DMG and Windows EXE artifacts.
3. On **Mac**: install the DMG. If Gatekeeper blocks: right-click → Open. Sign In must hit the **testing** portal. Spot-check new chat, model menu, settings billing, bots.
4. On **Windows**: install the EXE. SmartScreen may warn on unsigned builds — Open anyway. Same Sign In + spot-checks.
5. Optional: skim before/after PNGs under `docs/okvevo/ui-revamp/screens/`.
6. After merge, remove the locked worktree (only when you are done with this branch):
   - `git -C /Users/karan/Documents/ManarthaVarsityProjects/OkVevo/Tech/Nia/hermes-agent worktree unlock /Users/karan/Documents/ManarthaVarsityProjects/OkVevo/Tech/Nia/.worktrees/okvevo-ui-revamp`
   - `git -C /Users/karan/Documents/ManarthaVarsityProjects/OkVevo/Tech/Nia/hermes-agent worktree remove /Users/karan/Documents/ManarthaVarsityProjects/OkVevo/Tech/Nia/.worktrees/okvevo-ui-revamp`

## 12. Post-launch: full OkVevo rewrite candidates

Waiver is interim. These Hermes shells are theme-only today (paths under `apps/desktop/src/`):

- Chat: `app/chat/sidebar/{chrome,index,session-row,section-states}.tsx`, `app/chat/composer/{index,model-pill,reasoning-pill,completion-drawer}.tsx`
- Messages: `components/assistant-ui/thread/{user-message,user-edit-composer,message-parts}.tsx`, `typed-answer.tsx`, `components/chat/intro.tsx`
- Shell: `app/shell/{model-menu-panel,local-setup-menu-row,statusbar-controls,system-resources-statusbar,titlebar-controls,approval-mode-menu}.tsx`, `components/model-picker.tsx`
- Bots plugin: roster / profile / create / chat-empty / group-* / screen-* / skills-hub / mentions / cron / mcp-setup (all under `plugins/hermes-bots/`)
- Capabilities / settings / sign-in / boot / palette / toasts / kanban / tool rows / approval / prompt-overlays / terminal / ansi (`app/capabilities/*`, `app/settings/*`, free-tier, overlays, `app/command-palette`, notifications, tool/*)

## 13. Docs updated in P10

- `docs/okvevo/UI-CONTRACT.md` — tokens, overrides, e2e gates, attribution kept
- `docs/okvevo/SYNC.md` — override SHA check, rerere, no unskinned Hermes UI
- `docs/okvevo/PATCHES.md` — P9 ledger rows (commit `58ec34bc1e`)
- `.cursor/rules/okvevo-ui.mdc` — agent rule for desktop UI

ALL_PHASES_DONE
