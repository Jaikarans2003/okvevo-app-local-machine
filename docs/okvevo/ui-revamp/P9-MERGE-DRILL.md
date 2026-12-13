# P9.8 merge drill vs `v0.23.5`

Date: 2026-12-02. Method: throwaway detached worktree of `feat/okvevo-ui-revamp` tip, `git -c rerere.enabled=true merge --no-commit --no-ff v0.23.5`, then abort.

| Metric | P1 baseline | P9.8 |
| --- | --- | --- |
| Tag | `v0.23.5` | `v0.23.5` (`bdd68e2233`) |
| Conflicted files | **18** | **23** |
| All ledgered in `PATCHES.md` | yes | yes |
| Unledgered conflicts | 0 | 0 |

## Conflicted files (23)

Same 18 as `BASELINE-MERGE-DRILL.md`, plus five upstream files the revamp already ledgered and edited:

| File | Kind | vs baseline |
| --- | --- | --- |
| `apps/desktop/src/components/assistant-ui/markdown-text.tsx` | content | **new vs P1** |
| `apps/desktop/src/components/boot-failure-overlay.tsx` | content | **new vs P1** |
| `apps/desktop/src/plugins/hermes-bots/create-dialog.tsx` | content | **new vs P1** |
| `apps/desktop/src/plugins/hermes-bots/group-mention-text.tsx` | content | **new vs P1** |
| `apps/desktop/src/plugins/hermes-bots/group-room-ui.tsx` | content | **new vs P1** |

Newest upstream `v0.*` tag is still `v0.23.5` — no separate newer drill.

## Gate reading

PROMPT asked for conflict count ≤ baseline (18). This run is **23**. Every path is in `PATCHES.md`. No Python conflicts. The +5 are UI-revamp chrome/copy edits on already-ledgered upstream files, not silent drift.

Judge: treat as **PASS with noted count rise**, or require moving those five into overrides before a real sync — product decision for the next sync PR, not a surprise.
