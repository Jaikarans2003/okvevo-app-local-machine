// The desktop product identity — THE single source for every name-shaped
// value a variant owns. HERMES_DESKTOP_VARIANT=light builds "Hermes
// Light", the remote-only client; everything else is full "Hermes".
//
// Consumed at build time by electron-builder.config.cjs (packaging
// identity). electron/product-identity.ts is the typed runtime accessor.
// @ts-check
/// <reference types="node" />
'use strict'

const variants = {
  '': { display: 'OkVevo', kebab: 'app', pascal: 'OkVevo' },
  light: {
    display: 'OkVevo Light',
    kebab: 'app-light',
    pascal: 'OkVevoLight'
  },
  bundled: {
    display: 'OkVevo',
    kebab: 'app',
    pascal: 'OkVevoBundled'
  }
}

const variant = process.env.HERMES_DESKTOP_VARIANT || ''
if (!['', 'light', 'bundled', 'store'].includes(variant)) {
  throw new Error(`Unknown HERMES_DESKTOP_VARIANT ${variant}. expected one of (empty), light, bundled, store`)
}

// 'store' is a Store-submission packaging identity layered on the bundled
// variant: same Electron app (displayName/appId/appNamePascal -> shared
// userData + single-instance lock with the out-of-store install), different
// MSIX package identity. The Store re-signs on submission.
const store = variant === 'store'
const light = variant === 'light'
const name = variants[store ? 'bundled' : (variant || '')]

// The electron-updater feed channel this build PUBLISHES to. A canary
// tag (vX.Y.Z+canary.YYYYMMDDTHHMMSSZ) writes canary.yml / light-canary.yml;
// stable tags write latest.yml / light.yml. Keyed on the payload tag so
// the one release workflow serves both channels — a canary build can
// never overwrite the stable feed file, and vice versa.
const canary = /\+canary\.20\d{6}T\d{6}Z$/.test(process.env.HERMES_PAYLOAD_TAG || '')

// OkVevo team builds: a separate install identity and release feed channel.
const internal = (process.env.OKVEVO_BUILD_CHANNEL || '') === 'internal'

// Nonstable installs own their package family and local desktop state. The
// seven-character commit suffix also names the CLI and fits MSIX's name cap.
const buildCommitEnv = process.env.HERMES_BUILD_COMMIT || ''
const buildCommit = /^[a-f0-9]{40}$/.test(buildCommitEnv) ? buildCommitEnv.slice(0, 7) : null
const displayName = buildCommit
  ? `${name.display} ${buildCommit}`
  : internal
    ? `${name.display} Internal`
    : canary
      ? `${name.display} Canary`
      : name.display

const kebabSuffix = buildCommit ? `-${buildCommit}` : internal ? '-internal' : canary ? '-canary' : ''
const pascalSuffix = buildCommit ? `Commit${buildCommit}` : internal ? 'Internal' : canary ? 'Canary' : ''
const cliName = `${light ? 'hermes-light' : 'hermes'}${kebabSuffix}`
if (store && (canary || buildCommit)) {
  throw new Error('Store packaging is only eligible for stable releases')
}

/** @typedef {import("./product-identity.d.cts")} ProductIdentity */

/** @type {ProductIdentity} */
const identity = {
  store,
  light,
  displayName,
  appId: `com.okvevo.${name.kebab}${kebabSuffix}`,
  // Store and commit builds do not publish a release feed.
  channel:
    store || buildCommit
      ? null
      : light
        ? (canary ? 'light-canary' : 'light')
        : internal
          ? 'internal'
          : canary
            ? 'canary'
            : 'latest',
  appNamePascal: `${name.pascal}${pascalSuffix}`,
  artifactNamePascal: name.pascal,
  windowsExecutableName: kebabSuffix ? cliName : displayName,
  cliName,
  msixAppIdWithOrg: `OkVevo.${name.pascal}${pascalSuffix}`,
  ...(store
    ? {
        storeMsix: {
          // Partner Center identity from STORE_* when set; else sideload test publisher.
          identityName: String(process.env.STORE_IDENTITY_NAME || '').trim() || 'AzonovaTest.OkVevo',
          publisher:
            String(process.env.STORE_PUBLISHER || '').trim() ||
            'CN=AzonovaTest, OID.2.25.311729368913984317654407730594956997722=1',
          publisherDisplayName:
            String(process.env.STORE_PUBLISHER_DISPLAY_NAME || '').trim() || 'Azonova Technologies Pvt Ltd'
        }
      }
    : {})
}

const { channelBuildRequest } = require('../../scripts/msix-shared.mjs')
const request = channelBuildRequest()

// A channel created with --branding stable copies stable's identity, so it IS
// the regular app. It must also run like one: a token would make the runtime
// pin a userData dir and single-instance lock that installed stable doesn't use.
// The updater reads the token from the stamped request, not from this export.
const officialChannel =
  request !== null &&
  ['appId', 'displayName', 'appNamePascal', 'artifactNamePascal', 'windowsExecutableName', 'cliName', 'msixAppIdWithOrg'].every(
    key => request.identity[key] === identity[key]
  )

module.exports = !request
  ? identity
  : Object.freeze(
      officialChannel
        ? { ...identity, channel: request.channel }
        : { ...request.identity, store: false, light: false, channel: request.channel }
    )
