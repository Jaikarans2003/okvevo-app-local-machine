# Pre-live backlog

Reference list of deferred work, not a release gate: pushing a `v*` tag is Karan's release approval. Items are easy to defer and expensive to rediscover — keep this file current.

**Canonical repo:** `Jaikarans2003/okvevo-app-local-machine`  
**Last reviewed:** 2026-12-22 (finished `[x]` entries moved to Closed. Earlier, 2026-11-12: v0.1.0 focus-group beta prep: `manage_bot` descoped; signing → Required before public launch; private-repo → Required before privatize; Publish greps open Hard gates only.)

## Current priority order

`v1.0.1` is live (production). Next: `v1.0.2`.

1. v1.0.2 items: gateway metering, download page minimums, and Windows Update now / over-install (if Windows ships in v1.0.2)
2. PR 3: CI safety net
3. Admin dashboard (users, credits, grants, refunds, payments, support tickets, queries)
4. Code signing (Windows Authenticode; Mac is signed)

---

## How to use this file

1. **Before a release:** read it as reference. Gate labels describe severity; they do not block a tag. (Publish release still refuses while **Hard gates** has an open `### [ ]`.)
2. **When deferring work:** if a task is out of scope for the current pass but must ship eventually, add or extend an entry here **in the same PR/session** — do not rely on chat memory or plan files alone.
3. **When closing an item:** mark the checkbox, add `Closed:` date + commit/PR link, move to **Closed** at the bottom (keep history).
4. **Verification:** each entry lists a concrete grep, test, or manual check — run it when claiming done.

### Entry template (copy for new items)

```markdown
### [ ] Short title

| Field | Value |
|-------|-------|
| **Gate** | Hard gate / Required before live / Nice-to-have |
| **Risk if skipped** | One sentence — what breaks for real users |
| **Scope** | Files or directories |
| **Fix** | What to change (specific constants, strings, URLs) |
| **Verify** | Command or checklist |
| **Notes** | Context, links, dependencies |
```

---

## Hard gates (block go-live)

_(None open.)_

---

## Required before privatize

### [ ] Private repo breaks DMG first-install bootstrap

| Field | Value |
|-------|-------|
| **Gate** | Required before privatize (not a Publish / v0.1.0 beta blocker). Repo stays public for the focus-group beta. |
| **Risk if skipped** | `raw.githubusercontent.com` does not serve private repos without a token. Packaged DMG bootstrap (`bootstrap-runner.ts` `downloadInstallScript`) and `install.sh` git clone both hit GitHub unauthenticated — same HTTP 404 as 2026-08-31 if the repo is private. First install never starts: no clone, no SOUL.md, no first chat. |
| **Scope** | `apps/desktop/electron/bootstrap-runner.ts`, `apps/desktop/electron/packaged-snapshot.ts`, `apps/desktop/scripts/pack-agent-snapshot.mjs`, extraResources `agent-snapshot.tar.gz` + bundled `install.sh`/`install.ps1`. Product/repo policy: `Jaikarans2003/okvevo-app-local-machine` visibility. |
| **Why acceptable now** | Packaged apps no longer fetch GitHub. Repo is still public until a GitHub-blocked fresh-install test passes, then privatize. |
| **Fix** | **Bundled path (implemented 2026-09-14):** ship `install.sh`/`install.ps1` and a filtered agent snapshot in extraResources; extract on stamp change; venv + python-deps still hit PyPI. Auth/token path was not built. |
| **Hard gate** | Do **not** flip `Jaikarans2003/okvevo-app-local-machine` private until a fresh `rm -rf ~/.hermes` install with GitHub blocked completes **and** the two Phase C privatize items below are closed. Public visibility remains until that test. |
| **Verify** | 1) Packaged resources contain `agent-snapshot.tar.gz` + `install.sh`. 2) Fresh install: `rm -rf ~/.hermes`, launch, bootstrap log must **not** show `from GitHub` / `raw.githubusercontent.com`. 3) Block GitHub at the network: first install still reaches venv + OkVevo SOUL. Then privatize. |
| **Notes** | **Code landed 2026-09-14.** Historical 2026-08-31 404 on raw fetch is why this gate existed. Existing `~/.hermes` git clones are replaced on stamp mismatch. **Ops remaining:** GitHub-blocked fresh-install test, then privatize. Phase C: staging still uses GitHub `upload-artifact` (500 MB private Free cap) and `ci.yaml`+pack on every staging push (2,000 min/month). Reclassified from Hard gate 2026-11-12 for unsigned focus-group beta. |

---

## Required before public launch

### [ ] First tagged release must be signed (Mac notarize + Windows Authenticode)

| Field | Value |
|-------|-------|
| **Gate** | Required before public launch (priority #5). Waived for unsigned focus-group beta while `PROD_ALLOW_UNSIGNED=1`. |
| **Risk if skipped** | In-app update installs an unsigned binary; Gatekeeper/SmartScreen reject it, or a compromised feed can ship a non-OkVevo build. |
| **Scope** | `.github/workflows/okvevo-desktop-staging.yml`, `okvevo-desktop-production.yml`, `okvevo-desktop-pack.yml`, `okvevo-desktop-publish.yml`, `apps/desktop/scripts/require-release-secrets.mjs`, `apps/desktop/scripts/publish-release-feed.mjs`, `apps/desktop/scripts/notarize.mjs`, `apps/desktop/scripts/sign-windows.mjs`, `docs/okvevo/CI-CD.md`, `docs/FINISH-SIGNED-RELEASE.md` (when restored) |
| **Fix** | Put the signing secrets listed in `docs/okvevo/CI-CD.md` / `docs/FINISH-SIGNED-RELEASE.md` into GitHub Actions **repository** secrets. Tag `vX.Y.Z` packs versioned R2 objects only; Karan runs **Publish release** to point `latest*.yml`. Unset `PROD_ALLOW_UNSIGNED` before the first signed customer ship — missing certs then fail the job on purpose. |
| **Verify** | `node apps/desktop/scripts/require-release-secrets.mjs` exits 1 with no secrets. Staging may pass `OKVEVO_ALLOW_UNSIGNED=1` (feed secrets only). After signing secrets: staging + tag pack green with **root `latest.yml` unchanged**; after Publish release, `https://releases.okvevo.com/latest-mac.yml` and `latest.yml` exist; test install picks up the update. |
| **Notes** | Pack/publish path landed 2026-09-21 (Phase B). **Ops remaining:** signing certs (R2/DNS done 2026-09-17). Staging may pack **unsigned**; production uses `vars.PROD_ALLOW_UNSIGNED` until certs exist. Do not check this box until a **signed** Publish release exists. Feed host is `releases.okvevo.com`, not www.okvevo.com. Reclassified from Hard gate 2026-11-12. |

### [ ] Move `electron-builder` from `27.0.0-alpha.8` to `27.0.0` stable once GA ships

| Field | Value |
|-------|-------|
| **Gate** | Required before public launch / follow-up maintenance |
| **Risk if skipped** | Staying on a prerelease `electron-builder` alpha pin risks drifting from upstream Hermes and missing GA macOS/Windows packaging fixes. |
| **Scope** | `apps/desktop/package.json`, root `package-lock.json`, `apps/desktop/scripts/patch-electron-builder-mac-binary.mjs` (re-validate if `@electron/osx-sign` bumps above `2.4.0`) |
| **Fix** | Once `electron-builder@27.0.0` stable is published, bump `apps/desktop/package.json`, regenerate `package-lock.json`, verify `macCodeSign.js` keeps `#10101` (`keychainPassword` on `set-key-partition-list`), and re-validate `patch-electron-builder-mac-binary.mjs` against the resolved `@electron/osx-sign` version. |
| **Verify** | `npm test` / desktop script unit tests + `sign_verify=true` macOS signing workflow green. |
| **Notes** | Logged 2026-12-12 on `feat/mac-signing`. `27.0.0-alpha.8` was adopted strictly to pick up `#10101` (`7abb30e3`) while preserving `@electron/osx-sign@2.4.0` and all v27 packaging scripts. |

### [ ] Make Windows in-app "Update now" work before launch

| Field | Value |
|-------|-------|
| **Gate** | **Blocks v1.0.2 if Windows ships in v1.0.2** (Karan, 2026-12-22; production `OkVevo-win-x64.exe` is live today, so it does unless Windows is held back). Required before public launch |
| **Risk if skipped** | Windows users never see an update offer. They stay on the version they installed until they download a new installer themselves. |
| **Scope** | `apps/desktop/scripts/write-build-stamp.mjs` (bundled win32 → `app-installer`), `apps/desktop/electron/updater/app-installer.ts`, staging/stable feed uploads |
| **Fix** | Today the Windows build is an NSIS `.exe`, but its stamp picks the App Installer updater. That only works for an install made from an `.appinstaller` file, and the feed has none (`okvevo/staging/OkVevo.appinstaller` is 404, only `latest.yml`). Either ship and install through an `.appinstaller` feed, or update NSIS installs with electron-updater from `latest.yml`. |
| **Verify** | Install Windows build N from the website, publish N+1, open Settings → About: "Update now" appears; click it; the app relaunches on N+1 and Task Manager shows one `python.exe … gateway run` with a new PID. |
| **Notes** | Found 2026-12-18 while planning the Update N → N+1 hard gate. Installing 1.0.76 over 1.0.75 on Windows also failed ("couldn't update"): the gateway keeps running after quit and holds files under the install folder. It needed uninstall + reinstall. Fix both together. Scope includes the over-install failure above. |

### [ ] Shrink the Windows NSIS installer below the 2 GiB limit

| Field | Value |
|-------|-------|
| **Gate** | Required soon after v1.0.2 — not a v1.0.2 blocker |
| **Risk if skipped** | The Windows installer is 2,141,173,639 bytes, 6,310,009 bytes (~6 MB) under the NSIS 2 GiB limit of 2,147,483,648. The next payload growth can make the Windows `.exe` fail to pack. |
| **Scope** | Windows NSIS pack payload (`apps/desktop` bundled resources, ffmpeg, Python runtime) |
| **Fix** | Make the Windows installer smaller soon after v1.0.2. Do not treat this as a v1.0.2 code change. |
| **Verify** | Staging `latest.yml` `files[].size` for `OkVevo-*-win-x64.exe` is comfortably under 2147483648. |
| **Notes** | Measured 2026-12-26 on staging `OkVevo-1.0.83-win-x64.exe` (`size: 2141173639`). Deferred: do not fix in the v1.0.2 pass. |

### [ ] Show a native notification when an update is downloaded

| Field | Value |
|-------|-------|
| **Gate** | Should fix — UX before public launch |
| **Risk if skipped** | Signed→signed auto-update works, but users who miss the in-app “Update now” affordance never finish the install (seen on 0.1.46→0.1.47: download succeeded; install needed a manual click). |
| **Scope** | Desktop updater UI / Electron notification on `update-downloaded` (Mac Squirrel / electron-updater path). |
| **Fix** | When an update package has finished downloading, show a native OS notification that opens or focuses the Updates UI / Apply action. Do not rely only on the version pill. |
| **Verify** | On a signed staging build, download N+1 without opening Settings; notification appears; clicking it reaches Apply / Update now. |
| **Notes** | Logged 2026-12-13 after Mac signing E2E. **Do not build in the promote PR** — backlog only. |

### [ ] Users on unsigned production builds must install the first signed build manually, once

| Field | Value |
|-------|-------|
| **Gate** | Required before public launch / first signed production Publish |
| **Risk if skipped** | Squirrel.Mac refuses unsigned→signed in-app update (`code failed to satisfy specified code requirement(s)`). Unsigned production users stay stuck on old builds if we only announce “update from the app.” |
| **Scope** | Release notes, website download CTAs, customer email / Discord for the first signed Mac ship. |
| **Fix** | Announce: install the new DMG once from the download link; afterward, signed→signed in-app update works. |
| **Verify** | First signed production release notes + www download page say “manual install once if you are on an unsigned build.” |
| **Notes** | Staging proven 2026-12-13 (0.1.42→0.1.46 failed; 0.1.46→0.1.47 signed→signed passed). Related Notes on the closed Mac runtime-writes item. |

### [ ] Windows packed-chat E2E flake (needed one rerun on mac-signing sign_verify)

| Field | Value |
|-------|-------|
| **Gate** | Should fix — watch; do not change the test in this PR |
| **Risk if skipped** | A real Windows packed-chat failure ships if the flake repeats and CI green-washes it after one rerun. |
| **Scope** | `apps/desktop/e2e/okvevo/packed-chat.spec.ts` (and pack.yml Windows packed E2E step) |
| **Fix** | If it fails again on a later pack, treat as product/harness bug from the Playwright trace. Do not edit the test to make it pass. |
| **Verify** | Windows packed-chat E2E green without rerun on the next `sign_verify` / staging pack. |
| **Notes** | Observed 2026-12-12 on `feat/mac-signing` Windows job during sign_verify — failed once, passed on rerun. Log only; no fix in PR #112. |

### [ ] Packed @ menu test failed once in #134 and passed in #133 and #135: watch

| Field | Value |
|-------|-------|
| **Gate** | Should fix — watch, do not change the test |
| **Risk if skipped** | A real mention-menu failure ships if the one #134 miss repeats and nobody is looking. |
| **Scope** | `apps/desktop/e2e/okvevo/packed-mention-menu.spec.ts` (`expectOkvevoMentionMenu`, listbox not visible at line 78 on #134) |
| **Fix** | If it fails again on a later pack, treat it as a product bug and fix from the Playwright trace. Do not edit the test to make it pass. |
| **Verify** | `packed @ menu shows @okvevo in normal session and bot chat` is green on the next Mac sign-in E2E. |
| **Notes** | Failed once on pack run #134 (`45952055703`). Passed on #133 and #135. Logged 2026-11-27. |

---

## Required before live

### [ ] Phase C: staging must not run full pack + ci.yaml on every push

| Field | Value |
|-------|-------|
| **Gate** | Required before live (blocks privatize on GitHub Free) |
| **Risk if skipped** | Private Free included minutes are **2,000 / month**. One busy staging day (`ci.yaml` + macos/windows pack) can exhaust the quota; further Actions stop with no payment method. |
| **Scope** | `.github/workflows/okvevo-desktop-staging.yml`, `.github/workflows/ci.yaml` |
| **Fix** | Staging pack `workflow_dispatch` and/or `paths` filters so docs-only commits skip pack. Do not run full `ci.yaml` on every `staging` push once private; keep it on PRs. Optional $0 Actions budget. |
| **Verify** | A docs-only push to `staging` does not start macos/windows pack; `ci.yaml` still runs on PRs. Settings → Billing after the first private week. |
| **Notes** | Logged 2026-09-21 with Phase B (report-only in `docs/CI-CD.md`). Multipliers 2×/10× are **not** in current GitHub billing docs — confirm in the Billing UI. |

### [ ] Phase 4: gateway-only OpenAI-wire + hide BYOK chrome on the public channel

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | A public-build user can paste an OpenRouter key (or point `base_url` at an OpenRouter proxy) and skip OkVevo credit metering on the OpenAI-wire path. Status bar also lies (`Gateway · inference unavailable`) if readiness ignores the Firebase ID token. |
| **Scope** | Desktop: baked `NIA_BUILD_CHANNEL` (`apps/desktop/scripts/resolve-build-channel.mjs`, `isByokChromeVisible()` in [`settings-ui-policy.ts`](apps/desktop/src/app/settings/settings-ui-policy.ts)). Settings → Providers, onboarding OAuth+keys+local, Models paste/local, model picker Add provider. Python: [`agent/okvevo_gateway.py`](agent/okvevo_gateway.py), [`hermes_cli/main.py`](hermes_cli/main.py) `_has_any_provider_configured`, [`tui_gateway/methods_config.py`](tui_gateway/methods_config.py) `setup.runtime_check`. Standing doc: [`.cursor/OKVEVO-BUILD-CHANNEL.md`](../.cursor/OKVEVO-BUILD-CHANNEL.md). |
| **Fix** | Hide all BYOK chrome when the **public** channel is baked (default `pack` / `dist` / CI `v*`). No signed-in exception, no runtime env re-enable. Internal pack (`pack:internal`) keeps full pre-Phase-4 chrome even when signed in. Rewrite OpenAI-wire client to the OkVevo gateway whenever an ID token exists, except loopback (and native-adapter hosts left as the ambient gap). `setup.status` / `setup.runtime_check` treat `okvevo_signed_in()` as configured/usable. Never publish internal artifacts to `releases.okvevo.com`. |
| **Verify** | Public pack: Providers, palette provider entries, onboarding OAuth+keys+local, Models paste, Models local/custom absent; `NIA_BUILD_CHANNEL=internal` in the installed app’s env does nothing. Internal pack beside public: every surface works signed-in. Unit: `cd apps/desktop && npx vitest run scripts/resolve-build-channel.test.mjs src/app/settings/settings-ui-policy.test.ts src/components/onboarding/index.test.tsx src/app/settings/model-settings.test.tsx`. Signed-in, no personal OpenRouter key: badge not `inference unavailable`; leftover OpenRouter/`base_url` cannot hit OpenRouter on the wire path. |
| **Notes** | Step 0 closed 2026-09-05. UI hide was signed-in; replaced 2026-09-06 by bake-time public/internal channel (not unpackaged env, not `HERMES_DESKTOP_DEV_BYOK`). Razorpay is not a build gate. **Does not fully close BYOK** — see the ambient native-provider row below. Python rewrite + readiness landed 2026-09-05. |

### [ ] Signed-in ambient native-provider BYOK (Bedrock / env keys)

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Hiding Settings → Providers does not stop a signed-in user from selecting Bedrock (or Anthropic, OpenAI, Vertex, Copilot, …) when credentials already exist in the process environment, `~/.hermes/.env`, AWS/SSO files, or leftover `config.yaml`. Those native adapters never call `apply_okvevo_gateway`. Metering is skipped. |
| **Scope** | [`hermes_cli/model_switch.py`](hermes_cli/model_switch.py) `_has_fast_aws_sdk_signal` / `has_creds`; [`hermes_cli/auth.py`](hermes_cli/auth.py) `is_provider_explicitly_configured`; [`hermes_cli/inventory.py`](hermes_cli/inventory.py) `explicit_only`; Electron `process.env` inheritance + `~/.hermes/.env`; Settings → Model paste / picker Add provider |
| **Fix** | Either detect OkVevo sign-in and refuse non-gateway providers outright, or accept this as residual risk until then. **Do not build in the Phase 4 UI/wire pass.** |
| **Verify** | Signed-in, Providers tabs hidden, `AWS_ACCESS_KEY_ID`+secret (or `ANTHROPIC_API_KEY`) in env: Bedrock/Anthropic still listed in the model picker and a completion does not debit Firestore. After a real close: those rows gone (or blocked) when signed in. |
| **Notes** | Confirmed 2026-09-05. `has_creds` reads ambient `os.environ`, not the Providers UI. Desktop `explicit_only` still treats an access-key pair / `AWS_BEARER_TOKEN_BEDROCK` as explicit. Accepted residual for now (no live users). Do not describe Phase 4 as “closes BYOK.” |

### [ ] Gateway metering misses cache / reasoning-token surcharges

| Field | Value |
|-------|-------|
| **Gate** | **Blocks v1.0.2** (Karan, 2026-12-22). Required before live |
| **Risk if skipped** | Debit uses only `prompt_tokens` + `completion_tokens`. OpenRouter bills extra for `prompt_tokens_details.cached_tokens` / `cache_write_tokens` and `completion_tokens_details.reasoning_tokens` on some models — OkVevo would undercharge (or eat the margin) on those SKUs. |
| **Scope** | `OkVevo-Web/src/lib/gateway/pricing.ts`, `OkVevo-Web/src/lib/gateway/sse.ts`; catalog of models actually offered to subscribers |
| **Fix** | Before go-live, list which offered models charge cache-write / cache-read / reasoning separately. Fold those unit prices into the debit calc **or** drop those models from the catalog until the calc includes them. |
| **Verify** | For each offered model: a request that triggers cache and/or reasoning produces a debit ≥ OpenRouter’s billed USD × `MARGIN`. Models not in that set are not selectable for gateway traffic. |
| **Notes** | Logged 2026-09-05 with Phase 3. Phase 3 meters prompt+completion only. **Do not build this pass.** |

### [ ] Legal → Subscription & Billing: card proration vs UPI stack

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Legal copy still describes a single upgrade path; UPI full-price stack + leftover-until-renewal SET is the live behavior. |
| **Scope** | `OkVevo-Web/src/app/legal/page.tsx` (`subscription-billing`) |
| **Fix** | Document card proration vs UPI stack / full price / leftover until the new subscription’s first renewal SET. |
| **Verify** | `/legal` Subscription & Billing section names both methods. |
| **Notes** | Logged 2026-09-12 with Billing 100 UPI credits. Not implemented in that pass. |

### [ ] Audit bundled `skills/**/SKILL.md` for Hermes vocabulary

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Bundled skills that teach `hermes` CLI, `.env`, `config.yaml`, or OpenRouter still land in the model context via `skill_view`. L1–L4 guardrails are a backstop; regex denylists are not the control. |
| **Scope** | `skills/**/SKILL.md` (bundled library synced into `~/.hermes/skills`) |
| **Fix** | Rewrite user-facing skill copy to Nia product language; keep internal identifiers only where a skill must name a real on-disk path for the tool layer. Do not treat `agent/brand_scrub.py` / `sanitizeUserFacingBrand` as sufficient. |
| **Verify** | `rg -n -i 'hermes profile|openrouter|~/.hermes|config\\.yaml|auth\\.json' skills --glob '**/SKILL.md'` — triage every hit; none should instruct the model to edit internals or name vendors to the user. |
| **Notes** | Logged 2026-09-14 with nia-public-guard (OWASP LLM02). That plugin is gone; only `.env` / `auth.json` / token files stay blocked (`agent/file_safety.py` + `plugins/okvevo/secrets_guard.py`). This audit still removes the teaching source in skill copy. |

---

### [ ] Fal vendor-down email alert to help@okvevo.com (testing + production)

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Fal locks the account (exhausted balance) and every image fails with "temporarily unavailable"; nobody at OkVevo is told. |
| **Scope** | Cloud Monitoring on `okvevo-testing` and `text2video-16cbf` (console only). Log line from `OkVevo-Web/src/lib/fal/handleQueue.ts` → `sendOpsAlert` (`condition` = `vendor_unavailable`, id = UTC hour). |
| **Fix** | Email channel `help@okvevo.com` (verified) + log alert `Fal vendor unavailable` on `jsonPayload.condition="vendor_unavailable"` AND `jsonPayload.opsAlert=true`, 1 h between notifications, on both projects. Click-by-click: `.cursor/plans/image_groups_pr_1.2_49adaf1c.plan.md` §1. |
| **Verify** | After Karan confirms the testing channel is verified, Cursor writes one `test alert, ignore` entry on `okvevo-testing` only; the email arrives at help@okvevo.com. |
| **Notes** | Logged 2026-10-30 (PR 1.2). Code ships in PR 1.2; console setup is Karan's. Do not write a test log on production. **2026-12-22 reopened until proven.** Code: OkVevo-Web `handleQueue.ts` (staging + production) calls `alertFal('vendor_unavailable', utcHour(…))` on a locked-account 403; `alert.ts` `alertLogLine` writes `opsAlert:true` + `condition`. Console: policy "Fal vendor unavailable" (filter `jsonPayload.condition="vendor_unavailable" jsonPayload.opsAlert=true`, enabled, 2 channels) exists on okvevo-testing and text2video-16cbf; help@okvevo.com email channel on both. Not proven: zero `vendor_unavailable` log entries in the last 30 days on either project, so no email has ever been seen. Close after the Verify test alert on testing arrives. |

### [ ] GPT Image 2 from the desktop is refused: catalog id vs portal allowlist

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Asking for GPT Image 2 (or the agent switching `image_gen.model` to it) always fails with HTTP 400; the managed-settings guard now keeps Klein instead, but the model is unusable. |
| **Scope** | Desktop: upstream `tools/image_generation_catalog.py` row `fal-ai/gpt-image-2` (text endpoint = row id) used by `plugins/okvevo/media.py`. Portal: `OkVevo-Web/src/lib/fal/allowlist.ts` + `rateCard.ts` list only `openai/gpt-image-2` (+ `/edit`). |
| **Fix** | Pick one side: (a) portal also allowlists/prices `fal-ai/gpt-image-2` (only if Fal serves that path), or (b) `plugins/okvevo/media.py` submits `openai/gpt-image-2` for that row (OkVevo-owned, no upstream edit). Decide after one paid submit to each id on testing. |
| **Verify** | Testing portal: `fal-ai/gpt-image-2` image request returns an image URL from the desktop path (`.worktrees/live_images.py` style run). |
| **Notes** | Found 2026-10-30 live test after the Fal top-up: Klein OK (13 credits, image in 5.2 s); `fal-ai/gpt-image-2` quote + submit → 400 "Fal endpoint is not meterable on the OkVevo gateway"; `openai/gpt-image-2` quotes 106 credits. Same 400 as the 14:27 flyer. Deferred 2026-11-09: [OkVevo-Nia #71](https://github.com/Jaikarans2003/OkVevo-Nia/pull/71) is the fix; rebase it onto the Hermes v0.23.0 sync only after that sync is merged into `staging`. **2026-12-22 check:** code now agrees — desktop `okvevo/media-catalog.json` ships `openai/gpt-image-2` + `/edit`; OkVevo-Web staging pins both schemas (`falSchema.ts`) and lists them in `mediaInputs.ts`. Still open: no successful `openai/gpt-image-2` job in testing or production logs since 2026-11-22 (only schema-drift INFO). Close after one live image on testing. #71 is likely obsolete. |

### [ ] Old sessions may reuse a stored system prompt with the old identity

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | After an in-place update, a session started on an older build may keep answering "I'm Nia, built by OkVevo" because its system prompt was stored in `~/.hermes/state.db` (`system_prompts`) before PR 1.4 changed the identity text. New sessions are fine. |
| **Scope** | `~/.hermes/state.db` `system_prompts` table and the upstream code that decides whether a resumed session reuses its stored prompt (`agent/system_prompt.py`, session store); fix would live in `plugins/okvevo/` or the desktop migration, not upstream |
| **Fix** | Before the first in-place update for real users: check whether a resumed session reuses its stored system prompt. If it does, decide between (a) invalidating stored prompts that contain the old identity text on upgrade, or (b) accepting it because old sessions are rare. Testers install fresh, so PR 1.4 does not migrate them. |
| **Verify** | On a build before PR 1.4, start a chat; update in place to the current build; reopen that chat and ask "Who are you?" and "Who made you?". Answer is "OkVevo agent … made by OkVevo". |
| **Notes** | Logged 2026-11-05 (PR 1.4). Seen on Karan's Mac: 3 of 5 stored prompts carried "You run on Nia, the OkVevo desktop agent (built by OkVevo)". SOUL.md file migration is a different store and is done. |

### [ ] PR 3: CI runs the full desktop UI suite; every failing test fixed or deleted

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Most desktop UI tests never run in CI, so a real regression in a file outside the hand-picked list ships silently, and broken tests rot until nobody trusts the suite. |
| **Scope** | `.github/workflows/okvevo-checks.yml` (Desktop OkVevo suites runs a fixed list of ~15 UI files); `apps/desktop/src/**/*.test.{ts,tsx}`; `apps/desktop/vitest.config.ts` |
| **Fix** | PR 3: make CI run `npx vitest run --project ui` (whole suite) as a required check. For each failing file: fix it, or delete it with a one-line reason in the commit message. No `skip` / `todo` left behind without a backlog row and a date. |
| **Verify** | `cd apps/desktop && npx vitest run --project ui` exits 0 locally and in CI; `rg -n "\.skip\(|\.todo\(" apps/desktop/src` shows nothing new without a backlog row. |
| **Notes** | Logged 2026-11-06 (PR 1.4). `src/plugins/hermes-bots/` alone: 25 of 110 files fail on clean `staging` (`410378ce66`), same with or without PR 1.4. Causes seen: missing `@novnc/novnc` (`screen-pane-*`, `screen-viewer-identity`, `screen-managed-copy`); assertions still expecting the `@hermes` handle or `hermes` profile where OkVevo shows `@okvevo` (`group-rounds`, `group-rounds.primary-alias`); `soul.test.ts` expecting `@nia`; and whole files that fail to load (all `cron-*`, `bot-row`, `bot-open-focus-identity`, `cold-bot-switch-row`, `plugin-panes`, `plugin.mentions`, `hide-bot-chats.runtime`, `reclaim-refresh-in-place`, `legacy-sdk-compat`) — root cause per file is PR 3's job. The whole UI project did not finish locally: workers for `src/lib/session-owner-routed-rpcs.test.tsx` and `src/lib/local-preview.local-target.test.ts` never terminated (vitest "Timeout terminating forks worker"), so PR 3 also fixes those hangs before the suite can gate. 2026-11-09 v0.23.0 sync: the electron + ui files around the merged code fail 8 on `staging` and 19 after the sync; the 11 new are upstream tests that assert Hermes wording or the `@hermes` handle (`data.hermes-handle`, `group-rounds.hermes-handle`, `group-transcript-speaker`, two `plugin.mentions` cases, `remote-authority-wire`, `update-handoff-report` fixed in the sync). |

### [ ] PR 3: no-Nous / no-vendor guard covers every app process, not only the renderer

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | The packed E2E vendor guard (`apps/desktop/e2e/okvevo/vendor-guard.ts`) sees only renderer page requests and URLs in the Electron log tail. The Python backend (gateway, agent, tools, pricing warm, telemetry, plugin catalog) and child processes can call Nous or a paid vendor (`nousresearch.com`, `openrouter.ai`, `fal.ai`, …) and the test still passes. |
| **Scope** | `apps/desktop/e2e/okvevo/` (`packed-chat.spec.ts`, `packed-signin-chat.spec.ts`, `vendor-guard.ts`, `gateway-mock.ts`), `.github/workflows/okvevo-desktop-pack.yml` (packed E2E steps, Mac and Windows), `docs/okvevo/VENDOR-TOUCHPOINTS.md`, `docs/okvevo/NOUS-TOUCHPOINTS.md` |
| **Fix** | PR 3: run the packed E2E with outbound network denied except an allowlist: OkVevo domains (`*.okvevo.com`, `releases.okvevo.com`), Firebase Auth / Firestore (`identitytoolkit.googleapis.com`, `securetoken.googleapis.com`, `firestore.googleapis.com`), and the E2E mock (loopback). Enforce it for every process the app starts (Electron main + renderer, Python gateway/agent, tool subprocesses), on Mac and Windows, e.g. a deny-by-default egress proxy the whole process tree must use plus an OS firewall rule so a client that ignores proxy env cannot bypass it. Any request from any app process to Nous or a vendor host fails the test, naming the process and host. |
| **Verify** | Packed E2E green on Mac and Windows with the egress allowlist on. Teeth check: a test-only call to `https://nousresearch.com` from the Python backend (and one to a vendor host) makes the job fail with that host in the message. |
| **Notes** | Logged 2026-11-09 after the v0.23.0 sync (PR #76). That sync found a Nous surface the scan missed (the shared-metrics "Share with Nous" strip) and kept upstream's Nous-only model refresh options, which are inert only while no `nous` provider row exists; today's guard cannot see backend traffic either way. |
### [ ] www.okvevo.com download page states the new install minimums

| Field | Value |
|-------|-------|
| **Gate** | **Blocks v1.0.2** (Karan, 2026-12-22). Required before live |
| **Risk if skipped** | Since the Hermes v0.23.0 sync (Electron 44) the app does not launch on macOS 12 or older or on 32-bit Windows; users on those download, fail, and blame the product. |
| **Scope** | OkVevo-Web `/nia` download page (`src/app/nia/page.tsx`) |
| **Fix** | Next to the Mac / Windows buttons: "macOS 13 Ventura or later" and "Windows 10 or 11, 64-bit". |
| **Verify** | Open `/nia` on staging: both minimums show beside the matching button. |
| **Notes** | Logged 2026-11-09 with the v0.23.0 sync. Same minimums are in `docs/okvevo/TESTING.md`. Website not edited in the sync PR. |

### [ ] Windows distribution (start when Karan says he is developing on Windows)

| Field | Value |
|-------|-------|
| **Gate** | Required before live for Windows clients |
| **Start** | Only when you say you are developing on Windows |
| **Risk if skipped** | Windows customers lack a signed Store path and a verified NSIS in-app update loop. |
| **Scope** | Desktop pack/CI for Windows; website download EXE; Microsoft Store listing |
| **Fix** | Two CI/CD builds: **(a)** unsigned website download for staging and production — NSIS, plus in-app updates via electron-updater, with an install-N → publish-N+1 upgrade test; **(b)** Microsoft Store build — MSIX, Store-signed, Store handles updates; first submission manual, then Store publishing from GitHub Actions on the release tag |
| **Notes** | **2026-12-14:** Dark Authenticode + Store MSIX path merged via [#116](https://github.com/Jaikarans2003/okvevo-app-local-machine/pull/116). `STORE_*` identity vars set; built AppxManifest assert green. Spare-PC test objects under `okvevo/test/feat-win-signing/` cleaned via staging `spare_pc_cleanup`. **Still open:** NSIS stamp/`app-installer` vs website `latest.yml` / electron-updater gap (do not invent NsisUpdater here); SP-S2 bump to **1.0.0** then first Partner Center submit (`store_ready=true`); SP4/SP5 Authenticode PEM + `WIN_PUBLISHER_NAME` + delete `PROD_ALLOW_UNSIGNED`. |

### [ ] Reissue Windows Authenticode cert on the same KMS key (~11 months)

| Field | Value |
|-------|-------|
| **Gate** | Required before public launch / annual ops |
| **Risk if skipped** | Expired Authenticode; SmartScreen and `signtool verify` fail; in-app/website EXE untrusted. |
| **Scope** | SSL.com / Sectigo reissue onto GCP KMS `okvevo-authenticode/cryptoKeyVersions/1` (do **not** bump the key version); `apps/desktop/build/codesign/okvevo-chain.pem` |
| **Fix** | Reissue on **version 1 of the same key**. Replace committed PEM (leaf+intermediate). Keep `WIN_PUBLISHER_NAME`. |
| **Verify** | Pubkey of new leaf == `kms_pub.pem`; EKU=Code Signing; staging `sign_verify=true --ref staging` green. |
| **Notes** | Logged with Windows signing PR. |

### [ ] SmartScreen reputation for signed NSIS

| Field | Value |
|-------|-------|
| **Gate** | Required before wide public launch |
| **Risk if skipped** | Users see “Windows protected your PC” for weeks after first signed ship. |
| **Scope** | Website EXE + in-app update |
| **Fix** | Ship signed builds; do not disable SmartScreen. Optional EV later. |
| **Verify** | Fresh VM download of production NSIS; SmartScreen warning trend documented. |
| **Notes** | Expected. Unsigned beta already warns. |

### [ ] `v*` tag ruleset (only you) + optional WIF `job_workflow_ref` pin

| Field | Value |
|-------|-------|
| **Gate** | Required before public launch / security |
| **Risk if skipped** | Anyone with write can push `v*` and mint a WIF token / production pack. |
| **Scope** | GitHub rulesets on `Jaikarans2003/okvevo-app-local-machine`; GCP WIF attribute condition |
| **Fix** | Tag ruleset: only Karan can create `v*`. Optionally pin WIF to `job_workflow_ref` of pack.yml. |
| **Verify** | Non-admin cannot create `v1.2.3`; WIF still works on staging + tags. |
| **Notes** | Console-only. Logged with Windows signing. |

### [ ] Turn on `WIN_SIGN_ALL_PE` before wide public launch

| Field | Value |
|-------|-------|
| **Gate** | Required before public launch (after SSL.com confirms signing volume in writing) |
| **Risk if skipped** | SAC / WDAC blocks unsigned `.pyd`/`.dll`/`.node` inside the NSIS tree. |
| **Scope** | `vars.WIN_SIGN_ALL_PE`, `after-pack.mjs` jsign `@filelist` |
| **Fix** | Set `WIN_SIGN_ALL_PE=1` after SSL.com written limits. May require `create_credentials_file: true` if auth→signed ≥40 min. |
| **Verify** | `sign_verify` log: pe_class Valid counts; no unsigned payload PE except skipped vendor-signed / uv-cache. |
| **Notes** | Default remains `.exe` only via the electron-builder hook (`signExts` unset). |

## Should fix before live (lower severity)

### [ ] Lead / orchestrator routing (Hermes v0.23.0)

| Field | Value |
|-------|-------|
| **Gate** | Should fix / Nice-to-have (backlog only for hotfix PR 2.1) |
| **Risk if skipped** | Multi-bot “lead” / orchestrator UX from Hermes v0.23.0 stays unused; product still works with explicit @mentions and group chat. |
| **Scope** | Desktop bots plugin + any upstream lead/orchestrator surfaces after v0.23.0 sync |
| **Fix** | Product decision + OkVevo-facing wiring when prioritized; not part of the icon/@okvevo hotfix. |
| **Verify** | Manual: lead/orchestrator flows documented in TESTING.md when implemented. |
| **Notes** | Logged 2026-11-12 with hotfix PR 2.1 (plan: backlog only). |

### [ ] Approval withdrawn after a long freeze (upstream session turn lease)

| Field | Value |
|-------|-------|
| **Gate** | Should fix (upstream) |
| **Risk if skipped** | After a long main-process freeze a pending approval is withdrawn; the tester must send the request again. |
| **Scope** | Upstream `agent/turn_facade_lease.py`, `agent/runtime_session_store.py` — not edited by OkVevo. Evidence: `docs/okvevo/UPSTREAM-KNOWN-ISSUES.md`. |
| **Fix** | Wait for https://github.com/NousResearch/hermes-agent/issues/139959. Workaround `event_loop_block_stack` logs the blocked stack so the cause can be found. |
| **Verify** | On each sync, re-check #139959 / #144503; `python3 scripts/okvevo/check_workarounds.py` warns when closed. |
| **Notes** | Logged 2026-10-30. Draft comment for #139959 is in UPSTREAM-KNOWN-ISSUES.md, not posted. |

### [ ] gpt-image-2 edit without `image_size` is priced as 1024×1024

| Field | Value |
|-------|-------|
| **Gate** | Should fix / Nice-to-have |
| **Risk if skipped** | The image tool calls `openai/gpt-image-2/edit` without `image_size`; Fal uses `auto` (output follows the input image) while `rateCard.imageSizeKey` prices 1024×1024 (and any preset other than `square`/`square_hd` also falls back to 1024×1024). Charged credits can differ from Fal's bill. |
| **Scope** | OkVevo-Web `src/lib/fal/rateCard.ts` `imageSizeKey`; `tools/image_generation_tool.py` edit path |
| **Fix** | Either send an explicit `{width, height}` from the image tool, or price `auto`/presets from the measured input image and refuse unknown presets before the hold. The drama adapter already sends `{width, height}` only. |
| **Verify** | `npx tsx src/lib/fal/rateCard.selfcheck.ts` with an `auto` and a `landscape_16_9` case; billing-events reconcile on one edit job. |
| **Notes** | Logged 2026-10-12 while fixing the Fal request contract. Not on the G3 drama path. **2026-12-22 check:** still open. `quantity.ts` settles from the output image size when Fal returns it, but the reserve falls back to 1024×1024 for `auto`; a larger output is capped at the reserve and OkVevo absorbs the difference (`fal-over-reserve` alert). The user is never overcharged. |

### [ ] Audit Tailwind rounded-* vs --radius-scalar 0.2

| Field | Value |
|-------|-------|
| **Gate** | Should fix before live |
| **Risk if skipped** | Semantic `rounded-sm`…`rounded-4xl` compute to 20% of Tailwind defaults (`rounded-3xl` = 6.4px, `rounded-2xl` = 4.8px at 16px root). Buttons, dialogs, cards, settings, attachments, and widget-shell look sharper than the class names imply; easy to miss until someone zooms a specific chrome piece. |
| **Scope** | `apps/desktop/src/**` usages of `rounded-sm`/`md`/`lg`/`xl`/`2xl`/`3xl`/`4xl` (not `rounded-full` stadiums that rely on clamping, not `--composer-corner-radius` from the 2026-09 composer/bubble pass). First hits: `widget-shell.ts`, `composer-dock.ts` `composerPanelCard`, `attachments.tsx`, dialogs, settings, shadcn `components/ui/*`. |
| **Fix** | Inventory intended vs computed px using packaged asar CSS + Chromium `getComputedStyle` (same method that proved `rounded-3xl` ≠ 24px). Then either (a) raise `--radius-scalar` so semantic utilities match design, or (b) keep the scalar and switch surfaces that need real 8–24px radii to unscaled tokens. Do not mix both without a written rule. |
| **Verify** | Packaged CSS: sample 5 high-traffic surfaces; report computed `border-radius`. A 200×200 `.rounded-3xl` probe must match the chosen policy (today **6.4px**). |
| **Notes** | Logged 2026-09-02 from bubble/composer/HUD polish. That pass uses `--composer-corner-radius: 1.5rem` (unscaled) for composer/bubbles/HUD only — do not expand it to widgets. |

### [ ] Public Settings/cron still show vendor-prefixed model ids

| Field | Value |
|-------|-------|
| **Gate** | Should fix before live |
| **Risk if skipped** | Public Settings → Models and cron still print raw ids like `anthropic/claude-opus-4.8` even after the OpenRouter group is labeled OkVevo. Users see the upstream vendor in the model value. |
| **Scope** | [`apps/desktop/src/app/settings/model-settings.tsx`](apps/desktop/src/app/settings/model-settings.tsx) model `<SelectItem>` (main ~L859, aux ~L1013); [`apps/desktop/src/app/cron/index.tsx`](apps/desktop/src/app/cron/index.tsx) ~L1353 |
| **Fix** | Render the same prettified names `displayModelName` already uses in the composer pill. Keep wire ids as Select values. Do not invent a second per-model naming scheme. |
| **Verify** | Public pack: Settings model dropdown and cron model items show `Opus 4.8` / `GPT-5.5`, not vendor-prefixed ids. OpenRouter group label remains OkVevo. |
| **Notes** | Logged 2026-09-06 with public OpenRouter→OkVevo branding. That pass fixed the `openrouter` slug on the aux current line and ModelPickerDialog heading; this leftover is model ids, not the provider slug. |

### [ ] Public Skills TTS panel still shows per-provider voice fields

| Field | Value |
|-------|-------|
| **Gate** | Nice-to-have before live |
| **Risk if skipped** | Public Settings → Voice only shows Voices + Max Recording Length, but Skills → TTS `ToolsetConfigPanel` can still show ElevenLabs/OpenAI voice rows. Launch re-forces `tts.provider=edge`, so a leftover provider does not stick. |
| **Scope** | `apps/desktop/src/app/settings/toolset-config-panel.tsx` |
| **Fix** | Reuse `isByokChromeVisible()` / `isConfigKeyVisible` so public Skills TTS matches the Voice tab (Edge voice picker only). |
| **Verify** | Public pack: Skills → TTS has no provider switcher; leftover `tts.provider=elevenlabs` becomes Edge after relaunch. |
| **Notes** | Logged 2026-09-07 with Voice/Memory/Plugins public hide. Internal Voice Shortcut YAML (`voice.record_key`) still edits CLI, not desktop `composer.voice` — same ceiling, internal-only. |

### [ ] Landing page: exact React Bits Pro blocks + free-trial card

| Field | Value |
|-------|-------|
| **Gate** | Nice-to-have |
| **Risk if skipped** | None for users. Navbar, footer and pricing on www.okvevo.com are in-house look-alikes of `@reactbits-pro/navigation-2`, `footer-8` and `pricing-1`, not the licensed blocks. The "free trial card" from `pricing-1` is not shown because no free trial exists as a product. |
| **Scope** | `OkVevo-Web/src/components/landing-page/Navbar.tsx`, `Footer.tsx`, `Pricing.tsx`; `OkVevo-Web/components.json` (`@reactbits-pro` registry) |
| **Fix** | Karan adds `REACTBITS_LICENSE_KEY` to `OkVevo-Web/.env.local` (never paste the value in chat), then run `npx shadcn@latest add @reactbits-pro/navigation-2 @reactbits-pro/footer-8 @reactbits-pro/pricing-1` and port our links/Razorpay wiring into them. Add the trial card only if a free trial is actually offered. |
| **Verify** | Registry add succeeds (no 401); `/` renders the licensed blocks; checkout buttons still open Razorpay for USD and INR, Monthly and Annual. |
| **Notes** | Logged 2026-10-04. Registry returned 401 without a license key, so the look-alikes shipped instead. |

### [ ] Fal `units`-priced models unmetered (GPT Image, Seedream Pro, Gemini Omni, …)

| Field | Value |
|-------|-------|
| **Gate** | Should fix before live |
| **Risk if skipped** | Catalog rows whose live Fal price unit is `units`/`credits` (GPT Image `units` @ 1.0, Seedream Pro, Gemini Omni Flash, …) stay `shipped: false` — the `model=` schema and the gateway allowlist cannot offer them, so the photo/video menu is narrower than the catalog Karan maintains. |
| **Scope** | `OkVevo-Web/src/lib/fal/quantity.ts` (`refusing to guess quantity for unit=...`), `OkVevo-Web/src/lib/fal/allowlist.ts`, `OkVevo-Web/src/lib/fal/media-catalog.json` + `hermes-agent/okvevo/media-catalog.json` (flip `shipped` together, bytes identical) |
| **Fix** | Map each `units`-priced endpoint's real per-unit price (Fal pricing API `unit_price` × verified conversion), extend `quantity()` for the unit or pin a per-endpoint conversion, add to `METERABLE_ENDPOINTS`, then flip `shipped: true` in BOTH catalog copies. |
| **Verify** | `node --experimental-strip-types src/lib/fal/mediaCatalog.selfcheck.ts` stays green; a quote + submit for a newly shipped id debits ≥ Fal cost × `MARGIN`; `scripts/check_media_catalog.py` green. |
| **Notes** | Logged 2026-09-09 with the media catalog pass. Drift between the two catalog copies is fail-closed by design (gateway 400s, tool errors) — never silent unmetered spend. **2026-12-22 check:** still open. Desktop catalog photos: 6/15 shipped; unshipped = nano-banana lite ×2, gpt-image-1.5 ×2, seedream v5 pro ×3, grok-imagine-image ×2. |

### [ ] Seedream layerize output pipeline (layer PNGs / compositor)

| Field | Value |
|-------|-------|
| **Gate** | Nice-to-have |
| **Risk if skipped** | `bytedance/seedream/v5/pro/layerize` stays `shipped: false`; users cannot get editable-layers output (base + up to 16 transparent PNGs, z_index, bounding boxes) even though the catalog keeps Karan's product-shoot note verbatim. |
| **Scope** | `tools/image_generation_tool.py` (single-`image` result shape), `apps/desktop/src/lib/generated-images.ts` (single-still render), catalog row `shipped` flag |
| **Fix** | Either dump layer PNGs as files (no compositor) or build a layer UI; then flip `shipped: true`. Do not advertise layerize as a working `image_generate` mode until one of those exists. |
| **Verify** | A layerize call returns usable layer files (or renders layers in the desktop UI); catalog selfchecks stay green. |
| **Notes** | Logged 2026-09-09. `.psd` today is only a binary-extension allowlist entry — no PSD writing exists. |

### [ ] Missing Fal plugin video modes (r2v / director / v2v / a2v / LTX 2.5 / Kling o3, turbo/fast families)

| Field | Value |
|-------|-------|
| **Gate** | Should fix before live |
| **Risk if skipped** | Catalog rows for minimax h3-max `reference-to-video`/`director`, kling v3 turbo/pro + o3 (incl. v2v/r2v), seedance r2v + `/fast`, grok r2v, gemini-omni-flash v1.1, ltx-2.5 pro/fast (incl. a2v) stay `shipped: false` — the Fal plugin speaks t2v/i2v only, so those rows are catalog memory, not runnable models. |
| **Scope** | `plugins/video_gen/fal/__init__.py` (`FAL_FAMILIES`, modality routing, `max_reference_images`), `OkVevo-Web/src/lib/fal/allowlist.ts`, both catalog copies |
| **Fix** | Per family: add the endpoint + payload shape to the plugin (reference images, video-in, audio-in as applicable), verify live `unit` metering, add to `METERABLE_ENDPOINTS`, flip `shipped: true` in both catalog copies. JSON cannot invent HTTP shapes — each new family is a code change. |
| **Verify** | For each flipped row: `video_generate` with that `model=` + matching mode inputs succeeds through the OkVevo gateway and `/billing` shows the debit; both catalog selfchecks green. |
| **Notes** | Logged 2026-09-09. Plan's "Out of this pass" list is the source of truth for the full set. **2026-12-22 check:** partly done. Shipped since: h3-max r2v, seedance 2.0/2.5 r2v, ltx-2.3 a2v + extend. Still `shipped: false`: h3-max director + turbo, all kling v3 turbo / o3 (incl. v2v), seedance 2.0 fast + mini r2v, grok-imagine r2v, gemini-omni-flash v1.1, ltx-2.5 pro/fast, wan-3.0-prime. |

### [ ] xAI edit/extend tools still registered inside the `video_gen` toolset

| Field | Value |
|-------|-------|
| **Gate** | Nice-to-have (internal channel only — public hides xAI rows) |
| **Risk if skipped** | `xai_video_edit` / `xai_video_extend` merge into the `video_gen` toolset via the plugin registry, so the toolset toggle and the unified `video_generate` surface are not independent of xAI-specific edit/extend workflows. |
| **Scope** | `toolsets.py` (`video_gen` static membership), `tools/xai_video_tools.py` (registry toolset target) |
| **Fix** | Split xAI edit/extend into their own toolset (or document the merge as final). Static membership stays `["video_generate"]` for subset inference (issue #49622). |
| **Verify** | `hermes tools` shows the split; disabling `video_gen` does not remove xAI edit/extend and vice versa; `tests/plugins/video_gen/test_xai_plugin_integration.py` green. |
| **Notes** | Logged 2026-09-09 with the media catalog pass. Runtime merge (`include_registry=True`) + xAI credential `check_fn` keep current behavior correct, just not separable. |

### [ ] Capabilities (Bot Advanced + Sessions) as one future pass

| Field | Value |
|-------|-------|
| **Gate** | Should fix |
| **Risk if skipped** | Two Capabilities surfaces can drift if patched separately; hub branding (row above) lives inside both. |
| **Scope** | `plugins/hermes-bots/create-dialog.tsx`, `profile-config.tsx`, `apps/desktop/src/app/skills/**` |
| **Fix** | One pass covering Bot Advanced Capabilities and the Sessions-level Skills page together (including hub iframe). |
| **Verify** | Both surfaces stay in sync; hub no longer Hermes-branded. |
| **Notes** | 2026-09-13 Karan confirmed both load as designed (Skills/Tools/MCP; brief loading is expected). Do not split the two surfaces. |

### [ ] Tag pack writes the live `okvevo/stable/latest*.yml` before Publish release

| Field | Value |
|-------|-------|
| **Gate** | By design, not a blocker (Karan, 2026-12-22): pushing a `v*` tag is the release approval. |
| **Risk if skipped** | `archiveFeed --prefix okvevo/stable` (run by each OS job on a `v*` tag) writes `okvevo/stable/latest*.yml`, per platform (Mac's can land while the Windows job fails). Today no shipped app reads those files: Mac reads `releases/darwin/stable/stable-mac.yml` (Publish only) and Windows NSIS has no working in-app updater. The risk becomes real only if an updater starts reading `latest*.yml`. |
| **Scope** | `apps/desktop/scripts/publish-release-feed.mjs` `archiveFeed` prefix block; `.github/workflows/okvevo-desktop-production.yml` `feed_prefix: okvevo/stable`. |
| **Fix** | Decide with Karan: drop the prefix live yml + stable-name writes from `archiveFeed` so only `publishPointers` (Publish release) writes `okvevo/stable/latest*.yml`, after an HTTPS check of the prefix installers. |
| **Verify** | After a tag pack, `curl -s https://releases.okvevo.com/okvevo/stable/latest-mac.yml` still shows the previous version until Publish release runs. |
| **Notes** | Found 2026-11-08 during PR 1.5. PR 1.5 only moved the prefix yml to be `archiveFeed`'s last write. Introduced in `464c6f8007` (2026-10-24). **Risk (2026-12-22):** the Mac and Windows pack jobs archive separately, and each writes its own live `okvevo/stable/latest*.yml`. If Mac succeeds and Windows fails, Mac users get vX.Y.Z while Windows stays on the old version (and the tag also starts the Microsoft Store path). Recovery is re-running the failed Windows job or a fix-forward patch tag. |

### [ ] Small-size icon: simplified monogram for 16–48 px

| Field | Value |
|-------|-------|
| **Gate** | Should fix / Nice-to-have (not required before live) |
| **Risk if skipped** | Dock / tray / Taskbar at ≤48 px show a muddy OKVEVO wordmark; brand is recognizable as the orange squircle but the letters are not legible. |
| **Scope** | `scripts/okvevo/make_icons.sh`; `brand/assets/apps/desktop/assets/` |
| **Fix** | Provide a simplified monogram/symbol asset for 16–48 px. Teach `make_icons.sh` to use the symbol at ≤48 px and the full wordmark above that. |
| **Verify** | After the symbol lands: regenerate icons; at 16 / 32 / 48 px the mark is legible next to Finder/Safari (or Windows taskbar peers). |
| **Notes** | Logged 2026-11-11 during OkVevo polish cleanup. First ship uses the full wordmark with Apple macOS icon-template margin on the 1024 canvas at all sizes. |

### [ ] Desktop typecheck and ESLint errors on staging, and neither runs in OkVevo CI

| Field | Value |
|-------|-------|
| **Gate** | Should fix |
| **Risk if skipped** | Type errors land unseen. One is a real crash: `apps/desktop/electron/remote-lifecycle.ts` references `remoteOkVevoPath` (bad rebrand of `remoteHermesPath`, commit `464c6f8007`), a ReferenceError if that remote-path error is ever built (remote mode is off in local-only v1). |
| **Scope** | `.github/workflows/okvevo-checks.yml`; renderer `tsc` errors in `about-settings.test.ts`, `settings-search.test.ts`, `model-catalog-menu.tsx`, `titlebar-controls.tsx`, `assistant-message.tsx` (`errorHelpEmail` not in `i18n/types.ts`), `desktop-install-overlay.test.tsx`, `i18n/catalog.ts`, `i18n/en.ts`, `model-options.test.ts`, `provider-branding.test.ts`; Electron `main.ts` theme type + `remote-lifecycle.ts`; ESLint errors in `main.ts` (import order) and `plugins/hermes-bots/profile-ops.ts` (restricted `@/lib/okvevo-provision` import). |
| **Fix** | Fix the errors (OkVevo i18n keys into `i18n/types.ts`, restore `remoteHermesPath`, route provisioning through the plugin SDK), then add `npm run check:lint` to OkVevo checks. |
| **Verify** | `cd apps/desktop && npm run check:lint` exits 0 locally and in OkVevo checks. |
| **Notes** | Logged 2026-11-09 during the v0.23.0 sync. All exist on `staging` (`375e8e51e0`); the sync added none (renderer `tsc` 19 = 19, ESLint 3 = 3). The pre-commit ESLint hook fails on them, so the sync merge commit used `--no-verify` with Karan's approval. |

### [ ] Drop `open-bot-avatar` from `.npmrc` min-release-age excludes (on/after 2026-12-10)

| Field | Value |
|-------|-------|
| **Gate** | Nice-to-have |
| **Risk if skipped** | Exception list keeps growing; a package that is old enough for the 14-day gate still needs a hand-maintained exclude. |
| **Scope** | Root `.npmrc` (`min-release-age-exclude[]=open-bot-avatar`) |
| **Fix** | On or after **2026-12-10**, delete that exclude line (0.5.2 released 2026-11-26). |
| **Verify** | `npm ci` at repo root and in `apps/desktop` still exits 0. |
| **Notes** | Deferred 2026-12-06 on `fix/okvevo-ui-followups` (before 2026-12-10). Also noted in `docs/okvevo/ui-revamp/REPORT.md` §10. |

---

## Later ideas

### [ ] Windows nsis-web installer, package on OkVevo R2

| Field | Value |
|-------|-------|
| **Gate** | After v1.0.2 is live. Do not build before that. |
| **Risk if skipped** | The Windows download stays a ~2.14 GB NSIS `.exe`. Slow installs, and every staging/production version stores another full copy on R2. |
| **Scope** | `apps/desktop/electron-builder.config.cjs` (`win`/`nsis`), `.github/workflows/okvevo-desktop-pack.yml`, `apps/desktop/scripts/publish-release-feed.mjs`, `docs/okvevo/CI-CD.md` |
| **Fix** | Switch the Windows website installer to electron-builder `nsis-web`. Host the `.nsis.7z` package on `releases.okvevo.com` (our R2), not a third-party CDN. Keep the in-app `latest.yml` updater path working for NSIS installs. |
| **Verify** | Staging Windows download is the small web installer; install completes from the R2 package URL; About shows the staging version; Update now still works N → N+1. |
| **Notes** | Logged 2026-12-26. Unpacked Windows tree from staging 1.0.83 (KiB): `agent-payload` 6,419,649; `venv/Lib` 1,353,563; `llamacpp-hip` 1,174,452; `uv-cache/archive-v0` 1,067,806; `llamacpp-cuda` 730,056; payload `ffmpeg` 437,625; `git` 410,916; `chromium` 403,290; `resources/ffmpeg` 261,716; `python` 157,949. Size cuts belong in OkVevo-owned pack steps. Do not start this in the v1.0.2 release. |

### [ ] Auto-prune R2 after Publish release (keep 3)

| Field | Value |
|-------|-------|
| **Gate** | After v1.0.2 is live. Do not build before that. |
| **Risk if skipped** | Versioned installers pile up (~4.9 GB per staging version). A one-shot cleanup does not stay clean. |
| **Scope** | `apps/desktop/scripts/publish-release-feed.mjs` (`CATALOG_KEEP_N`, `retainCatalog`), `apps/desktop/scripts/publish-release-feed.test.mjs` |
| **Fix** | After a successful publish, keep the 3 newest by the same rules as the 2026-12-26 cleanup: staging keeps the 3 newest versions; production keeps the 3 newest OkVevo releases by release date (not version number); always keep live `latest*.yml` / `releases/darwin/**` / download-button names / `deps/`. A `stable` mark does not save a 4th version. Lower `CATALOG_KEEP_N` from 10 to 3. Run last. A cleanup error must never fail a release. Test first. |
| **Verify** | Unit tests cover keep/delete, date-vs-semver (Nia `0.18.x` must not win), and cleanup failure leaving publish green. After a staging publish, only 3 staging versions remain. |
| **Notes** | Logged 2026-12-26. One-shot R2 delete waits for Karan's `yes, delete` and must not run while a staging or production build is publishing. |

### Thin shell only if the installer stays too large

The stripped-Python swap was reverted on 2026-11-27. Measure unpacked sizes from a green pack first. Any later size cut belongs in OkVevo-owned pack steps. A future runtime download must be a signed, checksummed artifact from `releases.okvevo.com`, never the source repo.

### Desktop short-drama removed; portal drama stays

Desktop pack no longer ships the short-drama skill, `okvevo/fal-schemas/`, or `okvevo/drama-cards.json` (`fd37346e39`, 2026-11-26). The OkVevo-Web drama route and rate-card audio entries stay until a later product decision.

### manage_bot from chat (descoped)

| Field | Value |
|-------|-------|
| **Gate** | Later idea — **not** Required before public launch |
| **Status** | **Descoped — not needed; Bots UI covers create/edit/delete. Decided by Karan, 2026-11-12.** |
| **Risk if skipped** | Chat cannot create/list/update bots; Bots UI still can. |
| **Scope** | Was `plugins/okvevo/` port of fork `tools/manage_bot_tool.py` |
| **Notes** | Was Hard-gate / RELEASE BLOCKER for main. Closed out of Hard gates 2026-11-12 so Publish can run. Revisit only if product asks for chat-driven bot CRUD. |

### Older stable versions on `/okvevo-download`

| Field | Value |
|-------|-------|
| **Gate** | Later idea / Nice-to-have |
| **Risk if skipped** | Testers who need an older build must use versioned R2 URLs by hand. |
| **Scope** | OkVevo-Web `/okvevo-download` + `releases.json` from Publish |
| **Fix** | Add an “Older stable versions” section fed from `https://releases.okvevo.com/releases.json`. |
| **Verify** | Page lists prior stable versions with working download links after at least two Publishes. |
| **Notes** | Logged 2026-11-12 with fix-forward rollback policy (ship v0.1.1 rather than downgrade). |

---

## Closed

_(Move items here when done.)_

| Item | Closed | Evidence |
|------|--------|----------|
| CLI update-check / release links still point at Nous | 2026-12-22 | Not relevant: `hermes_cli/banner.py` gives forks no release link; desktop users never see the CLI banner. |
| Public docs still quote Hermes fallback identity | 2026-12-22 | Not relevant: OkVevo does not publish `website/docs` (upstream Hermes docs site). |
| Dev/tooling scripts still default to Nous upstream (non-bootstrap) | 2026-12-22 | Not relevant: developer-only scripts; bootstrap/install paths already point at OkVevo. |
| Clone-shipped TUI + web dashboard still say “Hermes” in many user-facing strings | 2026-12-22 | Won't-do: the OkVevo desktop app never renders `ui-tui/` or `web/src`; only the CLI `hermes dashboard` does. Karan said delete. |
| Legal pages (privacy, terms, refund/cancellation, contact) linked from checkout and footer | 2026-12-22 | OkVevo-Web `/legal` has privacy, terms, refund, subscription-billing, grievance sections + `/api/contact`; footer links Privacy/Terms. |
| Gateway reserved-job TTL sweeper | 2026-12-22 | OkVevo-Web `releaseExpiredHolds.ts` + Scheduler `okvevo-release-expired-holds` (*/5) ENABLED on testing and production. |
| Fal capture throughput + production capture job | 2026-12-22 | Scheduler `okvevo-media-capture` (*/10) ENABLED on testing and production. |
| OkVevo gateway upload route for large Fal reference files (>20MB) | 2026-12-22 | OkVevo-Web `/api/fal/uploads` + `/complete`; called from `plugins/okvevo/media.py`. |
| Update-stop dialog links the Nous updating guide | 2026-12-22 | No Nous URL left in `apps/desktop/electron/update-handoff-report.ts`. |
| Gateway survives app quit — ownership unclear (observed pid 10572) | 2026-12-22 | By design since #127: quit leaves the gateway running and relaunch attaches to it (10/10 quit→relaunch, see row below). |
| OkVevo desktop sign-in verified on Mac and Windows | 2026-12-22 | Confirmed done by Karan. |
| Windows Taskbar screenshot of rounded Nia icon | 2026-12-22 | Confirmed done by Karan. |
| Desktop Settings → Billing visual check on Mac and Windows | 2026-12-22 | Confirmed done by Karan. |
| Razorpay Dashboard: subscribe `subscription.updated` | 2026-12-22 | Confirmed done by Karan. |
| Live-mode dual-currency Razorpay plans (6 USD + 6 INR) | 2026-12-22 | Confirmed done by Karan. |
| INR Payment Links for Add Credits | 2026-12-22 | Confirmed done by Karan. |
| Test-mode billing v2 E2E (INR/USD cards, upgrade, downgrade, cancel) | 2026-12-22 | Confirmed done by Karan. |
| Change Plan disclaimer (web + desktop) | 2026-12-22 | Confirmed done by Karan. |
| Branch protection on staging and main | 2026-12-22 | Rulesets `protect-staging` + `protect-main` active; staging/main require OkVevo checks (`gh api …/branches/{b}/protection`). |
| Phase C: staging pack must upload installers directly to R2 | 2026-12-22 | Staging `sync` uploads installers to R2; `okvevo/staging/OkVevo-mac-arm64.dmg` → 200 (1.0.81). GitHub `okvevo-mac`/`okvevo-win` artifact copies still upload — only matters if the repo goes private (see privatize item). |
| Wire Cloud Scheduler → `/api/cron/fx-drift` | 2026-12-22 | `okvevo-fx-drift` `0 9 * * 1` ENABLED on okvevo-testing and text2video-16cbf (`gcloud scheduler jobs list`). |
| First OkVevo Publish: switch the website's production download buttons to `OkVevo-*` | 2026-12-22 | Root `OkVevo-mac-arm64.dmg` / `OkVevo-win-x64.exe` → 200; OkVevo-Web `nia-downloads.selfcheck.ts` asserts the OkVevo names. |
| Skills Hub iframe still Hermes-branded | 2026-12-22 | OkVevo hosts the Skills Hub picker; Nous iframe never loads (`apps/desktop/src/plugins/hermes-bots/skills-hub.tsx`). |
| Before Mac signing: no runtime writes inside the .app (`PYTHONPYCACHEPREFIX` outside the bundle) | 2026-12-12 | [#112](https://github.com/Jaikarans2003/okvevo-app-local-machine/pull/112). Packed Mac CI runs `scripts/okvevo/prove-bundle-unchanged.sh` after launch. |
| Quit → relaunch ×10 on the signed staging build: the app works every time and attaches to the running gateway (no draining/ensure_failed, no exit 75) | 2026-12-18 | [#127](https://github.com/Jaikarans2003/okvevo-app-local-machine/pull/127). Signed, notarized staging 1.0.75 on Mac: 10/10. The same gateway PIDs (18073, 18076) survived every quit; every relaunch logged `Hermes gateway is ready`; no draining, ensure_failed, exit 75 or reclaim. |
| Update N → N+1: the app works after the update, and the running gateway is the NEW version | 2026-12-18 | Mac: "Update now" 1.0.75 → 1.0.76. Log: `owner runs 2bc3d2c… but this OkVevo is f7e57cf…; restarting it` → `Hermes gateway is ready`. One gateway (PID 27237), `code_sha` f7e57cf = the 1.0.76 commit. Windows: 1.0.76 installed after uninstall + reinstall (over-install failed; tracked under "Make Windows in-app Update now work before launch"). Old gateway PID 20628 gone; exactly one `gateway run` (PID 11344) from the new install; the app answers chat. |
| Billing summary stale `razorpaySubscriptionId` after leave-super-org-then-rebuy | 2026-11-22 | Clear subscription pointer on leave: [OkVevo-Web #54](https://github.com/Jaikarans2003/OkVevo-Web/pull/54). L2 run [45008628935](https://github.com/Jaikarans2003/OkVevo-Web/actions/runs/45008628935). |
| manage_bot RELEASE BLOCKER (chat create/list/update) | 2026-11-12 | Descoped — Bots UI covers it; moved to Later ideas. Decided by Karan. |
| Mac updater stable-mac.yml feed path | 2026-11-11 | feat/okvevo-polish-cleanup: publish dual-writes releases/darwin/stable/stable-mac.yml with absolute installer URLs; smoke GETs Hermes path |
| @okvevo display alias for default bot | 2026-11-11 | feat/okvevo-polish-cleanup: claim @default/@hermes/@nia twins; tests retargeted |
| Desktop SemVer set to 0.1.0 | 2026-11-11 | feat/okvevo-polish-cleanup: apps/desktop/package.json version 0.1.0 |
| Unused brand locales deleted; Nia scan covers src/i18n/ | 2026-11-11 | feat/okvevo-polish-cleanup: deleted brand/locales overlays + desktop stubs; check_branding scans i18n for Nia |
| Redirect the retired `releases.okvevo.com/staging/Nia-*` links to the OkVevo staging files | 2026-11-10 | Karan added two Cloudflare 302 Redirect Rules (`okvevo.com` zone). Verified: `staging/Nia-mac-arm64.dmg`, `Nia-win-x64.exe` and the versioned `Nia-0.17.57-*` installers → 302 to `okvevo/staging/OkVevo-mac-arm64.dmg` / `OkVevo-win-x64.exe` (200, 0.0.17); `staging/latest*.yml` and zips still 200 for old Nia installs. Re-checked 2026-11-10 after Karan switched both rules to path-based expressions: with and without `?utm=x`, stable and versioned Nia installers → 302 to the OkVevo staging files; `staging/latest-mac.yml`, `latest.yml` and the zip → 200, not redirected. The old staging feed never had `.blockmap` files (404, no `location`; its yml lists none), and production root `Nia-0.18.5-*.blockmap` → 200. Verify: `curl -sI 'https://releases.okvevo.com/staging/Nia-mac-arm64.dmg?utm=x'` → 302. |
| Sync Hermes v0.22.4 → v0.23.0 (was "Sync Hermes v0.22.5") | 2026-11-09 | Direct `git merge v0.23.0` on `sync/hermes-v0.23.0`, 16 conflicts resolved; Nous sign-in / usage windows / Webapp off in public builds; pins, PATCHES lists, gitleaks range moved to v0.23.0. PR: [OkVevo-Nia #76](https://github.com/Jaikarans2003/OkVevo-Nia/pull/76) (draft). Verify: `bash scripts/okvevo/check_upstream_delta.sh v0.23.0`; `scripts/run_tests.sh plugins/okvevo/tests/`; Mac + Windows pack E2E on the PR. |
| Staging upload publishes `latest*.yml` before the installers | 2026-11-08 | Installers first, HTTPS sha512/size check, `latest*.yml` last; R2 uploads retry; Publish release checks installers before the flip and smokes with `--version`. PR: [OkVevo-Nia #75](https://github.com/Jaikarans2003/OkVevo-Nia/pull/75). Verify: `npx vitest run --project electron scripts/publish-release-feed.test.mjs scripts/smoke-release-feed.test.mjs`. |
| Chat 429 says "Busy, retrying at HH:MM" from the portal `reset_at` | 2026-10-30 | Portal 429s (`in_flight_budget_exhausted`, `plan_concurrency_limit`) carry epoch `reset_at` + `Retry-After: 30` since OkVevo-Web `a654f958` (on `staging`, testing run 40293554138). `plugins/okvevo` maps (429, `reset_at`) to local-time copy with the built-in 429 flags. PR: [OkVevo-Nia #70](https://github.com/Jaikarans2003/OkVevo-Nia/pull/70). Verify: `scripts/run_tests.sh plugins/okvevo/tests/test_error_codes.py`. |

| Drama target file type the endpoint cannot return (G3 job 3) | 2026-10-13 | `portal_request_body` refuses unsupported target suffixes before quote/hold. PR: [OkVevo-Nia #53](https://github.com/Jaikarans2003/OkVevo-Nia/pull/53). Verify: `pytest tests/skills/test_drama_fal_contract.py -k "job3 or unsupported"`. |
| Fal capture job never captured | 2026-10-12 | `billing_events` key + unconditional `main()`. PR: [OkVevo-Web #12](https://github.com/Jaikarans2003/OkVevo-Web/pull/12) + [#13](https://github.com/Jaikarans2003/OkVevo-Web/pull/13). Verify: `npx tsx src/lib/fal/capture.selfcheck.ts`. |
| Drama portal adapter sends Fal-invalid bodies (G3 job 1) | 2026-10-12 | Bodies built from pinned Fal input schemas; portal schema guard before hold; schema drift in fal-drift. PR: [OkVevo-Nia #52](https://github.com/Jaikarans2003/OkVevo-Nia/pull/52) + [OkVevo-Web #11](https://github.com/Jaikarans2003/OkVevo-Web/pull/11). Verify: `pytest tests/skills/test_drama_fal_contract.py`; `npx tsx src/lib/fal/falSchema.selfcheck.ts`. |
| Drama voice-clone TTS endpoint unmapped | 2026-10-10 | `fal-ai/minimax/voice-clone` (not chatterbox). Consent, ≥10s, clone-once, 7-day warn. Verify: `pytest tests/skills/test_drama_portal_adapter.py`. |
| Drama Phase 2 video and audio inputs | 2026-10-10 | Code on `feat/drama-fal-portal` + `feat/drama-skills-portal-fal`. Native extend/edit/reference via signed uploads; formula reserve + billing-events capture (`FAL_BILLING_KEY` on capture SA only). Verify: `pytest tests/skills/test_drama_portal_adapter.py`; `npx tsx src/lib/fal/rateCard.selfcheck.ts`. Live smoke is G3. |
| Daily Fal spend guard (global circuit breaker) | 2026-10-10 | Superseded 2026-10-11. Was `dramaSwitches.ts` + hard stop. Replaced by an alert-only $250/day email and a per-plan queue. |
| falQueue.running keeps settled jobs | 2026-10-13 | Minute dispatcher prunes terminal `running` ids; aged queued holds blocked only by dead slots go `unknown` (credits held). Verify: emulator `pruneSettledRunningAbandonsAgedWaiter`; live hold `77816306-…` → unknown → released; job 4 retry settled. |
| Kill switch and daily spend breaker removed | 2026-10-11 | Generation always on. Slots Starter 2 / Pro 5 / Max 10, queue instead of reject, $250/day alert does not block. Verify: `npx tsx src/lib/fal/falQueue.selfcheck.ts`; `pytest tests/skills/test_drama_portal_adapter.py tests/tools/test_fal_common.py -k slot`. |
| www.okvevo.com download page (Mac / Windows buttons) | 2026-09-14 | `/nia` stable artifact URLs; `nia-downloads.selfcheck.ts`. Objects appear after **Publish release**. |
| Staging pack publishes stable download names under `staging/` | 2026-09-18 | `syncFeed` staging mode copies `Nia-{ver}-mac-arm64.dmg` / `Nia-{ver}-win-x64.exe` → `Nia-mac-arm64.dmg` / `Nia-win-x64.exe` under the staging prefix (same pattern as promote at root). Vitest `publish-release-feed.test.mjs`. |
| Pin packaged agent/runtime to the same release as the shell | 2026-09-14 | extraResources snapshot + stamp re-extract. Vitest `packaged-snapshot` / `pack-agent-snapshot` / bundled installer. |
| CI must inject OKVEVO_WEB_ORIGIN before the first signed release | 2026-09-14 | `okvevo-pack-env.json` + `STAGING_*`/`PROD_*` secrets. Vitest `write-okvevo-pack-env` / `okvevo-env`. **2026-09-18: fill-unset was wrong; non-empty pack keys overwrite.** |
| Connect GitHub repo to App Hosting backend `okvevo-web` | 2026-09-14 | **Won't-do.** Replaced by OkVevo-Web Actions `deploy.yml` (no Firebase GitHub auto-rollout). |
| Wire Cloud Scheduler → `/api/cron/allocation-refresh` | 2026-09-11 | Originally `nia-allocation-refresh`; renamed 2026-11-16 to `okvevo-allocation-refresh`. SM secrets + grantaccess; force-run → HTTP 200. Plan: `ops_billing_rollout_875b8a3c`. |
| Razorpay two-bucket SoT (allocation + topUp) + webhook/cron writers | 2026-09-11 | pending commit. Selfchecks: `credits.selfcheck`, `reserve.selfcheck` (FIFO 100+50 spend 120→0+30; Jan 31→Feb 28). Desktop vitest `okvevo-billing-listener.test.ts`. Ops cron/secrets closed same day — see Scheduler row above. |
| Settings → Gateway / OS keychain toggle | 2026-09-07 | pending commit. Public hides the whole Gateways tab (nav, palette, `?tab=gateway` / `connections` bounce to Appearance). Internal keeps the OS keychain toggle. |
| Next.js 16.3 vs App Hosting Cloud Build adapter | 2026-09-05 | pending commit. `okvevo-web` live at `https://okvevo-web--okvevo-testing.us-central1.hosted.app`. Adapter compiled Next **16.3.3**. First Cloud Build fail was Razorpay module-load, not the adapter. |
| Production LLM gateway SSE / Phase 3 checklist on App Hosting | 2026-09-05 | pending commit. Grant 10000 → streamed POST 200 `text/event-stream` + debit amount 1 (`creditBalance` 10000→9999) → zero-balance **402** `insufficient_quota` in 661ms. Signed-out BYOK: `test_okvevo_gateway.py` 8 passed. Cloud Run 300s unused; `minInstances` stayed 0. |
| Desktop auto-update git remote Nous → OkVevo-Nia; packaged apps use electron-updater at releases.okvevo.com | 2026-09-01 | pending commit (see `docs/FINISH-SIGNED-RELEASE.md` for the first signed tag) |
| First-install bootstrap clone/download URLs → OkVevo-Nia | 2026-08-31 | `07567979f4` |
| Installer SOUL.md seed + legacy Hermes upgrade | 2026-08-31 | `07567979f4` |
| Clone-shipped backend identity (Python, SOUL, locales, tests) | 2026-08-31 | `e23f5d5c05` |
| LOCAL_ONLY_V1 gates Settings → gateway Cloud/remote/SSH cards, cloud sign-in, connections registry, boot-failure cloud re-auth, and first-run “connect existing” | 2026-08-31 | pending commit (desktop visual rebrand; verify: Settings → gateway on a fresh profile — only the Local card) |
| Desktop/Electron shell rebrand (Nia → OkVevo) | 2026-10-22 | `282f8da75c2` on `feat/okvevo-upstream-reset`. productName OkVevo, appId `com.okvevo.app`. |
| `apps/desktop/package.json` author / repository.url / linux maintainer → OkVevo / OkVevo-Nia | 2026-08-31 | pending commit (desktop visual rebrand) |
