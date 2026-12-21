import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import {
  STORE_PRODUCTION_ONLY_MSG,
  STORE_PUBLISH_MAIN_MSG,
  assertReleaseVersionSync,
  assertStorePublishAllowed,
  assertStoreReadyAllowed,
  productionMsixUploadArtifactName,
  shouldUploadMsixupload,
  stagingMsixArtifactName,
  versionFromArtifactBasename
} from './store-production-only.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

test('store_ready allowed only on main or v* tags', () => {
  assert.equal(assertStoreReadyAllowed({ storeReady: false, ref: 'refs/heads/staging' }).ok, true)
  assert.equal(assertStoreReadyAllowed({ storeReady: true, ref: 'refs/heads/main' }).ok, true)
  assert.equal(assertStoreReadyAllowed({ storeReady: true, ref: 'refs/tags/v1.0.0', refType: 'tag' }).ok, true)
  const staging = assertStoreReadyAllowed({ storeReady: true, ref: 'refs/heads/staging', refName: 'staging' })
  assert.equal(staging.ok, false)
  assert.equal(staging.error, STORE_PRODUCTION_ONLY_MSG)
  const feat = assertStoreReadyAllowed({
    storeReady: true,
    ref: 'refs/heads/feat/win-signing',
    refName: 'feat/win-signing'
  })
  assert.equal(feat.ok, false)
  const pr = assertStoreReadyAllowed({ storeReady: true, ref: 'refs/pull/1/merge', refType: 'branch' })
  assert.equal(pr.ok, false)
})

test('msstore publish allowed only for v* tags on main', () => {
  assert.equal(assertStorePublishAllowed({ ref: 'refs/tags/v1.0.0', isAncestorOfMain: true }).ok, true)
  assert.equal(assertStorePublishAllowed({ ref: 'refs/heads/staging', isAncestorOfMain: true }).ok, false)
  assert.equal(assertStorePublishAllowed({ ref: 'refs/tags/v1.0.0', isAncestorOfMain: false }).ok, false)
  assert.equal(
    assertStorePublishAllowed({ ref: 'refs/tags/v1.0.0', isAncestorOfMain: false }).error,
    STORE_PUBLISH_MAIN_MSG
  )
})

test('staging never uploads .msixupload; production v* does', () => {
  assert.equal(stagingMsixArtifactName(), 'okvevo-msix-STAGING-TEST-NOT-FOR-STORE')
  assert.equal(productionMsixUploadArtifactName(), 'okvevo-msixupload')
  assert.equal(shouldUploadMsixupload({ packTarget: 'staging', ref: 'refs/heads/staging' }), false)
  assert.equal(shouldUploadMsixupload({ packTarget: 'production', ref: 'refs/heads/main' }), false)
  assert.equal(shouldUploadMsixupload({ packTarget: 'production', ref: 'refs/tags/v1.0.0' }), true)
})

test('one tag drives Mac/Windows/MSIX versions', () => {
  assert.equal(versionFromArtifactBasename('OkVevo-1.0.0-mac-arm64.dmg'), '1.0.0')
  assert.equal(versionFromArtifactBasename('OkVevo-1.0.0-win-x64.exe'), '1.0.0')
  assert.deepEqual(assertReleaseVersionSync({ expected: '1.0.0', macVersion: '1.0.0', winVersion: '1.0.0', msixVersion: '1.0.0.0' }), {
    ok: true,
    msixVersion: '1.0.0.0'
  })
  const bad = assertReleaseVersionSync({
    expected: '1.0.0',
    macVersion: '1.0.0',
    winVersion: '1.0.1',
    msixVersion: '1.0.67.0'
  })
  assert.equal(bad.ok, false)
  assert.match(bad.error, /Windows version/)
  assert.match(bad.error, /MSIX Version/)
})

test('workflows encode store production-only job conditions', () => {
  const staging = fs.readFileSync(path.join(root, '.github/workflows/okvevo-desktop-staging.yml'), 'utf8')
  const msix = fs.readFileSync(path.join(root, '.github/workflows/okvevo-desktop-msix.yml'), 'utf8')
  const production = fs.readFileSync(path.join(root, '.github/workflows/okvevo-desktop-production.yml'), 'utf8')
  const pack = fs.readFileSync(path.join(root, '.github/workflows/okvevo-desktop-pack.yml'), 'utf8')

  assert.match(staging, /Store packages are production-only/)
  assert.match(staging, /refuse-store-ready/)
  assert.match(staging, /!inputs\.store_ready/)
  assert.match(msix, /store-production-only\.mjs --assert-store-ready/)
  assert.doesNotMatch(msix, /msstore/)
  assert.doesNotMatch(staging, /msstore/)
  assert.match(production, /store-submit:\n(.*\n)*?\s+if: \$\{\{ startsWith\(github\.ref, 'refs\/tags\/v'\) \}\}/)
  assert.match(production, /store-production-only\.mjs --assert-publish-ref/)
  assert.match(production, /msstore publish .*--noCommit -rp\b/)
  assert.match(production, /TargetPublishMode = 'Immediate'/)
  assert.doesNotMatch(production, /needs: \[[^\]]*store-submit/)
  assert.doesNotMatch(production, /set -x/)
  assert.match(msix, /okvevo-msix-STAGING-TEST-NOT-FOR-STORE/)
  assert.match(msix, /inputs\.pack_target == 'production' && github\.ref_type == 'tag'/)
  assert.match(msix, /name: okvevo-msixupload/)
  assert.match(production, /store_ready:\s*true/)
  assert.match(production, /version-sync/)
  assert.match(production, /sign_mac:\s*true/)
  assert.match(pack, /Windows production build is UNSIGNED \(temporary exception\)/)
})