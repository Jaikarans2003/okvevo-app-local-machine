import assert from 'node:assert/strict'
import { test } from 'vitest'

import { assertStoreAppxManifest, expectedFromEnv, stripAllowedHermes } from './assert-store-appx-manifest.mjs'

const base = `<?xml version="1.0"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
 xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
 xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities">
  <Identity Name="AZONOVATECHNOLOGIESPVTLTD.OkVevo" Publisher="CN=7A754F40-D17F-4E4E-AC5C-2F0CDDCC5BC0" Version="1.0.0.0" />
  <Properties>
    <DisplayName>OkVevo</DisplayName>
    <PublisherDisplayName>AZONOVA TECHNOLOGIES PVT LTD</PublisherDisplayName>
  </Properties>
  <Capabilities>
    <Capability Name="internetClient" />
    <DeviceCapability Name="microphone" />
    <DeviceCapability Name="webcam" />
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
  <Applications>
    <Application Id="OkVevo" Executable="OkVevo.exe" EntryPoint="Windows.FullTrustApplication">
      <Extensions>
        <uap:Extension Category="windows.protocol">
          <uap:Protocol Name="hermes" />
        </uap:Extension>
      </Extensions>
    </Application>
  </Applications>
</Package>`

const expected = {
  identityName: 'AZONOVATECHNOLOGIESPVTLTD.OkVevo',
  publisher: 'CN=7A754F40-D17F-4E4E-AC5C-2F0CDDCC5BC0',
  publisherDisplayName: 'AZONOVA TECHNOLOGIES PVT LTD',
  displayName: 'OkVevo',
  storeReady: true,
}

test('happy path store_ready', () => {
  const r = assertStoreAppxManifest(base, expected)
  assert.equal(r.ok, true, r.errors.join('\n'))
})

test('allows hermes URI and hermes.exe wire ids', () => {
  const xml = base.replace(
    '</Extensions>',
    `<uap:Extension Category="windows.protocol"><uap:Protocol Name="hermes"/></uap:Extension>
        <desktop:Extension Executable="app\\resources\\agent-payload\\bin\\hermes.exe" />
        <uap5:ExecutionAlias Alias="hermes-agent.exe" />
        <x>hermes://copilot-key/start</x>
      </Extensions>`,
  )
  const r = assertStoreAppxManifest(xml, { ...expected, storeReady: false })
  assert.equal(r.ok, true, r.errors.join('\n'))
  assert.equal(stripAllowedHermes(xml).match(/hermes/i), null)
})

test('rejects Hermes comment branding', () => {
  const xml = base.replace('<Properties>', '<!-- Hermes desktop -->\n  <Properties>')
  const r = assertStoreAppxManifest(xml, { ...expected, storeReady: false })
  assert.equal(r.ok, false)
  assert.ok(r.errors.some((e) => /hermes branding leak/i.test(e)))
})

test('rejects major 0 when store_ready', () => {
  const xml = base.replace('Version="1.0.0.0"', 'Version="0.1.60.0"')
  const r = assertStoreAppxManifest(xml, expected)
  assert.equal(r.ok, false)
  assert.ok(r.errors.some((e) => /major must be != 0/.test(e)))
})

test('rejects 4th version segment != 0', () => {
  const xml = base.replace('Version="1.0.0.0"', 'Version="1.0.0.1"')
  const r = assertStoreAppxManifest(xml, { ...expected, storeReady: false })
  assert.equal(r.ok, false)
})

test('rejects unvirtualizedResources and desktop6 virt', () => {
  const xml = base.replace(
    '</Capabilities>',
    '<rescap:Capability Name="unvirtualizedResources" /></Capabilities>',
  ).replace(
    '</Properties>',
    '<desktop6:FileSystemWriteVirtualization>disabled</desktop6:FileSystemWriteVirtualization></Properties>',
  )
  const r = assertStoreAppxManifest(xml, { ...expected, storeReady: false })
  assert.equal(r.ok, false)
})

test('expectedFromEnv falls back to AzonovaTest', () => {
  const e = expectedFromEnv({
    STORE_IDENTITY_NAME: '',
    STORE_PUBLISHER: '',
    STORE_PUBLISHER_DISPLAY_NAME: '',
  })
  assert.equal(e.identityName, 'AzonovaTest.OkVevo')
  assert.match(e.publisher, /^CN=AzonovaTest/)
})

test('DeviceCapability counts toward required set', () => {
  // microphone/webcam are DeviceCapability in real Appx manifests
  const r = assertStoreAppxManifest(base, { ...expected, storeReady: false })
  assert.equal(r.ok, true, r.errors.join('\n'))
  assert.deepEqual(r.asserted.capabilities, ['internetClient', 'microphone', 'runFullTrust', 'webcam'])
})
