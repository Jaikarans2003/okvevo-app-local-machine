# Microsoft Store — OkVevo submission (production only)

**Rule:** The Microsoft Store is **production-only**. Submit only the `.msixupload` from an **OkVevo desktop production** run on a `v*` tag whose commit is on `main`. Never use a staging MSIX / `store_ready` dispatch for Partner Center.

```
feature → staging → main → annotated tag vX.Y.Z on main tip
  → OkVevo desktop production (Mac + NSIS + MSIX)
  → store-submit job: msstore publish --noCommit → targetPublishMode=Immediate → commit → poll
  → Microsoft certifies, then publishes immediately (the tag push is the approval)
```

The `store-submit` job uses the `AZURE_AD_TENANT_ID`, `SELLER_ID`, `AZURE_AD_APPLICATION_CLIENT_ID` and `AZURE_AD_APPLICATION_SECRET` repository secrets. A new Store submission is a copy of the last published one, including a "Don't publish until I select Publish now" hold, so the job always sets `Immediate` before committing. If a submission is already in certification or waiting to publish, the job fails without touching it: publish or cancel it in Partner Center, then re-run the job. A Store failure does not affect the Mac / NSIS / R2 release.

## Signing policy (same tag = same version)

| Surface | Signing |
|---------|---------|
| **Mac** | Required in production (`sign_mac: true` + notarization). `PROD_ALLOW_UNSIGNED` does **not** relax Mac. |
| **Windows NSIS** | Unsigned allowed while `PROD_ALLOW_UNSIGNED=1` (temporary until SSL.com / SP5). CI logs `Windows production build is UNSIGNED (temporary exception)`. |
| **MSIX** | Never signed by us; Microsoft signs on Store ingestion. |

One `vX.Y.Z` tag drives **Mac x.y.z**, **Windows x.y.z**, and **MSIX x.y.z.0**. CI fails the release if any artifact version differs.

## What to download (after `v*` production is green)

| Artifact | What it is |
|----------|------------|
| `okvevo-msixupload` | Partner Center package (`.msixupload`) — **only this goes to the Store** |
| `msix-manifest` | Built `AppxManifest.xml` (identity assert) |
| `okvevo-msix-sideload` | Unsigned Store `.msix` (sideload often blocked for FullTrust) |

Staging may emit `okvevo-msix-STAGING-TEST-NOT-FOR-STORE` for internal testing — **never** upload that to Partner Center. Staging never produces `.msixupload`.

CLI (needs `gh auth`), replace `RUN_ID`:

```bash
gh run download RUN_ID -n okvevo-msixupload -D ./msixupload
gh run download RUN_ID -n msix-manifest -D ./msix-manifest
```

## Expected identity (STORE_* vars)

```
Name=AZONOVATECHNOLOGIESPVTLTD.OkVevo
Publisher=CN=7A754F40-D17F-4E4E-AC5C-2F0CDDCC5BC0
Version=<tag>.0   # e.g. v1.0.0 → 1.0.0.0
DisplayName=OkVevo
PublisherDisplayName=AZONOVA TECHNOLOGIES PVT LTD
capabilities=internetClient, microphone, runFullTrust, webcam
protocol=hermes
```

Store listing ID (Partner Center): `9NWNC7M8FKLB`.

## Partner Center steps (manual fallback when `store-submit` fails)

1. Partner Center → OkVevo app (`9NWNC7M8FKLB`) → **Packages**.
2. Upload the `.msixupload` from the **production** `okvevo-msixupload` artifact (not staging, not raw `.msix`).
3. Confirm Identity / Publisher / Version match the manifest.
4. Complete Store listing (screenshots, age rating, privacy URL, etc.).
5. Submit for certification. Package stays **unsigned in CI**; Microsoft signs on ingestion.
6. Prefer a **private / limited** audience for the first pass.

## Website / updater (same release)

- App updater: `https://releases.okvevo.com/okvevo/stable` (`latest-mac.yml` / `latest.yml`) — tag pack writes the prefix (see PRE-LIVE gap).
- okvevo.com Mac CTA: `https://releases.okvevo.com/OkVevo-mac-arm64.dmg` — updated by **Publish release** (root stable names).

## After “Store app live”

- Website NSIS Authenticode remains a separate track (SP4/SP5).

## Notes

- Do **not** expect local `Add-AppxPackage -AllowUnsigned` to work for this FullTrust package (`0x80073D2B`).
- Staging website EXE updates are separate from Store; Store handles Store-installed updates.
- CI refuses `store_ready=true` on staging with `Store packages are production-only`.
