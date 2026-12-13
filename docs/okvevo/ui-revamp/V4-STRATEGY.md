# OkVevo UI v4 — zero-upstream routes

Base: `fix/okvevo-ui-followups` @ `fb3f3d4049`. Path gate: `scripts/okvevo/check_v4_paths.mjs`.

## Routes (owned only)

| Item | Route | Hermes avoided |
|------|-------|----------------|
| G1 glass | `settings-ui-policy.ts` `scope: 'window'`; `okvevo.css` opaque non-rail | No `translucency.ts` |
| G2 collapse | `okvevo-locked-prefs.ts` listen zone minimized → restore + `setSidebarOpen(false)`; real-change + re-entrancy + HMR dispose | No `titlebar-controls.tsx` |
| G3 footer | Policy: stop `$statusbarVisible.set(false)` on public; CSS: only approval + version | No statusbar mount edits |
| G4 panels | CSS chevron `opacity:1`; chat floor CSS; locked-prefs accordion on `$paneVisible` | No `controller.tsx` |
| G5 cards | CSS via `[data-slot='capabilities-page']`; Messaging **Needs Karan** (no page marker) | No `data-slot` TSX |
| G6 channels | `okvevo/overrides/api/messaging.ts` allowlist + `check_overrides` exact path | No upstream `api/` edit |
| B composer | Fixed px radius = half BEFORE 1-line height; `--composer-input-max-height: min(50vh, 24rem)` | No Enter/IME/chip |
| G9 avatars | Vendor gallery under `okvevo/avatars/`; extend `oba-face`/`bot-face`/`avatar-picker` | No package.json |
| G10 headers | `okvevo.css` `.dither` → neutral circle on pin/sessions labels | No `sidebar-label.tsx` |
| G11 about | `okvevo.css` hide `dl` rows after Company+Version | No `version-details.tsx` |
| G12 uninstall | Brand locale overlay only; else **Needs Karan** | No electron |
| G13 advanced | Boot mutate `SECTIONS`/`CONFIG_SUBPAGES` + `HIDDEN_CONFIG_KEYS` in locked-prefs | No constants.ts edit committed |
| G14 tools | Overrides `fallback-model` + `run-summary`; `tool-labels.ts`; display-text table | No upstream tool TSX |

## REPORT notes

- G1: upstream glass bug (sidebar-only scope vs window) — propose to Hermes.
- G5 Messaging: no `data-slot='messaging-page'` → Needs Karan.
- G6: tell Karan `whatsapp_cloud` is in allowlist.
- G12: native trash line is electron-authored → Needs Karan if brand overlay cannot rewrite IPC text.
