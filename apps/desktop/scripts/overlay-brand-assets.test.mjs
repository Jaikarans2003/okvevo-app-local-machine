import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, it } from 'vitest'
import { overlayBrandAssets } from './overlay-brand-assets.mjs'
import { brandLegacyMacIcns, repoRootFromDesktopScripts } from './okvevo-brand-paths.mjs'

const repoRoot = repoRootFromDesktopScripts()

it('overlays brand MSIX appx Square44 onto apps/desktop/assets/appx', () => {
  const brandAppx = path.join(repoRoot, 'brand/assets/apps/desktop/assets/appx/Square44x44Logo.png')
  const hermesAppx = path.join(repoRoot, 'apps/desktop/assets/appx/Square44x44Logo.png')
  const brand = readFileSync(brandAppx)
  const hermes = readFileSync(hermesAppx)
  expect(brand.equals(hermes)).toBe(false)

  const root = mkdtempSync(path.join(os.tmpdir(), 'okvevo-overlay-appx-'))
  try {
    const src = path.join(root, 'brand/assets/apps/desktop/assets/appx/Square44x44Logo.png')
    const dest = path.join(root, 'apps/desktop/assets/appx/Square44x44Logo.png')
    mkdirSync(path.dirname(src), { recursive: true })
    mkdirSync(path.dirname(dest), { recursive: true })
    writeFileSync(src, brand)
    writeFileSync(dest, hermes)
    writeFileSync(path.join(root, 'brand/nia.json'), JSON.stringify({ assetOverlay: { root: 'brand/assets', remove: [] } }))
    const result = overlayBrandAssets(root)
    expect(result.copied).toContain('apps/desktop/assets/appx/Square44x44Logo.png')
    expect(readFileSync(dest).equals(brand)).toBe(true)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

it('overlays brand icon.icns onto apps/desktop/assets and removes Hermes marks', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'okvevo-overlay-'))
  try {
    const brandIcns = path.join(root, 'brand/assets/apps/desktop/assets/icon.icns')
    const dest = path.join(root, 'apps/desktop/assets/icon.icns')
    const girl = path.join(root, 'apps/desktop/public/nous-girl.png')
    mkdirSync(path.dirname(brandIcns), { recursive: true })
    mkdirSync(path.dirname(dest), { recursive: true })
    mkdirSync(path.dirname(girl), { recursive: true })
    writeFileSync(brandIcns, 'okvevo-icns')
    writeFileSync(dest, 'hermes-icns')
    writeFileSync(girl, 'hermes-girl')
    writeFileSync(
      path.join(root, 'brand/nia.json'),
      JSON.stringify({
        assetOverlay: {
          root: 'brand/assets',
          remove: ['apps/desktop/public/nous-girl.png']
        }
      })
    )
    const result = overlayBrandAssets(root)
    expect(result.copied).toContain('apps/desktop/assets/icon.icns')
    expect(result.removed).toContain('apps/desktop/public/nous-girl.png')
    expect(readFileSync(dest, 'utf8')).toBe('okvevo-icns')
    expect(() => readFileSync(girl)).toThrow()
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

it('brand legacy mac icns resolves under brand/assets', () => {
  const icns = brandLegacyMacIcns(repoRoot)
  expect(icns.replaceAll('\\', '/')).toMatch(/brand\/assets\/apps\/desktop\/assets\/icon\.icns$/)
  // Real tree: bytes differ from the committed Hermes apps/desktop/assets copy.
  const brand = readFileSync(icns)
  const hermes = readFileSync(path.join(repoRoot, 'apps/desktop/assets/icon.icns'))
  expect(brand.equals(hermes)).toBe(false)
  expect(brand.subarray(0, 4).toString('latin1')).toBe('icns')
})

it('CLI root walks to hermes-agent (not apps/desktop)', () => {
  // Guard against the old `../..` slip that overlaid into the wrong tree.
  expect(path.basename(repoRoot)).toBe('hermes-agent')
})
