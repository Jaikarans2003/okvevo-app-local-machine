# Follow-ups merge drill vs `v0.23.5`

Date: 2026-12-06. Tip: `fix/okvevo-ui-followups`. Method: `git merge-tree --write-tree --messages v0.23.5 HEAD`.

| Metric | Layout v3 | Follow-ups |
| --- | --- | --- |
| Conflicted files | **23** | **20** |
| Hard ≤23 | PASS | **PASS** |
| Target ≤20 | miss (−3) | **PASS** |

## Cleared vs Layout v3 (3)

| File | How |
| --- | --- |
| `apps/desktop/src/components/assistant-ui/markdown-text.tsx` | Reset to `v0.23.5`. Path paint stays in Vite override `okvevo/overrides/lib/remark-soft-breaks.ts`. |
| `apps/desktop/src/plugins/hermes-bots/canonical-group-send.ts` | Reset to `v0.23.5` (upstream English errors). |
| `apps/desktop/src/components/assistant-ui/tool/fallback-model.test.ts` | Reset to `v0.23.5`. |

## Conflict paths (20)

```
.npmrc
apps/desktop/e2e/fixtures.ts
apps/desktop/electron/main.ts
apps/desktop/package.json
apps/desktop/scripts/after-pack.mjs
apps/desktop/scripts/notarize.mjs
apps/desktop/src/app/chat/composer/index.tsx
apps/desktop/src/app/chat/sidebar/index.tsx
apps/desktop/src/app/gateway/hooks/use-gateway-boot.ts
apps/desktop/src/app/shell/model-catalog-menu.test.tsx
apps/desktop/src/plugins/hermes-bots/canonical-group-locales.ts
apps/desktop/src/plugins/hermes-bots/create-dialog.tsx
apps/desktop/src/plugins/hermes-bots/data.ts
apps/desktop/src/plugins/hermes-bots/i18n.ts
apps/desktop/src/plugins/hermes-bots/roster-pane-toolbar.tsx
apps/desktop/src/plugins/hermes-bots/skills-hub-picker.test.tsx
apps/desktop/src/plugins/hermes-bots/skills-hub.tsx
apps/desktop/src/sdk/index.ts
lefthook.yml
package-lock.json
```
