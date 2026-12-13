# Layout v3 motion (`transitions-agent@0.12.0`)

Date: 2026-12-05. Pin: **`transitions-agent@0.12.0`** (exact). Scan: worktree root via `npm_config_min_release_age=0 npx transitions-agent@0.12.0`.

## Score

| Phase | Motion score | Notes |
| --- | --- | --- |
| Before (scan) | **0 / 100** (static) | 3749 files; 95 components recognized; 9 match recipe |
| After (OkVevo CSS only) | Re-scan after pack optional | Fixes landed only in `apps/desktop/src/okvevo/okvevo.css` |

## Scope (Addendum 5.1 §2)

Land motion **only** in OkVevo CSS. Re-implement upstream findings there — do **not** patch Hermes modals/menus/tooltips with the agent `fix` command.

Tokens used: `--okvevo-dur-*`, `--okvevo-ease-*`. Named `transition-property` only (no `transition: all`). Prefer opacity/transform/background/border/box-shadow. `@media (prefers-reduced-motion: reduce)` → `--okvevo-dur-instant`.

Covered surfaces:

- Sidebar / right panel
- Elevated chat card (`[data-tree-group]:has([data-tree-tab='workspace'])`)
- Composer root/surface
- User bubble
- Roster rows / sidebar menu buttons / active tabs
- Sessions⇄Bots entry points inherit sidebar/roster transitions

## Scan findings (upstream — **not** fixed in-tree)

Agent flagged Hermes-owned surfaces (left for upstream / future sync):

| Kind | Example path | Recipe |
| --- | --- | --- |
| Modal | `connector-dialog.tsx`, `session-picker.tsx` | modal-open-close |
| Dropdown | `overlays/panel.tsx`, `model-catalog-menu.tsx` | menu-dropdown |
| Hover snap | many `.button:hover` in playwright-report CSS | add transition |
| Tooltip close | `components/ui/tooltip.css` | 100ms → 50ms |

## Bans observed

- No hosted / revamp cloud fixes
- No `--pr` / `init-ci`
- No skill install outside gitignored `.cursor/` (first CLI help run did not install skills; no `~/.claude/skills` write this session)

## Verify

```bash
cd apps/desktop && npm run test:ui   # plus packed layout-v2 after F11
# Manual: toggle sidebar / right panel / Sessions⇄Bots with and without reduced motion
```
