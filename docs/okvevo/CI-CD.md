# OkVevo desktop CI/CD (operators)

Canonical product flow (also in `.cursor/rules/okvevo-cicd.mdc`):

```
feature/fix branch
 → PR into staging (Desktop staging packs okvevo/staging/)
 → PR staging → main
 → annotated tag vX.Y.Z on okvevo/main tip
 → OkVevo desktop production (archives under okvevo/stable + versions/{ver}/)
 → Actions “Publish release” (customer pointers)
 → users
```

Never push directly to `staging` or `main`. Never push to Nous `origin`.

## Frozen identity

`appId com.okvevo.app, productName OkVevo and Apple Team ID Z6MM9GH677 never change after the first signed release. Never create a GitHub repo named OkVevo-Nia again (kills redirects).`

## Feeds

| Audience | Feed URL |
|----------|----------|
| Team / staging | `https://releases.okvevo.com/okvevo/staging` |
| Customers | `https://releases.okvevo.com/okvevo/stable` (app); Publish also writes root stable names + root `latest*.yml` |

## Production signing policy

| Surface | Production rule |
|---------|-----------------|
| **Mac** | Signing + notarization **required** (`sign_mac: true`). `PROD_ALLOW_UNSIGNED` does **not** relax Mac — gate fails closed without CSC / notary secrets. |
| **Windows NSIS** | Unsigned allowed while repository variable `PROD_ALLOW_UNSIGNED=1` (temporary until SSL.com cert; SP5 removes it). CI logs `::warning:: Windows production build is UNSIGNED (temporary exception)`. |
| **MSIX** | Never signed by us; Microsoft signs on Store ingestion. |

One `vX.Y.Z` tag drives Mac `x.y.z`, Windows `x.y.z`, and MSIX `x.y.z.0`. The production `version-sync` job fails the release if any artifact version differs from the tag.

Staging always allows unsigned Windows; Mac is signed on staging push / `sign_verify`. Remind testers: unsigned Mac in-app update will not complete; Windows may hit SmartScreen — re-download from `/okvevo-download`.

Unset `PROD_ALLOW_UNSIGNED` before the first **signed Windows** public launch.

## Windows Authenticode (GCP KMS + jsign)

Gate **ON** only when all exist: `vars.GCP_WIF_PROVIDER`, `vars.GCP_SIGNER_SA`, `vars.GCP_KMS_KEYRING`, `vars.WIN_PUBLISHER_NAME`, and committed `apps/desktop/build/codesign/okvevo-chain.pem`. Until then packs stay unsigned (dark).

WIF attribute-condition allows **`refs/heads/staging` and `refs/tags/v*` only**. `workflow_dispatch` presents the **caller ref**. After merge, Windows `sign_verify` must be:

```
gh workflow run okvevo-desktop-staging.yml --ref staging -f sign_verify=true
```

A feature-branch dispatch cannot mint a WIF token.

Token: `google-github-actions/auth@v3` with `create_credentials_file: false` immediately before electron-builder (pack steps are <40 min). If auth→installer-signed ≥40 min **or** `WIN_SIGN_ALL_PE=1`, switch to a credentials file + remint. Log `auth_started` / `installer_signed`. Independent Authenticode verify runs **before** any R2 upload.

`id-token: write` is on staging + production callers (and the reusable pack). PR pack never calls WIF.

## MSIX / Microsoft Store

**Store = production tags on main only.** Submit only the `.msixupload` from the production `v*` run. See `docs/okvevo/STORE-SUBMISSION.md`.

| Ref | Allowed |
|-----|---------|
| `staging` / feature / PR | May **build** an internal test `.msix` (`okvevo-msix-STAGING-TEST-NOT-FOR-STORE`). **Never** `.msixupload`, **never** Partner Center, **never** `store_ready=true` (CI fails with `Store packages are production-only`). |
| `main` + annotated `v*` tag whose commit is on `main` | Production pack builds Store identity MSIX + **`okvevo-msixupload`**. Job **`store-submit`** in `okvevo-desktop-production.yml` (only on that ref) uploads it with `msstore publish --noCommit`, sets `targetPublishMode` to `Immediate`, commits, then polls. It refuses when a submission is already in certification/publishing. Nothing needs it, so a Store failure never blocks Mac/NSIS/R2. |

Reusable `.github/workflows/okvevo-desktop-msix.yml` (`workflow_call` only). **Not** in the NSIS/Mac/R2 `needs` graph.

Staging internal test (no Store submit):

```
gh workflow run okvevo-desktop-staging.yml --ref staging -f msix_build=true
```

(`msix_build` forces artifacts-only, no R2. Do **not** pass `store_ready=true`.)

Production tag packs call MSIX when `vars.STORE_IDENTITY_NAME` is non-empty, with `store_ready: true`.

Unsigned `.msix` / `.msixupload` in CI (Microsoft signs on ingestion). Identity from `STORE_*` vars. Capabilities: `internetClient`, `microphone`, `webcam` (+ `runFullTrust`). After pack, CI extracts `AppxManifest.xml`, asserts Identity/caps/protocol, uploads **`msix-manifest`**. Version **major==0**: warn on staging sideload; fail on Store publish / `store_ready`. Publish job: `git fetch` main + `merge-base --is-ancestor $GITHUB_SHA origin/main` or fail; HAS_STORE skip; `--noCommit` until dropped after 2–3 good uploads.

SmartScreen warnings are expected for weeks on newly signed NSIS. Dual `hermes://` test: NSIS + Store sideload. Store private audience for first submission.

`WIN_SIGN_ALL_PE=1` (unsigned `.pyd`/`.dll`/`.node` via afterPack `@filelist`) stays off until SSL.com confirms signing limits in writing — required before wide public launch (SAC).

## FFmpeg Windows mirror

Cold Windows packs fetch the pinned LGPL zip from R2:

`https://releases.okvevo.com/deps/ffmpeg/ffmpeg-n8.1.3-16-ge0a878dd70-win64-lgpl-8.1.zip`

(+ `.sha256` sidecar). Override with `OKVEVO_FFMPEG_MIRROR` if needed. Do not rewrite the upstream `BTBN.url` pin in `fetch-ffmpeg.mjs`. Actions cache is speed only.

One-shot upload (uses repo `RELEASES_S3_*` secrets): workflow **Upload FFmpeg R2 mirror** (`okvevo-upload-ffmpeg-mirror.yml`).

## Publish hard-gate check

`okvevo-desktop-publish.yml` fails if any open `### [ ]` remains under `## Hard gates (block go-live)` in `PRE-LIVE-BACKLOG.md`.

## Fix-forward rollback (v0.1.0 → v0.1.1)

Same as `docs/okvevo/INSTALL-GUIDE.md`:

1. Branch → PR → `staging` → green Desktop staging + team smoke.
2. PR `staging` → `main` (yes required).
3. Tag `v0.1.1` on `okvevo/main` tip; push `okvevo` only (yes required).
4. Wait for production archive job.
5. Karan: Actions → **Publish release** → version `0.1.1`.
6. Smoke root + `okvevo/stable` `OkVevo-*` and `latest*.yml` over HTTPS.
7. Tell testers to re-download (unsigned) or update (once signed).

Do not rely on numeric downgrade via the updater.
