---
name: OkVevo desktop UI revamp
overview: Redesign every visible surface of the OkVevo desktop renderer (apps/desktop) in the OkVevo-Web design language, dark only, Ubuntu only, with zero feature loss and zero backend change, built as shadow overrides so upstream Hermes merges stay clean. Runs as a self-continuing hook loop from Phase 0 to Phase 10.
isProject: false
---

# OkVevo desktop UI revamp

Source of truth: `docs/okvevo/ui-revamp/PROMPT.md` (original prompt, Addendum 1, Addendum 2; Addendum 2 wins, then Addendum 1). Checklist and run log: `.cursor/ui-revamp/progress.md`.

## Why (root cause)

The desktop app is white-labeled Hermes. Its renderer still reads as Hermes: upstream icons (Tabler, Codicons, some Lucide), the Collapse font from `@nous-research/ui`, JetBrains Mono, `nous*` tokens and motion, and Hermes layouts. Ubuntu is only named in the preset (`apps/desktop/src/themes/presets.ts:47`) and is not bundled, so it renders only if the user has it installed. Rebranding by editing upstream files would make every upstream sync conflict-heavy. The fix is a fork-owned presentation layer: tokens and `okvevo.css`, the copy-override layer, and shadow override files under `apps/desktop/src/okvevo/overrides/`, swapped in at build time by a Vite plugin.

## Flow

```mermaid
flowchart TD
  P0[P0 setup: prompt, references, loop, judge, analyst] --> P1[P1 baseline and inventory]
  P1 --> P2[P2 clean-room reference specs and DESIGN-OKVEVO]
  P2 --> P3[P3 override plugin, okvevo.css, tokens, Ubuntu fonts]
  P3 --> P4[P4 icons and motion]
  P4 --> P5[P5 shell and sessions]
  P5 --> P6[P6 Bots]
  P6 --> P7[P7 everything else]
  P7 --> P8[P8 tool calls, approvals, sanitizer]
  P8 --> P9[P9 verification gate]
  P9 --> P10[P10 sync wiring, report, PR, cleanup]
  subgraph loop[Each item]
    R[re-read PROMPT, plan, progress] --> I[implement one item] --> V[verify] --> J{phase end?}
    J -- yes --> JD[ui-revamp-judge PASS] --> C[commit and push okvevo]
    J -- no --> C2[commit] --> T[tick and log]
    C --> T
  end
```

```mermaid
flowchart LR
  subgraph build[Vite build]
    imp[import src/x] --> plug[okvevo override plugin enforce pre]
    plug -->|src/okvevo/overrides/x exists| ovr[OkVevo override]
    plug -->|otherwise| up[upstream file]
    ovr -->|non-visual only| upx["@upstream/ stores, hooks, lib, i18n, types"]
  end
  vt[VITEST set] -.->|plugin off| up
```

## Out of scope

The Python agent; the real upstream sync (only the merge drill); OkVevo-Web changes; new features; billing or credit logic; Electron main-process behaviour beyond window chrome; new app icon, installer or loading-GIF art unless provided in `references/other/`; anything inside `Nia/hermes-agent/`. Branch pushes to `okvevo` after each phase are backups only; the PR into `staging` is opened only at P10.

## Found

- P0: references were in `Nia/docs/okvevo/ui-revamp/references/{sessions,bots}` (4 + 5 images), no `BRIEF.md`, no `other/`. Claude and Grok Bot are both Electron apps. rerere was already enabled. The repo pins npm 12 (`engines` + `engine-strict`), so npm replaces pnpm.

## Changed

- P0: loop machinery under `.cursor/` (hooks, agents, progress, budget), `docs/okvevo/ui-revamp/PROMPT.md`, `references/.gitignore`.

## Verified

- P0: references ignored (`git check-ignore`), hook self-tests (see the run log in progress.md).
