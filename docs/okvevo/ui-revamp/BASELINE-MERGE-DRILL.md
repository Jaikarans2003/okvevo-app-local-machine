# Merge-drill baseline (before the revamp)

A trial merge of the latest upstream Hermes release into `feat/okvevo-ui-revamp`, done in a throwaway worktree and then aborted, on 2026-12-01. It shows how hard the next real upstream sync is today. P9.8 repeats it with the same tag: the revamp may not add conflicts, and every conflict must be in a file listed in `docs/okvevo/PATCHES.md`.

## Result

**18 conflicted files, all ledgered in PATCHES.md, 33 content hunks.** 15 are content conflicts and 3 are files upstream deleted that OkVevo modifies. rerere had no stored resolutions to reuse.

| | |
|---|---|
| Tag merged | `v0.23.5` (`a428f5344f77`, 2026-11-27, Hermes Release Automation), the newest upstream release |
| Branch HEAD | `33e95067b2` (P1.2 commit on `feat/okvevo-ui-revamp`, same tree as `okvevo/staging` `8824f7e7cc` outside `docs/okvevo/ui-revamp/` and `.cursor/`) |
| Merge base | `2bd378ed1b8d` (2026-11-05) = `v0.23.0`, the last upstream sync |
| Upstream commits not in HEAD | 14,853 (12,625 first-parent) |
| Fork commits not in the tag | 287 |
| Status while merging | 11,571 paths: 5,678 added, 5,399 modified, 360 deleted, 116 renamed, 15 both-modified, 3 deleted-by-upstream |

Upstream changed its release tag names from `v2026.M.D` to `v0.23.x`. The newest `v20*` tag, `v2026.9.24`, is already merged ("Already up to date"), so it is not a useful drill target.

## Conflicted files

| File | Kind | Hunks | PATCHES.md |
|---|---|---|---|
| `apps/desktop/e2e/fixtures.ts` | content | 1 | L55 |
| `apps/desktop/electron/main.ts` | content | 4 | L84 (quit, update and ensure call `okvevo-gateway-lifecycle`) |
| `apps/desktop/package.json` | content | 2 | L144 |
| `apps/desktop/scripts/after-pack.mjs` | content | 1 | L147 (`restoreLegacyMacIcon` via `okvevo-brand-paths`) |
| `apps/desktop/scripts/notarize.mjs` | content | 1 | L164 |
| `apps/desktop/src/app/chat/composer/index.tsx` | content | 1 | L385 (mount `ComposerDisclaimer` below the dock) |
| `apps/desktop/src/app/gateway/hooks/use-gateway-boot.ts` | content | 1 | L199 |
| `apps/desktop/src/app/shell/model-catalog-menu.test.tsx` | content | 1 | L231 |
| `apps/desktop/src/components/assistant-ui/tool/fallback-model.test.ts` | content | 1 | L240 |
| `apps/desktop/src/plugins/hermes-bots/canonical-group-locales.ts` | content | 9 | L291 (group-chat error copy names OkVevo) |
| `apps/desktop/src/plugins/hermes-bots/canonical-group-send.ts` | content | 1 | L292 |
| `apps/desktop/src/plugins/hermes-bots/data.ts` | content | 2 | L295 |
| `apps/desktop/src/plugins/hermes-bots/i18n.ts` | content | 5 | L299 |
| `apps/desktop/src/plugins/hermes-bots/skills-hub-picker.test.tsx` | deleted upstream | n/a | L307 |
| `apps/desktop/src/plugins/hermes-bots/skills-hub.tsx` | deleted upstream | n/a | L308 |
| `apps/desktop/src/sdk/index.ts` | content | 1 | L313 |
| `lefthook.yml` | content | 1 | L12 (`extends: [scripts/okvevo/lefthook.yml]`) |
| `package-lock.json` | deleted upstream | n/a | L26 (prose: root lockfile may differ for packaging) |

No Python file conflicted (`agent/auxiliary_client.py` auto-merged), and nothing outside `apps/desktop/` conflicted except `lefthook.yml` and the root lockfile.

## What P9.8 checks

1. Same tag `v0.23.5`, same method (below), on the revamp branch tip.
2. Conflicted files ≤ 18, and every one has a PATCHES.md entry. New UI files the revamp adds are OkVevo-owned, so they cannot conflict; any upstream file the revamp touches must already be ledgered or be added to PATCHES.md with a reason in the same phase.
3. Optionally, also drill the newest `v0.*` tag at that time, reported separately.

## Method

```bash
git fetch origin --tags                      # origin = NousResearch/hermes-agent, fetch only
git worktree add --detach /tmp/uirev/drill feat/okvevo-ui-revamp
cd /tmp/uirev/drill
git -c rerere.enabled=true merge --no-commit --no-ff v0.23.5
git diff --name-only --diff-filter=U         # conflicted files
git status --porcelain | cut -c1-2 | sort | uniq -c
git merge --abort
cd - && git worktree remove /tmp/uirev/drill && git worktree prune --dry-run
```

Nothing is committed or pushed. `git merge --abort` leaves rerere preimages in the shared `.git/rr-cache` (this run added 15). They hold no resolutions, so they cannot change a later merge, and `git rerere gc` removes them after 15 days.

## Notes for the next real sync (out of scope for the revamp)

- Upstream deleted `package-lock.json` and now ships `pnpm-lock.yaml` and `pnpm-workspace.yaml`. Moving to `v0.23.5` means deciding how OkVevo packaging handles pnpm, not just picking a side of the conflict.
- Upstream deleted `skills-hub.tsx` and `skills-hub-picker.test.tsx`, which OkVevo modifies. Their OkVevo edits need a new home or a deliberate drop.
- The gap is large: 14,853 upstream commits since `v0.23.0`.
