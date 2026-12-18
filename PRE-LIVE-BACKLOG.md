# Pre-live backlog

Items here are **not urgent day-to-day**, but **must be closed before any external tester or production ship** (“go live”). They are easy to defer and expensive to rediscover — keep this file current.

**Canonical repo:** `Jaikarans2003/okvevo-app-local-machine`  
**Last reviewed:** 2026-11-12 (v0.1.0 focus-group beta prep: `manage_bot` descoped; signing → Required before public launch; private-repo → Required before privatize; Publish greps open Hard gates only.)

## Current priority order

1. Ship v0.1.0 to production (promote staging → prod plan)
2. PR 3: CI safety net
3. Legal pages + website update
4. Admin dashboard (users, credits, grants, refunds, payments, support tickets, queries)
5. Code signing (Mac + Windows)

---

## How to use this file

1. **Before go-live / Publish:** every row in **Hard gates** must be `[x]` done (or the section empty of open `### [ ]`). **Required before live / public launch** should be `[x]` unless explicitly accepted with a dated waiver note.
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

### [ ] Legal pages (privacy, terms, refund/cancellation, contact) linked from checkout and footer

| Field | Value |
|-------|-------|
| **Gate** | Required before public launch / marketing (priority #3). Waived for v0.1.0 focus-group beta. |
| **Risk if skipped** | Checkout and footer lack company-policy legal surfaces; public marketing / paid launch is incomplete. |
| **Scope** | OkVevo-Web legal routes + footer/checkout links; copy decided with company policy after admin dashboard. |
| **Fix** | Ship privacy, terms, refund/cancellation, and contact pages; link from checkout and footer. Decide exact copy after the admin dashboard exists. |
| **Verify** | www footer + checkout link all four; pages render on production. |
| **Notes** | Logged 2026-11-12 with promote-staging-to-prod plan. |

### [ ] Move `electron-builder` from `27.0.0-alpha.8` to `27.0.0` stable once GA ships

| Field | Value |
|-------|-------|
| **Gate** | Required before public launch / follow-up maintenance |
| **Risk if skipped** | Staying on a prerelease `electron-builder` alpha pin risks drifting from upstream Hermes and missing GA macOS/Windows packaging fixes. |
| **Scope** | `apps/desktop/package.json`, root `package-lock.json`, `apps/desktop/scripts/patch-electron-builder-mac-binary.mjs` (re-validate if `@electron/osx-sign` bumps above `2.4.0`) |
| **Fix** | Once `electron-builder@27.0.0` stable is published, bump `apps/desktop/package.json`, regenerate `package-lock.json`, verify `macCodeSign.js` keeps `#10101` (`keychainPassword` on `set-key-partition-list`), and re-validate `patch-electron-builder-mac-binary.mjs` against the resolved `@electron/osx-sign` version. |
| **Verify** | `npm test` / desktop script unit tests + `sign_verify=true` macOS signing workflow green. |
| **Notes** | Logged 2026-12-12 on `feat/mac-signing`. `27.0.0-alpha.8` was adopted strictly to pick up `#10101` (`7abb30e3`) while preserving `@electron/osx-sign@2.4.0` and all v27 packaging scripts. |

### [x] Before Mac signing: no runtime writes inside the .app

| Field | Value |
|-------|-------|
| **Gate** | Required before public launch (before the first signed Mac ship) |
| **Risk if skipped** | A signed, notarized `.app` that writes `__pycache__` or rewrites `okvevo-pack-env.json` breaks its signature on first launch. Gatekeeper then treats the updated app as damaged. |
| **Scope** | Packed `OkVevo.app`. Electron: `backend-env.ts` / `main.ts`. CI: `b5-coding-smoke.sh` + post-B5 `codesign --verify`. Upstream bake/wrapper remain complementary, not the OkVevo root fix. |
| **Fix** | OkVevo-owned TS: set `PYTHONPYCACHEPREFIX=<app.getPath('userData')>/pycache` in `buildDesktopBackendEnv` (and pin the same on `process.env` after userData is final). B5 smoke exports the prefix to a scratch dir. Do not use `PYTHONDONTWRITEBYTECODE` (keeps startup cache). No upstream Hermes Python edits. |
| **Verify** | B5 then `codesign --verify --deep --strict --verbose=4` on the same unpacked app (fail + print added files on seal break). Vitest: spawn env `PYTHONPYCACHEPREFIX` points outside `.app`. Local: before/after `find` after B5 with prefix → zero added files. |
| **Notes** | Root cause of first `sign_verify` failure on `feat/mac-signing` (reorder hid it; reverted). Logged 2026-11-27; closed 2026-12-12 on PR #112. Add a bundle-unchanged check (`find` before/after + `codesign --verify --deep --strict`) after the packed macOS E2E, so the Electron spawn path is guarded, not just B5. Users on unsigned builds must manually install the first signed build once (Squirrel.Mac requires a signed running app). Announce this with the first signed production release. |

### [ ] Make Windows in-app "Update now" work before launch

| Field | Value |
|-------|-------|
| **Gate** | Required before public launch |
| **Risk if skipped** | Windows users never see an update offer. They stay on the version they installed until they download a new installer themselves. |
| **Scope** | `apps/desktop/scripts/write-build-stamp.mjs` (bundled win32 → `app-installer`), `apps/desktop/electron/updater/app-installer.ts`, staging/stable feed uploads |
| **Fix** | Today the Windows build is an NSIS `.exe`, but its stamp picks the App Installer updater. That only works for an install made from an `.appinstaller` file, and the feed has none (`okvevo/staging/OkVevo.appinstaller` is 404, only `latest.yml`). Either ship and install through an `.appinstaller` feed, or update NSIS installs with electron-updater from `latest.yml`. |
| **Verify** | Install Windows build N from the website, publish N+1, open Settings → About: "Update now" appears; click it; the app relaunches on N+1 and Task Manager shows one `python.exe … gateway run` with a new PID. |
| **Notes** | Found 2026-12-18 while planning the Update N → N+1 hard gate. Installing 1.0.76 over 1.0.75 on Windows also failed ("couldn't update"): the gateway keeps running after quit and holds files under the install folder. It needed uninstall + reinstall. Fix both together. |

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

### [ ] Branch protection on staging and main

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Direct pushes to `staging`/`main` can skip OkVevo checks. |
| **Scope** | GitHub repo Settings → Branches (or `gh api` branch protection). No GitHub Environments (Free-plan). |
| **Fix** | Require only checks that actually run on PRs to those branches (`OkVevo checks` jobs). Do not require Nous-only workflows. |
| **Verify** | A PR to `staging` cannot merge while OkVevo checks are red. |
| **Notes** | **Branch protection that requires status checks on a private repo needs a paid GitHub plan.** Free private repos cannot require checks. Public `okvevo-app-local-machine` can set protection now. Do not privatize until a paid plan exists, or accept unprotected private branches. |

### [ ] Phase C: staging pack must upload installers directly to R2

| Field | Value |
|-------|-------|
| **Gate** | Required before live (blocks privatize on GitHub Free) |
| **Risk if skipped** | Private Free artifact storage is **500 MB** shared with Packages. Staging still `upload-artifact`s DMG+zip+NSIS; after privatize the job fails or evicts other artifacts. |
| **Scope** | `.github/workflows/okvevo-desktop-pack.yml` staging `yml_mode`, `publish-release-feed.mjs` |
| **Fix** | Staging pack uploads installers **directly to R2** (same as production `versioned` archive under prefix `staging/`). No GitHub `upload-artifact` for installers. |
| **Verify** | Staging pack green with no `okvevo-mac`/`okvevo-win` artifacts; `https://releases.okvevo.com/okvevo/staging/latest-mac.yml` updates. |
| **Notes** | Logged 2026-09-21 with Phase B. Do **not** privatize until this is closed. Production tag pack already skips installer artifacts. |

### [ ] Phase C: staging must not run full pack + ci.yaml on every push

| Field | Value |
|-------|-------|
| **Gate** | Required before live (blocks privatize on GitHub Free) |
| **Risk if skipped** | Private Free included minutes are **2,000 / month**. One busy staging day (`ci.yaml` + macos/windows pack) can exhaust the quota; further Actions stop with no payment method. |
| **Scope** | `.github/workflows/okvevo-desktop-staging.yml`, `.github/workflows/ci.yaml` |
| **Fix** | Staging pack `workflow_dispatch` and/or `paths` filters so docs-only commits skip pack. Do not run full `ci.yaml` on every `staging` push once private; keep it on PRs. Optional $0 Actions budget. |
| **Verify** | A docs-only push to `staging` does not start macos/windows pack; `ci.yaml` still runs on PRs. Settings → Billing after the first private week. |
| **Notes** | Logged 2026-09-21 with Phase B (report-only in `docs/CI-CD.md`). Multipliers 2×/10× are **not** in current GitHub billing docs — confirm in the Billing UI. |

### [x] www.okvevo.com download page (Mac / Windows buttons)

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | About → Get the installer opens the homepage; testers can still download if the homepage has the files, but there is no dedicated Mac/Windows download surface. |
| **Scope** | OkVevo-Web `src/app/nia/page.tsx`, `src/lib/nia-downloads.ts` |
| **Fix** | `/nia` Mac/Windows buttons use stable `https://releases.okvevo.com/Nia-mac-arm64.dmg` and `Nia-win-x64.exe` (staging yaml prefixes `/staging`). Publish release overwrites those objects. |
| **Verify** | `node --experimental-strip-types src/lib/nia-downloads.selfcheck.ts` (OkVevo-Web). Opening `/nia` shows Mac/Windows buttons without placeholder copy. |
| **Notes** | Closed 2026-09-14 with CI/CD plan. Artifacts 404 until the first successful Publish release. 2026-11-10: names changed with the OkVevo rename; staging is `okvevo/staging/OkVevo-*`, production switch tracked in "First OkVevo Publish: switch the website's production download buttons". |

### [x] Pin packaged agent/runtime to the same release as the shell

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | electron-updater replaces the UI while `~/.hermes` is still a live git clone — new UI / old Python (or the reverse), the same skew About used to show. |
| **Scope** | `packaged-snapshot.ts`, extraResources `agent-snapshot.tar.gz`, `resolveHermesBackend` stamp mismatch |
| **Fix** | Ship agent snapshot from the app. Extract when install stamp changes. Keep `~/.hermes` for user data, venv, dotenv. No `.git` in the snapshot. |
| **Verify** | `cd apps/desktop && npx vitest run electron/packaged-snapshot.test.ts scripts/pack-agent-snapshot.test.mjs electron/bootstrap-runner.test.ts` |
| **Notes** | Closed 2026-09-14 with CI/CD Phase C. In-app update still needs a Mac+Windows smoke after the first signed pack. |

### [ ] Clone-shipped TUI + web dashboard still say “Hermes” in many user-facing strings

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Fresh installs get Nia SOUL/persona from backend, but TUI and web UI still show Hermes in setup, updates, channels, achievements, wake-word help, etc. — inconsistent product identity. |
| **Scope** | `ui-tui/src/**`, `web/src/**` (exclude `**/*.test.*`, `**/__tests__/**` where identifiers are intentional). Partial Nia work already landed: `ui-tui/src/components/branding.tsx`, `ui-tui/src/theme.ts`, `web/index.html`, `web/src/i18n/en.ts` (commit `e23f5d5c05`). |
| **Fix** | Scoped rebrand pass: user-visible copy → Nia / OkVevo; keep internal API names (`HermesSkin`, `X-Hermes-Session-Token`, `updateHermes` **keys** in i18n types) only where they are protocol/SDK identifiers — rename display strings, not wire format, unless a deliberate API change is approved. |
| **Verify** | `rg 'Hermes' ui-tui/src web/src --glob '*.{tsx,ts,html}' --glob '!**/*.test.*' --glob '!**/__tests__/**'` — triage every match; user-facing hits should → 0 or be explicitly documented exceptions. |
| **Notes** | Known examples (non-exhaustive): `ui-tui/src/content/setup.ts` (“Hermes needs a model provider”), `useMainApp.ts` fallback `'Hermes'`, wake-word help (“Hey Hermes”), `web/src/i18n/en.ts` `updateHermes` / “Hermes Achievements”, `ChannelsPage.tsx` `bot_name: "Hermes Agent"`, all non-English `web/src/i18n/*.ts` `brand: "Hermes Agent"`. Not blocking SOUL.md / bootstrap URL fix. |

### [ ] Windows Taskbar screenshot of rounded Nia icon

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | macOS Dock can look rounded while Windows Taskbar still shows a square ICO (Windows does not mask). Testers on Windows see a different brand mark than Mac. |
| **Scope** | `apps/desktop/assets/icon.ico`, `apps/bootstrap-installer/src-tauri/icons/icon.ico` (alpha already baked 2026-09-01; proof is a screenshot, not the pack) |
| **Fix** | Install the built Windows app; capture the Taskbar with Nia next to neighboring icons so rounding is visible. Keep this item open until that shot exists. |
| **Verify** | Taskbar screenshot shows transparent corners vs square neighbors; ICO is not a full-bleed opaque square. |
| **Notes** | Deferred 2026-09-01 from Nia UI polish: this environment is macOS only. Mac Dock shot can be taken here. Do not close `app-icon` / ship as done on Dock-only evidence. |

### [x] Desktop/Electron shell rebrand not yet committed

| Field | Value |
|-------|-------|
| **Gate** | Required before live (for DMG/desktop ship) |
| **Risk if skipped** | Shipped desktop app shows Hermes icons, window title, shortcuts, onboarding copy — contradicts Nia identity in clone-shipped backend. |
| **Scope** | ~50 unstaged files under `apps/desktop/**`, `apps/bootstrap-installer/**` (icons, `brand-mark.tsx`, i18n, `product.ts`, etc.). Local-only as of 2026-08-31; not on `okvevo/main`. |
| **Fix** | Review unstaged desktop work, complete rebrand, commit as dedicated desktop identity pass. Include `install.ps1` shortcut names (`Hermes.lnk` → `Nia.lnk`) if desktop product name is Nia. |
| **Verify** | Build DMG/installer; spot-check window title, icon, onboarding, uninstall strings. `rg -i 'hermes' apps/desktop/src --glob '!**/*.test.*'` — user-facing hits triaged. |
| **Notes** | **Closed 2026-10-22** on `feat/okvevo-upstream-reset` commit 3 (`282f8da75c2`): productName OkVevo, appId `com.okvevo.app`, About attribution, Bots default "OkVevo agent". Honest Hermes strings in hidden/internal chrome are allowed. |

### [ ] OkVevo desktop sign-in verified on Mac and Windows

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Sign-in round trip (browser → `hermes://auth-callback` → main exchange) can work on one OS and fail on the other: Mac `open-url` vs Windows second-instance / cold-start argv. Testers cannot sign in. |
| **Scope** | `apps/desktop/electron/main.ts` (`handleDeepLink` auth-callback intercept), `okvevo-auth*.ts`, OkVevo-Web `/login` + `/api/auth/desktop/*` |
| **Fix** | Karan runs Sign in on both machines against the deployed portal (or `OKVEVO_WEB_ORIGIN`). Confirm titlebar + Settings → Billing show signed-in, `userData/okvevo-auth.json` exists, `~/.hermes/okvevo-firebase-id-token` is 0600. Replay of the same code fails. `hermes://mcp/install` still works. |
| **Verify** | Manual on Mac + Windows before any tester build. Unit tests: `okvevo-auth.test.ts`, `okvevo-auth-flow.test.ts`; web: `npx tsx src/lib/auth/desktop-redirect.selfcheck.ts`. |
| **Notes** | Deferred 2026-09-04 with Phase 2 implementation. This environment is macOS; Windows is Karan’s other machine. |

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
| **Gate** | Required before live |
| **Risk if skipped** | Debit uses only `prompt_tokens` + `completion_tokens`. OpenRouter bills extra for `prompt_tokens_details.cached_tokens` / `cache_write_tokens` and `completion_tokens_details.reasoning_tokens` on some models — OkVevo would undercharge (or eat the margin) on those SKUs. |
| **Scope** | `OkVevo-Web/src/lib/gateway/pricing.ts`, `OkVevo-Web/src/lib/gateway/sse.ts`; catalog of models actually offered to subscribers |
| **Fix** | Before go-live, list which offered models charge cache-write / cache-read / reasoning separately. Fold those unit prices into the debit calc **or** drop those models from the catalog until the calc includes them. |
| **Verify** | For each offered model: a request that triggers cache and/or reasoning produces a debit ≥ OpenRouter’s billed USD × `MARGIN`. Models not in that set are not selectable for gateway traffic. |
| **Notes** | Logged 2026-09-05 with Phase 3. Phase 3 meters prompt+completion only. **Do not build this pass.** |

### [x] CI must inject OKVEVO_WEB_ORIGIN before the first signed release

| Field | Value |
|-------|-------|
| **Gate** | Required before live (hard dependency of the first signed pack) |
| **Risk if skipped** | After origin fail-closed (no hardcoded `www.okvevo.com`), a Dock/Start-Menu packaged build has no shell env. Sign In, Upgrade, and the LLM gateway show a missing-config error instead of opening the portal. Testers and customers cannot sign in. |
| **Scope** | `.github/workflows/desktop-pack.yml`, `apps/desktop/scripts/write-okvevo-pack-env.mjs`, `electron/okvevo-env.ts`, [ENVIRONMENT.md](ENVIRONMENT.md) |
| **Fix** | CI writes `okvevo-pack-env.json` from `STAGING_*` / `PROD_*` repository secrets. Electron applies it after dotenv. Missing secret fails the job. Do **not** hardcode `www.okvevo.com`. |
| **Verify** | `cd apps/desktop && npx vitest run scripts/write-okvevo-pack-env.test.mjs electron/okvevo-env.test.ts`. `rg 'www.okvevo.com' apps/desktop/electron/okvevo-auth.ts agent/okvevo_gateway.py` → 0. |
| **Notes** | Closed 2026-09-14 with CI/CD Phase B. First signed pack still needs the secrets present (hard gate above). **2026-09-18: fill-unset was wrong** — leftover `~/.hermes/.env` (wrong / whitespace origin) could hide pack-env; testers were told to edit home `.env` and that misdiagnosed the leftover local `release/` binary. Non-empty pack keys now overwrite; empty pack values still skip. Python restores spawn-injected `OKVEVO_WEB_ORIGIN` after dotenv `override=True`. |

### [x] Razorpay two-bucket SoT (allocation + topUp) + webhook/cron writers

| Field | Value |
|-------|-------|
| **Gate** | Required before live (portal billing SoT) |
| **Risk if skipped** | Portal shows wrong remaining; renewals don't refresh allocation; yearly users stall between annual invoices; cancelled/halted users keep spending. |
| **Scope** | `OkVevo-Web`: `types/credits.ts`, `config/razorpay.ts`, `lib/billing/allocation.ts`, `lib/gateway/reserve.ts`+`debit.ts`, `api/razorpay/webhook`, `api/cron/allocation-refresh`, `firestore.rules`, Pricing + `/billing`, desktop billing listener |
| **Fix** | Two buckets on `users/{uid}`: `allocationBalance` (SET on activated + charged-if-due + daily cron) and `topUpBalance` (ADD on Payment Link `payment.captured`). FIFO debit. `invoice.paid` grants nothing. Cancel/paused/halted set `planStatus`. Spend requires `planStatus == 'active'`. |
| **Verify** | `npx tsx src/types/credits.selfcheck.ts` + `npx tsx src/lib/gateway/reserve.selfcheck.ts`. Test-key E2E: monthly charged refresh, yearly daily cron, FIFO, live % Mac+Windows. |
| **Notes** | Replaces the old “webhook seeds subscription.credits not creditBalance” row. Implemented 2026-09-11. |

### [x] Wire Cloud Scheduler → `/api/cron/allocation-refresh`

| Field | Value |
|-------|-------|
| **Gate** | Required before live (yearly allocation) |
| **Risk if skipped** | Yearly subscribers never get monthly allocation refreshes between annual invoices. |
| **Scope** | Firebase project hosting App Hosting; Cloud Scheduler job; `CRON_SECRET` in App Hosting env |
| **Fix** | Daily ~00:10 UTC HTTPS POST to `/api/cron/allocation-refresh` with `Authorization: Bearer CRON_SECRET`. Deploy composite index `planStatus + nextAllocationDate`. |
| **Verify** | Manual POST with secret refreshes a due yearly test user; without secret → 401. |
| **Notes** | Closed 2026-09-11 as `nia-allocation-refresh`; renamed 2026-11-16 to `okvevo-allocation-refresh` (same `10 0 * * *` Etc/UTC). Secrets in SM; Scheduler force-run → HTTP 200. See `.cursor/plans/ops_billing_rollout_875b8a3c.plan.md`. |

### [ ] Razorpay Dashboard: subscribe `subscription.updated`

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Immediate upgrades never ADD the credit delta or rewrite plan meta on `users/{uid}`. Cycle-end downgrades still grant via `subscription.charged` for that invoice, but cron/UI keep the old `creditsIncluded` until this event is enabled. |
| **Scope** | Razorpay Dashboard → Developers → Webhooks (Test Mode now; Live before go-live) |
| **Fix** | Add `subscription.updated` to the existing OkVevo webhook URL’s event list. Code already handles it in `OkVevo-Web/src/app/api/razorpay/webhook/route.ts`. |
| **Verify** | Starter→Pro in test mode: Cloud Logging shows `Razorpay webhook: subscription.updated`; user `creditsIncluded` becomes 60000; `allocationBalance` rose by 40000; `currentPeriodEnd` unchanged. |
| **Notes** | Logged 2026-09-12 with Billing v2 Phase 2. Dashboard click is Karan-only. |

### [ ] Live-mode dual-currency Razorpay plans (6 USD + 6 INR)

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Test plan IDs are what checkout uses today. Live Indian cards/UPI cannot pay USD subscriptions; live INR plans do not exist until Dashboard cutover. |
| **Scope** | Razorpay Dashboard (Live) + `OkVevo-Web/apphosting.yaml` / `.env` `RAZORPAY_*_PLAN_ID` and `RAZORPAY_INR_*` |
| **Fix** | Activate International Payments, enable UPI Autopay, create 6 live INR + 6 live USD plans matching the Phase 3 price book, swap env IDs, rotate live webhook secret. Do not auto-FX-convert — paste Karan’s live IDs. |
| **Verify** | `npx tsx src/config/razorpay.selfcheck.ts`. Live (or live-mode) INR domestic subscription card + USD international subscription card both activate; `users/{uid}.currency` is `INR` or `USD`; `lookupPlanById` covers all 12 live IDs. |
| **Notes** | Logged 2026-09-12 with Billing v2 Phase 3 (test IDs shipped). |

### [ ] INR Payment Links for Add Credits

| Field | Value |
|-------|-------|
| **Gate** | Required before live (India) |
| **Risk if skipped** | Indian cards that can pay INR subscriptions still cannot pay USD top-up Payment Links. |
| **Scope** | `OkVevo-Web/src/app/api/razorpay/create-payment-link/route.ts` |
| **Fix** | Same currency lock as subscriptions: INR links in paise, USD links in cents, keyed off `users/{uid}.currency`. |
| **Verify** | INR subscriber Add Credits opens an INR Payment Link; USD subscriber stays USD. No tax line. |
| **Notes** | Logged 2026-09-12 with Phase 3. Out of scope for the subscription price book; still required before India go-live. |

### [ ] Wire Cloud Scheduler → `/api/cron/fx-drift`

| Field | Value |
|-------|-------|
| **Gate** | Required before live (INR price-book review) |
| **Risk if skipped** | Live USD/INR can drift >7% off the ₹95–100 book with no alert; INR display prices stay stale until someone notices. Job never auto-changes Razorpay plans. |
| **Scope** | Cloud Scheduler `nia-fx-drift`; `OkVevo-Web/src/app/api/cron/fx-drift/route.ts`; `CRON_SECRET` |
| **Fix** | Weekly Monday 09:00 UTC HTTPS POST to `/api/cron/fx-drift` with `Authorization: Bearer CRON_SECRET`. Script: `OkVevo-Web/scripts/ops-billing-finish.sh` (fx-drift block). Optional `OPS_ALERT_WEBHOOK_URL` for Slack/email. |
| **Verify** | `gcloud scheduler jobs describe nia-fx-drift --project=okvevo-testing --location=us-central1` → ENABLED, schedule `0 9 * * 1`. Manual POST with secret → 200 and `opsAlerts/fxDrift` written; without secret → 401. `npx tsx src/lib/billing/fxDrift.selfcheck.ts`. |
| **Notes** | Logged 2026-09-12 with Billing v2 Phase 6. Phase 3 shipped the route; this row is the Scheduler wire. Agent could not `gcloud` describe (reauth needed). |

### [x] Billing summary returns stale `razorpaySubscriptionId` after leave-super-org-then-rebuy

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | After an org leaves a super-org and buys a fresh starter subscription on its own wallet, `GET` billing summary (`getBillingSummary`) can keep pointing at a stale `razorpaySubscriptionId` instead of the new one. Any downstream code that keys off that id (cancel, invoices, webhook reconciliation) could act on the wrong Razorpay subscription for a real org. |
| **Scope** | `OkVevo-Web/e2e/billing-timeline-l2/billing-timeline.spec.ts` (`2b-a` test, `buyAndActivate` + `getBillingSummary` flow); backend billing-summary read path + whatever writes `razorpaySubscriptionId` on buy/leave (super-org accept/leave + subscription-create routes under `OkVevo-Web/src/app/api/`). |
| **Fix** | On `leaveOrRemoveParent`, clear `razorpaySubscriptionId` and `cancelAtPeriodEnd` on the child wallet so the next `subscription.activated` is not rejected as stale by `shouldApplySubscriptionEvent`. |
| **Verify** | `cd OkVevo-Web && npm run test:billing-l2 -- -g "2b-a"` (staging `STAGING_BASE_URL` + `L2_ADMIN_EMAIL`/`L2_ADMIN_PASSWORD` env) passes; `afterBuy.razorpaySubscriptionId` equals the id just returned by `buyAndActivate`. |
| **Notes** | Discovered 2026-11-21 on staging (PR #53, run `44950950477`) once the test's own Playwright per-test timeout (240000ms) was raised to 600000ms — the test previously never ran long enough to reach this assertion. Closed 2026-11-22: [OkVevo-Web #54](https://github.com/Jaikarans2003/OkVevo-Web/pull/54); staging deploy run [45008628935](https://github.com/Jaikarans2003/OkVevo-Web/actions/runs/45008628935) — Billing timeline Layer 2 success. |

### [ ] Test-mode billing v2 E2E (INR/USD cards, upgrade, downgrade, cancel)

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Dual-currency checkout, prorated upgrade delta, cycle-end downgrade, or cancel-at-period-end can be wrong in Razorpay test mode even when unit selfchecks pass. |
| **Scope** | Razorpay Test Mode + hosted `/pricing` + `/billing` + desktop Settings → Billing. Cards (subscription test cards only): INR domestic `4718 6091 0820 4366`; USD international `5104 0155 5555 5558`. |
| **Fix** | Karan runs the checklist below on **test keys**. Do not use non-subscription test cards. Dashboard must already include `subscription.updated` (row above). |
| **Verify** | 1) Logged-out `/` and `/pricing`: geo or manual INR/USD switch shows the matching price book **before** checkout; **no GST/tax line**. 2) INR Starter via domestic card → `users/{uid}.currency=INR`, Plan remaining 100%, `creditsIncluded=20000`. 3) USD Starter via international card (separate test uid) → `currency=USD`. 4) Card Starter→Pro: Razorpay charges the prorated difference **now**, billing date unchanged, `creditsIncluded=60000`, allocation **ADD floor(delta × remaining/period)** (half-cycle → +20,000, not full 40,000). Plan remaining = leftover / `allocationGrantedTotal` (half-used Starter then **UPI** Pro → 70k/80k = **87.5%**, not 50% and not 100%; card half-cycle +20k tank → **not** 87.5%). Two-decimal floor, never round up. 5) Pro→Starter downgrade: **no charge now**, `hasScheduledChanges` banner, next `subscription.charged` grants 20000. 6) Cancel: “Cancellation scheduled” banner; spend still works until `currentPeriodEnd`; after `subscription.cancelled`, gateway 402 / `planStatus=cancelled`. 7) Both surfaces: % bars (not raw balances) move after a real debit; label and bar width share the same two-decimal value. Code: `npx tsx src/types/credits.selfcheck.ts`; `npx tsx src/lib/billing/phase6.verify.selfcheck.ts` (OkVevo-Web); `npx tsx src/lib/billing/userSoT.selfcheck.ts`; desktop `npx tsx src/lib/okvevo-billing-listener.selfcheck.ts`. |
| **Notes** | Logged 2026-09-12 with Billing v2 Phase 6. Agent cannot complete 3DS/Razorpay Checkout. Live-mode cutover is the dual-currency plans row, not this one. |

### [ ] Desktop Settings → Billing visual check on Mac and Windows

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Public billing can still show Hermes dashes / dollar usage on one OS, or wrap the plan-card actions so Change Plan / Cancel Plan / Add Credits are unreachable at the locked 110% zoom. |
| **Scope** | `apps/desktop/src/app/settings/billing/index.tsx`, `apps/desktop/src/lib/okvevo-billing-listener.ts` |
| **Fix** | Karan opens Settings → Billing on both machines (public pack). Signed-out: OkVevo sign-in only, no Nous “Connect” card, no Balance/Auto-refill dashes. Signed-in: Current Plan + Plan remaining / Additional remaining % bars (no raw balances; leftover / this-cycle grants, two-decimal floor), portal buttons open `/billing/change-plan`, `/billing/cancel`, `/billing`. Internal pack may still show Hermes chrome below. |
| **Verify** | Manual Mac + Windows. Unit: `cd apps/desktop && npx vitest run src/app/settings/billing/index.test.tsx src/lib/okvevo-billing-listener.test.ts`; `npx tsx src/lib/okvevo-billing-listener.selfcheck.ts`. |
| **Notes** | Logged 2026-09-12 with Billing v2 Phase 5. This environment is macOS; Windows is Karan’s other machine. |

### [ ] Change Plan disclaimer (web + desktop)

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Card vs UPI upgrade pricing is easy to miss: card users expect a prorated difference; UPI users are charged the full new plan and keep leftover credits until the next billing date. |
| **Scope** | `OkVevo-Web/src/components/billing/ChangePlanModal.tsx`, `OkVevo-Web/src/app/billing/[[...slug]]/page.tsx`, `okvevo-app-local-machine/apps/desktop/src/app/settings/billing/` |
| **Fix** | Add the dual-method disclaimer on Change Plan (web + desktop): “Card upgrades are charged a prorated difference immediately. UPI upgrades charge the full new plan price, and your existing credits remain usable until your next billing date.” |
| **Verify** | Both surfaces show the sentence before confirm. Short UPI-only line already shipped with the 100% bar / UPI stack pass. |
| **Notes** | Logged 2026-09-12 with Billing 100 UPI credits. Not implemented in that pass. |

### [ ] Legal → Subscription & Billing: card proration vs UPI stack

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Legal copy still describes a single upgrade path; UPI full-price stack + leftover-until-renewal SET is the live behavior. |
| **Scope** | `OkVevo-Web/src/app/legal/page.tsx` (`subscription-billing`) |
| **Fix** | Document card proration vs UPI stack / full price / leftover until the new subscription’s first renewal SET. |
| **Verify** | `/legal` Subscription & Billing section names both methods. |
| **Notes** | Logged 2026-09-12 with Billing 100 UPI credits. Not implemented in that pass. |

### [ ] Skills Hub iframe still Hermes-branded

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | New Bot / Edit Profile / Sessions Capabilities embed `hermes-agent.nousresearch.com` — users see Hermes Agent chrome inside Nia. |
| **Scope** | `apps/desktop/src/app/skills/embedded-hub-picker.tsx`, `apps/desktop/src/plugins/hermes-bots/skills-hub.tsx` |
| **Fix** | OkVevo/Nia-hosted hub (or hide the iframe) in the same pass as Capabilities below. Keep `{type:'hermes-skill-pick'}` wire. |
| **Verify** | Capabilities hub does not show “Hermes Agent” / “HERMES AGENT”. |
| **Notes** | Deferred 2026-09-13 from Nia Bots Part A. Karan confirmed. |

### [ ] Audit bundled `skills/**/SKILL.md` for Hermes vocabulary

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Bundled skills that teach `hermes` CLI, `.env`, `config.yaml`, or OpenRouter still land in the model context via `skill_view`. L1–L4 guardrails are a backstop; regex denylists are not the control. |
| **Scope** | `skills/**/SKILL.md` (bundled library synced into `~/.hermes/skills`) |
| **Fix** | Rewrite user-facing skill copy to Nia product language; keep internal identifiers only where a skill must name a real on-disk path for the tool layer. Do not treat `agent/brand_scrub.py` / `sanitizeUserFacingBrand` as sufficient. |
| **Verify** | `rg -n -i 'hermes profile|openrouter|~/.hermes|config\\.yaml|auth\\.json' skills --glob '**/SKILL.md'` — triage every hit; none should instruct the model to edit internals or name vendors to the user. |
| **Notes** | Logged 2026-09-14 with nia-public-guard (OWASP LLM02). That plugin is gone; only `.env` / `auth.json` / token files stay blocked (`agent/file_safety.py` + `plugins/okvevo/secrets_guard.py`). This audit still removes the teaching source in skill copy. |

### [x] Drama portal adapter sends Fal-invalid bodies (G3 job 1 failed)

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Every drama image, video and music job fails at Fal after the user confirms; nothing is generated (holds release, so nobody is charged). |
| **Scope** | `skills/creative/short-drama-produce/scripts/provider_adapters.py` (`explicit_portal_args`, `portal_request_body`), `okvevo/fal-schemas/`, `tests/skills/test_drama_fal_contract.py`; OkVevo-Web `src/lib/fal/falSchema.ts`, `handleQueue.ts`, `idempotency.ts` `SUBMIT_KEYS`, `cron/fal-drift`. |
| **Fix** | Bodies are built from the pinned Fal OpenAPI input schema per endpoint: `prompt` always; gpt-image-2 `image_size` `{width, height}`; h3-max `resolution` upper-case + `prompt_expansion_mode` (schema default `balanced`); music only `prompt`/`lyrics`/`duration`; seedance string `duration`; wan `audio`; speech `voice_setting.voice_id`. Portal validates the final body before any hold (400 + field errors). fal-drift diffs pinned vs live schemas (required/enum change = HIGH). |
| **Verify** | `pytest tests/skills/test_drama_fal_contract.py`; OkVevo-Web `npx tsx src/lib/fal/falSchema.selfcheck.ts`. Live: G3 re-run from job 1 on okvevo-testing. |
| **Notes** | Found 2026-10-12 in the G3 smoke (hold `f74c40e3-dcba-40e9-b7b9-db172fa3d556`, Fal `01a130d6-808e-77a3-aaea-40209422d785`): Fal accepted, then failed; ledger released, 0 credits, no billing-events charge. Fixture tests passed because they never compared the body with Fal's schema. Speech also sent a top-level `voice_id` that Fal ignores (default voice used). Closed 2026-10-12, PR: [OkVevo-Nia #52](https://github.com/Jaikarans2003/OkVevo-Nia/pull/52) + [OkVevo-Web #11](https://github.com/Jaikarans2003/OkVevo-Web/pull/11). |

### [x] Drama target file type the endpoint cannot return (G3 job 3 billed, then failed)

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | A music cue planned as `.mp3` (allowed by `production_tool.py`) is generated and charged, then the download fails the media check: user pays, gets no file. Same for speech `.wav`, gpt-image-2 `.gif`, video `.mov`. |
| **Scope** | `skills/creative/short-drama-produce/scripts/provider_adapters.py` (`_output_suffixes`, `portal_request_body`); `tests/skills/test_drama_fal_contract.py`. |
| **Fix** | `portal_request_body` (quote and run) refuses a target suffix the endpoint cannot return before any portal request: `unsupported_output_format`, message names the allowed types. music-3 `.wav`, speech `.mp3`, gpt-image-2 png/jpg/jpeg/webp, video `.mp4`. |
| **Verify** | `pytest tests/skills/test_drama_fal_contract.py -k "job3 or unsupported"` (fails on the old adapter). Live: G3 job 3 re-run with a `.wav` target. |
| **Notes** | G3 2026-10-13 hold `b4f14121-a3a6-4af6-ab9a-a7ef767a7752`, Fal `01a1344e-504c-7891-8636-4e41de81bd84`: Fal billed $0.02 = 40 credits charged (consistent), file rejected (WAV bytes, `.mp3` target). The contract matrix itself used `m.mp3` for music. Closed 2026-10-13, PR: [OkVevo-Nia #53](https://github.com/Jaikarans2003/OkVevo-Nia/pull/53). |

### [x] Fal capture job never captured (wrong response key + skipped entrypoint)

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Settled Fal jobs keep the reserve estimate forever; no refund when Fal bills less. |
| **Scope** | OkVevo-Web `scripts/fal-capture-job.ts`, `src/lib/fal/capture.ts` (`billingEventsFrom`), `capture.selfcheck.ts`. |
| **Fix** | Read `billing_events` (Fal's documented key, not `items`/`data`); call `main()` unconditionally (the image runs `dist/capture.mjs`, so the argv-name guard skipped every run). |
| **Verify** | `npx tsx src/lib/fal/capture.selfcheck.ts`; Cloud Run execution logs `{"captured": n, …}`; G3 job 1 `captured: true`, `capturedFalUsd: 0.006`. |
| **Notes** | Found in G3 2026-10-12. okvevo-testing only (production has no capture job). Closed 2026-10-12, PR: [OkVevo-Web #12](https://github.com/Jaikarans2003/OkVevo-Web/pull/12) + [OkVevo-Web #13](https://github.com/Jaikarans2003/OkVevo-Web/pull/13); redeployed via `drama-infra.sh --project okvevo-testing --apply`. |


### [ ] Fal capture throughput + production capture job

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | The capture job makes one billing-events call per job and treats any non-200 (e.g. 429) as "pending" silently: on testing it cleared only 7–11 jobs per run (backlog 61 → 54 → 46 → 35 → 25 → 16). At real volume captures (refunds) fall behind without an alert. Production (`text2video-16cbf`) has no capture job or scheduler at all. |
| **Scope** | OkVevo-Web `scripts/fal-capture-job.ts`; `scripts/drama-infra.sh` (`CAPTURE_CRON`). |
| **Fix** | Batch up to N request ids per call (`request_id=a,b,c` is supported by the API); log + HIGH-alert on 429/5xx instead of counting pending; then deploy the capture job + scheduler on production via `drama-infra.sh` with Karan's yes. |
| **Verify** | Capture selfcheck with a batched response; one execution clears a 60-job backlog; prod `gcloud scheduler jobs list` shows `nia-fal-capture`. |
| **Notes** | Logged 2026-10-13 during G3. Deferred: throughput, not correctness; G3 jobs reconcile. |

---

### [ ] Fal vendor-down email alert to help@okvevo.com (testing + production)

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Fal locks the account (exhausted balance) and every image fails with "temporarily unavailable"; nobody at OkVevo is told. |
| **Scope** | Cloud Monitoring on `okvevo-testing` and `text2video-16cbf` (console only). Log line from `OkVevo-Web/src/lib/fal/handleQueue.ts` → `sendOpsAlert` (`condition` = `vendor_unavailable`, id = UTC hour). |
| **Fix** | Email channel `help@okvevo.com` (verified) + log alert `Fal vendor unavailable` on `jsonPayload.condition="vendor_unavailable"` AND `jsonPayload.opsAlert=true`, 1 h between notifications, on both projects. Click-by-click: `.cursor/plans/image_groups_pr_1.2_49adaf1c.plan.md` §1. |
| **Verify** | After Karan confirms the testing channel is verified, Cursor writes one `test alert, ignore` entry on `okvevo-testing` only; the email arrives at help@okvevo.com. |
| **Notes** | Logged 2026-10-30 (PR 1.2). Code ships in PR 1.2; console setup is Karan's. Do not write a test log on production. |

### [ ] GPT Image 2 from the desktop is refused: catalog id vs portal allowlist

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Asking for GPT Image 2 (or the agent switching `image_gen.model` to it) always fails with HTTP 400; the managed-settings guard now keeps Klein instead, but the model is unusable. |
| **Scope** | Desktop: upstream `tools/image_generation_catalog.py` row `fal-ai/gpt-image-2` (text endpoint = row id) used by `plugins/okvevo/media.py`. Portal: `OkVevo-Web/src/lib/fal/allowlist.ts` + `rateCard.ts` list only `openai/gpt-image-2` (+ `/edit`). |
| **Fix** | Pick one side: (a) portal also allowlists/prices `fal-ai/gpt-image-2` (only if Fal serves that path), or (b) `plugins/okvevo/media.py` submits `openai/gpt-image-2` for that row (OkVevo-owned, no upstream edit). Decide after one paid submit to each id on testing. |
| **Verify** | Testing portal: `fal-ai/gpt-image-2` image request returns an image URL from the desktop path (`.worktrees/live_images.py` style run). |
| **Notes** | Found 2026-10-30 live test after the Fal top-up: Klein OK (13 credits, image in 5.2 s); `fal-ai/gpt-image-2` quote + submit → 400 "Fal endpoint is not meterable on the OkVevo gateway"; `openai/gpt-image-2` quotes 106 credits. Same 400 as the 14:27 flyer. Deferred 2026-11-09: [OkVevo-Nia #71](https://github.com/Jaikarans2003/OkVevo-Nia/pull/71) is the fix; rebase it onto the Hermes v0.23.0 sync only after that sync is merged into `staging`. |

### [ ] Old sessions may reuse a stored system prompt with the old identity

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | After an in-place update, a session started on an older build may keep answering "I'm Nia, built by OkVevo" because its system prompt was stored in `~/.hermes/state.db` (`system_prompts`) before PR 1.4 changed the identity text. New sessions are fine. |
| **Scope** | `~/.hermes/state.db` `system_prompts` table and the upstream code that decides whether a resumed session reuses its stored prompt (`agent/system_prompt.py`, session store); fix would live in `plugins/okvevo/` or the desktop migration, not upstream |
| **Fix** | Before the first in-place update for real users: check whether a resumed session reuses its stored system prompt. If it does, decide between (a) invalidating stored prompts that contain the old identity text on upgrade, or (b) accepting it because old sessions are rare. Testers install fresh, so PR 1.4 does not migrate them. |
| **Verify** | On a build before PR 1.4, start a chat; update in place to the current build; reopen that chat and ask "Who are you?" and "Who made you?". Answer is "OkVevo agent … made by OkVevo". |
| **Notes** | Logged 2026-11-05 (PR 1.4). Seen on Karan's Mac: 3 of 5 stored prompts carried "You run on Nia, the OkVevo desktop agent (built by OkVevo)". SOUL.md file migration is a different store and is done. |

### [x] Unused brand locale files still say "Nia"; extend the Nia scan to `src/i18n/`

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | No user sees them today, but a later change that starts loading these files, or a new shipped catalog string, could put "Nia" back in the UI without failing CI. |
| **Scope** | Delete `brand/locales/*.overlay.json` and `brand/locales/desktop/{en,zh,zh-hant,ja,ar}.ts`; keep `brand/locales/desktop/okvevo-overrides.ts` (imported by `apps/desktop/src/i18n/catalog.ts`). Remove the matching rows in `docs/okvevo/FORK-INVENTORY.md`. `scripts/okvevo/check_branding.py` `source_files()` (currently skips `src/i18n/`). |
| **Fix** | PR 2: delete the unused files instead of rewriting them, drop their inventory rows, and make `check_branding.py` scan `apps/desktop/src/i18n/` for the `Nia` word too (allowlist only real slugs such as `okvevo-app-local-machine`). |
| **Verify** | `rg -l "brand/locales/" apps/desktop scripts` shows only `okvevo-overrides.ts` in use; `python3 scripts/okvevo/check_branding.py` passes with `src/i18n/` in the Nia scan; temporarily adding a `"Nia"` string to `src/i18n/en.ts` makes it fail. |
| **Notes** | Logged 2026-11-05 (PR 1.4). Verified then: only `okvevo-overrides.ts` is imported; pack copies icons from `brand/assets` only (`electron-builder.config.cjs`, `overlay-brand-assets.mjs`); shipped `src/i18n` catalogs contain no "Nia". Closed 2026-11-11 (feat/okvevo-polish-cleanup: deleted brand/locales overlays + desktop stubs; check_branding scans i18n for Nia). |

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
| **Gate** | Required before live |
| **Risk if skipped** | Since the Hermes v0.23.0 sync (Electron 44) the app does not launch on macOS 12 or older or on 32-bit Windows; users on those download, fail, and blame the product. |
| **Scope** | OkVevo-Web `/nia` download page (`src/app/nia/page.tsx`) |
| **Fix** | Next to the Mac / Windows buttons: "macOS 13 Ventura or later" and "Windows 10 or 11, 64-bit". |
| **Verify** | Open `/nia` on staging: both minimums show beside the matching button. |
| **Notes** | Logged 2026-11-09 with the v0.23.0 sync. Same minimums are in `docs/okvevo/TESTING.md`. Website not edited in the sync PR. |

### [x] PR 2: proper SemVer app version before the first client release

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | `apps/desktop/package.json` has said `0.0.0` since the upstream reset, so every staging build reads `0.0.N` and the first client release would ship a meaningless version in About, the installer name and the update feed. |
| **Scope** | `apps/desktop/package.json` `version` (OkVevo delta, PATCHES.md), `apps/desktop/scripts/ci-desktop-version.mjs`, `.github/workflows/okvevo-desktop-production.yml` (version from the `vX.Y.Z` tag), `docs/okvevo/TESTING.md` |
| **Fix** | PR 2: set `apps/desktop/package.json` `version` to a real SemVer, e.g. `0.1.0`, and cut the first client release as tag `v0.1.0`. Staging keeps run-number builds (`{major}.{minor}.{run_number}` → `0.1.N`, still above today's `0.0.N`, so tester feeds keep updating). Root `latest*.yml` still names the pre-rename Nia `0.18.5` (a different app id): confirm old Nia installs are not offered the OkVevo build, and that OkVevo's first production feed version only ever goes up. |
| **Verify** | `node -p "require('./apps/desktop/package.json').version"` prints `0.1.0`; the next Desktop staging pack's `okvevo/staging/latest-mac.yml` reads `0.1.<run>`; `node apps/desktop/scripts/ci-desktop-version.mjs --from-tag v0.1.0` prints `0.1.0`. |
| **Notes** | Logged 2026-11-10 after the v0.23.0 sync shipped staging `0.0.17`. Closed 2026-11-11 (feat/okvevo-polish-cleanup: apps/desktop/package.json version 0.1.0). |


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

### [ ] Drop Partner Center `--noCommit` after 2–3 good CI uploads

| Field | Value |
|-------|-------|
| **Gate** | Should fix — Store automation |
| **Risk if skipped** | Every Store drop stays a manual Partner Center commit. |
| **Scope** | `.github/workflows/okvevo-desktop-msix.yml` publish job |
| **Fix** | After 2–3 clean `--noCommit` uploads, drop the flag so CI can submit. |
| **Verify** | Partner Center shows the package in the expected state without a manual commit. |
| **Notes** | `HAS_STORE` job env skips publish when `MSSTORE_CLIENT_ID` is empty. |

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


### [ ] First OkVevo Publish: switch the website's production download buttons to `OkVevo-*`

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | `/nia` production buttons link root `Nia-mac-arm64.dmg` / `Nia-win-x64.exe`, which today serve the pre-rename Nia 0.18.5. Publish release writes root `OkVevo-mac-arm64.dmg` / `OkVevo-win-x64.exe`, so after the first OkVevo Publish the website would keep handing out the old Nia app. |
| **Scope** | OkVevo-Web `src/lib/nia-downloads.ts` (`NIA_MAC_ARTIFACT` / `NIA_WIN_ARTIFACT`) + `nia-downloads.selfcheck.ts`, OkVevo-Web `docs/CI-CD.md` |
| **Fix** | With PR 2's first client release: change the production names to `OkVevo-mac-arm64.dmg` / `OkVevo-win-x64.exe` and deploy OkVevo-Web right after Publish release succeeds (before that, those objects are 404). |
| **Verify** | `curl -sI https://releases.okvevo.com/OkVevo-mac-arm64.dmg` and `…/OkVevo-win-x64.exe` → 200 with the published version; `node --experimental-strip-types src/lib/nia-downloads.selfcheck.ts` (OkVevo-Web) passes with the new names; `/nia` on www links them. |
| **Notes** | Found 2026-11-10: root `Nia-*` = 200 (0.18.5, 2026-10-14), root `OkVevo-*` = 404. Staging buttons already use `okvevo/staging/OkVevo-*`. |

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
| **Notes** | Logged 2026-10-12 while fixing the Fal request contract. Not on the G3 drama path. |

### [x] Drama voice-clone TTS endpoint unmapped

| Field | Value |
|-------|-------|
| **Gate** | Should fix / Nice-to-have (blocks voice-clone only) |
| **Risk if skipped** | Cloned-voice speech jobs fail before hold. Preset `speech-02-hd` voices still work. |
| **Scope** | `provider_adapters.py` `prepare_speech`; portal `SINGULAR_MEDIA_KEYS`; rate card |
| **Fix** | Wired `fal-ai/minimax/voice-clone` (not chatterbox). Consent, ≥10s server-measured sample, clone-once per character, 7-day unused warn, first speech-02-hd marks permanent. |
| **Verify** | `pytest tests/skills/test_drama_portal_adapter.py` (voice clone + Hindi + restore/delete); `npx tsx src/lib/fal/voiceOwnership.selfcheck.ts`; `npx tsx src/lib/fal/rateCard.selfcheck.ts`; `npx tsx src/lib/fal/mediaInputs.selfcheck.ts`. |
| **Notes** | Closed 2026-10-10. Addendum 3. |



### [x] Connect GitHub repo to App Hosting backend `okvevo-web`

| Field | Value |
|-------|-------|
| **Gate** | Should fix before live (ops) — **superseded** |
| **Risk if skipped** | `okvevo-web` has no connected repository — `git push` to `OkVevo-Web` does not auto-roll. |
| **Scope** | Firebase Console → App Hosting → `okvevo-web` |
| **Fix** | Do **not** connect GitHub auto-rollout. OkVevo-Web `.github/workflows/deploy.yml` runs `firebase deploy --only apphosting,firestore:rules,firestore:indexes,storage` from Actions (Environments `staging` / `production`). |
| **Verify** | Workflow file exists; `node scripts/render-apphosting.selfcheck.mjs` (OkVevo-Web). |
| **Notes** | Closed 2026-09-14 as won't-do / replaced by Actions CLI deploy (CI/CD plan item 8). |

### [ ] Audit Tailwind rounded-* vs --radius-scalar 0.2

| Field | Value |
|-------|-------|
| **Gate** | Should fix before live |
| **Risk if skipped** | Semantic `rounded-sm`…`rounded-4xl` compute to 20% of Tailwind defaults (`rounded-3xl` = 6.4px, `rounded-2xl` = 4.8px at 16px root). Buttons, dialogs, cards, settings, attachments, and widget-shell look sharper than the class names imply; easy to miss until someone zooms a specific chrome piece. |
| **Scope** | `apps/desktop/src/**` usages of `rounded-sm`/`md`/`lg`/`xl`/`2xl`/`3xl`/`4xl` (not `rounded-full` stadiums that rely on clamping, not `--composer-corner-radius` from the 2026-09 composer/bubble pass). First hits: `widget-shell.ts`, `composer-dock.ts` `composerPanelCard`, `attachments.tsx`, dialogs, settings, shadcn `components/ui/*`. |
| **Fix** | Inventory intended vs computed px using packaged asar CSS + Chromium `getComputedStyle` (same method that proved `rounded-3xl` ≠ 24px). Then either (a) raise `--radius-scalar` so semantic utilities match design, or (b) keep the scalar and switch surfaces that need real 8–24px radii to unscaled tokens. Do not mix both without a written rule. |
| **Verify** | Packaged CSS: sample 5 high-traffic surfaces; report computed `border-radius`. A 200×200 `.rounded-3xl` probe must match the chosen policy (today **6.4px**). |
| **Notes** | Logged 2026-09-02 from bubble/composer/HUD polish. That pass uses `--composer-corner-radius: 1.5rem` (unscaled) for composer/bubbles/HUD only — do not expand it to widgets. |

### [ ] CLI update-check / release links still point at Nous

| Field | Value |
|-------|-------|
| **Gate** | Should fix before live |
| **Risk if skipped** | `hermes update` / banner version checks query Nous repo, not okvevo-app-local-machine. |
| **Scope** | `hermes_cli/banner.py` — `_UPSTREAM_REPO_URL` (L141) |
| **Fix** | `https://github.com/Jaikarans2003/okvevo-app-local-machine.git` |
| **Verify** | `rg 'NousResearch/hermes-agent' hermes_cli/banner.py` → 0 |

### [ ] Public docs still quote Hermes fallback identity

| Field | Value |
|-------|-------|
| **Gate** | Should fix before live (if website ships with product) |
| **Risk if skipped** | Documentation contradicts Nia persona. |
| **Scope** | `website/docs/**` |
| **Fix** | Replace Hermes/Nous fallback identity strings with Nia/OkVevo |
| **Verify** | `rg 'Hermes Agent|Nous Research' website/docs` — triage |

### [ ] Dev/tooling scripts still default to Nous upstream (non-bootstrap)

| Field | Value |
|-------|-------|
| **Gate** | Nice-to-have before live; required for contributors targeting OkVevo fork |
| **Risk if skipped** | Contributor/dev scripts clone or audit wrong repo; does not affect end-user first install. |
| **Scope** | `scripts/dev-sandbox.sh`, `scripts/contributor_audit.py`, `scripts/release.py`, `scripts/install.cmd` (comment), others — see grep below |
| **Fix** | Repoint defaults to okvevo-app-local-machine where appropriate; keep overrides env-driven |
| **Verify** | `rg 'NousResearch/hermes-agent' scripts/` — triage each hit (bootstrap paths already clean) |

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

### [ ] OkVevo gateway upload route for large Fal reference files (>20MB)

| Field | Value |
|-------|-------|
| **Gate** | Should fix before live |
| **Risk if skipped** | Local reference files are inlined as `data:` URLs (`tools/fal_common.fal_fetchable_source`) with a ~20MB raw ceiling (`_FAL_INLINE_DATA_URL_MAX_CHARS`, protects the Cloud Run ~32MB request limit). Larger refs are rejected with a clear "too large" error instead of working. Dashboard also shows inline base64 instead of real `v3.fal.media` URLs. |
| **Scope** | OkVevo-Web gateway (new authenticated upload route); `tools/fal_common.py` (`fal_fetchable_source`, ponytail comment) |
| **Fix** | Authenticated upload route on the OkVevo gateway that stores the file and returns a fetchable CDN URL; `fal_fetchable_source` calls it for local files over the inline ceiling instead of rejecting. |
| **Verify** | Attach a >20MB reference image → image edit + i2v complete; Fal dashboard request input is a `v3.fal.media` URL, not base64. |
| **Notes** | Logged 2026-09-09 with the local-file upload fix (data-URL inlining). Related: r2v multi-reference support for the FAL video plugin (`max_reference_images: 0` today) is tracked in the video-gen plan's out-of-scope list — don't duplicate it here. |

### [ ] Gateway reserved-job TTL sweeper

| Field | Value |
|-------|-------|
| **Gate** | Nice-to-have |
| **Risk if skipped** | A Fal job that never webhooks and is never polled leaves `estimatedCredits` deducted until a later status/cancel. Chat and Tavily settle in the same request, so they do not stick. |
| **Scope** | `OkVevo-Web/src/lib/gateway/debit.ts` (`reserveCredits` ponytail) |
| **Fix** | Cron/TTL sweeper that `releaseCredits` on `gatewayJobs` still `reserved` past a timeout. |
| **Verify** | Insert a reserved job older than the TTL, run the sweeper, `creditBalance` restored, job `released`, no debit row. |
| **Notes** | Logged 2026-09-07 with Phase 6 reserve-then-reconcile. Out of scope for 6a/6b. |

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
| **Notes** | Logged 2026-09-09 with the media catalog pass. Drift between the two catalog copies is fail-closed by design (gateway 400s, tool errors) — never silent unmetered spend. |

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
| **Notes** | Logged 2026-09-09. Plan's "Out of this pass" list is the source of truth for the full set. |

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

### [ ] Gateway survives app quit — ownership unclear (observed pid 10572)

| Field | Value |
|-------|-------|
| **Gate** | Should fix before live |
| **Risk if skipped** | Quit/reopen does not reset backend state: a stray gateway from a previous launch keeps running and gets adopted, so testers and users see stale sessions/credentials/cooldowns that "restart the app" should have cleared. |
| **Scope** | `apps/desktop/electron/main.ts` quit path (`backendShutdown` → `stopBackendChildImpl`, `reapInstallRootedStragglers`), backend adoption/ownership markers. |
| **Fix** | Investigate: (1) confirm the surviving gateway's parent/pgid and ownership marker (`ps -o pid,ppid,pgid,command -p <pid>`) — upstream intent is quit kills OWNED backends (group SIGTERM → SIGKILL, 7s budget); no keep-alive-for-messaging/cron path exists (`hermes serve` is the always-on route and is never desktop-owned). (2) If the stray is an adopted orphan, decide between "restart adopted backend on launch" vs a quit-time stray sweep. |
| **Verify** | Fresh launch → quit → `pgrep -f hermes.*gateway` (or the gateway process name) returns nothing; a deliberately orphaned gateway is either adopted-then-restarted or reaped on next quit. |
| **Notes** | Observed 2026-11-03 during PR 1.3 manual repro (Step 1): gateway pid 10572 kept running after quit. Reported to Karan as a side finding; not clearly upstream-intended. |

### [x] Staging updater 404 on `stable-mac.yml` (feed layout — PR 2 item 10)

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | The staging build's update check 404s on the wrong feed path, so in-app update silently never finds new builds; testers must be told to re-download by hand. |
| **Scope** | `apps/desktop/electron` updater channel/feed config; `apps/desktop/scripts/publish-release-feed.mjs`; R2 `okvevo/staging/` vs `okvevo/stable/` key layout. |
| **Fix** | PR 2 item 10 (feed layout): staging builds must read `latest*.yml` from the staging prefix (and must not probe `stable-mac.yml`); production keeps the stable layout. |
| **Verify** | On a packed staging build, the updater log shows a 200 on the staging `latest-mac.yml`; no `stable-mac.yml` request. |
| **Notes** | Logged 2026-11-03 from PR 1.3 side findings (Karan: "that's PR 2 item 10"). Related to the unsigned-update rows under Hard gates. Closed 2026-11-11 (feat/okvevo-polish-cleanup: publish dual-writes releases/darwin/stable/stable-mac.yml with absolute installer URLs; smoke GETs Hermes path). |

### [x] Staging upload publishes `latest*.yml` before the installers

| Field | Value |
|-------|-------|
| **Gate** | Should fix |
| **Risk if skipped** | One `aws s3 sync` uploads installers and `latest*.yml` together, so a mid-upload failure can leave the feed pointing at a missing file. Seen 2026-11-04, [run 41846180430](https://github.com/Jaikarans2003/OkVevo-Nia/actions/runs/41846180430) attempt 1: `AWS_ERROR_HTTP_RESPONSE_FIRST_BYTE_TIMEOUT` on the 1.5 GB DMG left `latest-mac.yml` at 0.0.14 with `OkVevo-0.0.14-mac-arm64.dmg` 404 and the stable DMG/EXE still on 0.0.13. Low impact that time (the Mac updater uses the `.zip`, which had uploaded); a re-run of the failed job healed it. |
| **Scope** | `apps/desktop/scripts/publish-release-feed.mjs` (`syncFeed`, `runAws`, `assertYmlArtifacts`), `apps/desktop/scripts/smoke-release-feed.mjs`, `.github/workflows/okvevo-desktop-pack.yml` "Upload signed feed", `.github/workflows/okvevo-desktop-publish.yml`. |
| **Fix** | `syncFeed` uploads `OkVevo-*` and the stable names first, GETs every installer the yml lists from `https://releases.okvevo.com/<prefix>/` (must be HTTP 200 with the yml's sha512 and size), and only then uploads `latest*.yml`. Every `aws` call retries up to 4 times with backoff (missing-object reads excepted); `AWS_RETRY_MODE=standard` / `AWS_MAX_ATTEMPTS=10` retry multipart parts. `assertYmlArtifacts` now checks size and that each file name carries the yml version. Publish release checks the archived installers over HTTPS before flipping, then smokes root and `okvevo/stable` with `--version`. `smoke-release-feed.mjs` was missing on `staging` (only its test survived the reset) and is restored. |
| **Verify** | `cd apps/desktop && npx vitest run --project electron scripts/publish-release-feed.test.mjs scripts/smoke-release-feed.test.mjs`; on a green staging run the `last-modified` of `okvevo/staging/latest-mac.yml` is after both installers. |
| **Notes** | Logged 2026-11-04 during the PR 1.3 staging publish. Closed 2026-11-08 by PR 1.5: [OkVevo-Nia #75](https://github.com/Jaikarans2003/OkVevo-Nia/pull/75). |

### [ ] Tag pack writes the live `okvevo/stable/latest*.yml` before Publish release

| Field | Value |
|-------|-------|
| **Gate** | Required before live |
| **Risk if skipped** | Production apps read `https://releases.okvevo.com/okvevo/stable`. `archiveFeed --prefix okvevo/stable` (run by each OS job on a `v*` tag) writes that live yml, so pushing a tag updates customers without the Publish release approval, and per platform (Mac can go live while the Windows job fails). |
| **Scope** | `apps/desktop/scripts/publish-release-feed.mjs` `archiveFeed` prefix block; `.github/workflows/okvevo-desktop-production.yml` `feed_prefix: okvevo/stable`. |
| **Fix** | Decide with Karan: drop the prefix live yml + stable-name writes from `archiveFeed` so only `publishPointers` (Publish release) writes `okvevo/stable/latest*.yml`, after an HTTPS check of the prefix installers. |
| **Verify** | After a tag pack, `curl -s https://releases.okvevo.com/okvevo/stable/latest-mac.yml` still shows the previous version until Publish release runs. |
| **Notes** | Found 2026-11-08 during PR 1.5. PR 1.5 only moved the prefix yml to be `archiveFeed`'s last write. Introduced in `464c6f8007` (2026-10-24). |

### [x] PR 2: `@okvevo` display alias for the default bot handle

| Field | Value |
|-------|-------|
| **Gate** | Should fix |
| **Risk if skipped** | The default bot's visible handle is `@hermes` — a user-facing Hermes string in group chats and @mentions. The @ mention menu also lists the default agent twice: "@hermes agent profile (primary)" and "@default" (seen 2026-11-09 on the v0.23.0 sync, PR #76). |
| **Scope** | Desktop renderer display layer (bot handle rendering, @-mention completions in `apps/desktop/src/plugins/hermes-bots/plugin.tsx`, `resolveRosterMentions` / `mentionNameForms` in `data.ts`); internal handle stays `@hermes` (protocol identifier, allowlisted). |
| **Fix** | Display-layer alias: render the internal `@hermes` handle as `@okvevo` (PR 1.3 plan line 71), including the mention menu row. Hide the duplicate `@default` row for the same agent in public builds (`isByokChromeVisible()` false); typing `@default` may still resolve. No wire/protocol rename. |
| **Verify** | Bots list, group chat and the @ mention menu show one `@okvevo` row for the default agent and no `@default` row on public; a test group chat @mention of `@okvevo` (and of a named bot) still routes to the right profile (`plugin.mentions` + `group-rounds` tests, packed group-chat E2E). |
| **Notes** | Logged 2026-11-03; scoped to PR 2 so PR 1.3 stays minimal. Closed 2026-11-11 (feat/okvevo-polish-cleanup: claim @default/@hermes/@nia twins; tests retargeted). **Honesty (Hotfix 2.2):** that close was unit-only — packed-chat/signin never opened the `@` listbox, so CI could stay green while staging still showed `@hermes`/`@default` when focused on default / cold roster. Real packed-menu gate is Hotfix 2.2 `packed-mention-menu.spec.ts` + always-emit claim in `okvevo-mention-alias.ts`. |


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

### [ ] Update-stop dialog links the Nous updating guide

| Field | Value |
|-------|-------|
| **Gate** | Should fix |
| **Risk if skipped** | If a refused downgrade is ever reported, the (now OkVevo-worded) dialog points users at `hermes-agent.nousresearch.com/docs/getting-started/updating`. |
| **Scope** | `apps/desktop/electron/update-stop-remedy.ts` (`STOP_EXPLANATIONS.downgrade_refused`, `UPDATES_GUIDE`) |
| **Fix** | Drop the guide URL from the detail, or point it at an OkVevo help page once one exists. |
| **Verify** | `cd apps/desktop && npx vitest run electron/update-handoff-report.test.ts` with a `downgrade_refused` receipt shows no Nous URL. |
| **Notes** | New in v0.23.0. Only the git-checkout `hermes update` path writes `downgrade_refused`; bundled customer packs update through electron-updater, so it is dormant today (`docs/okvevo/NOUS-TOUCHPOINTS.md`). |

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
