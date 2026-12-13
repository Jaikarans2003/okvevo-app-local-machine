# R1 merge drill vs `v0.23.5`

Date: 2026-12-03. SHA: `baea6b7596` (R1 tip before L1+). Method: throwaway detached worktree, `git -c rerere.enabled=true merge --no-commit --no-ff v0.23.5`, abort.

| Metric | P9.8 | R1 |
| --- | --- | --- |
| Tag | `v0.23.5` | `v0.23.5` |
| Conflicted files | **23** | **20** |
| Aim / hard | ≤18 / ≤23 | aim missed / **hard met** |

## Cleared vs P9.8 +5

- `boot-failure-overlay.tsx`
- `group-mention-text.tsx`
- `group-room-ui.tsx`

## Still conflicting from +5 set

- `markdown-text.tsx`
- `create-dialog.tsx`

Plus the baseline 18 (minus overlap). Full list archived in agent session `/tmp/uirev-r1-conflicts.txt` at drill time.
