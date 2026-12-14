import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

function jobBlock(yaml, jobName) {
  const re = new RegExp(`^  ${jobName}:\\n([\\s\\S]*?)(?=^  [a-zA-Z0-9_-]+:|$)`, 'm')
  const m = yaml.match(re)
  assert.ok(m, `missing job ${jobName}`)
  return m[1]
}

test('Windows pack jobs do not receive Mac CSC_/APPLE_ or WIN_CSC_ secrets', () => {
  const pack = fs.readFileSync(path.join(root, '.github/workflows/okvevo-desktop-pack.yml'), 'utf8')
  const windows = jobBlock(pack, 'windows')
  const windowsE2e = jobBlock(pack, 'windows-e2e')
  for (const block of [windows, windowsE2e]) {
    assert.doesNotMatch(block, /CSC_LINK/)
    assert.doesNotMatch(block, /CSC_KEY_PASSWORD/)
    assert.doesNotMatch(block, /APPLE_API_/)
    assert.doesNotMatch(block, /APPLE_ID/)
    assert.doesNotMatch(block, /WIN_CSC_/)
  }
  const msix = fs.readFileSync(path.join(root, '.github/workflows/okvevo-desktop-msix.yml'), 'utf8')
  assert.match(msix, /workflow_call/)
  assert.match(msix, /name: okvevo-msix-sideload/)
  assert.match(msix, /name: okvevo-msixupload/)
  assert.match(msix, /name: msix-manifest/)
  assert.match(msix, /assert-store-appx-manifest\.mjs/)
  assert.doesNotMatch(msix, /GCP_WIF/)
  assert.doesNotMatch(msix, /JSIGN_/)
  assert.doesNotMatch(msix, /WIN_CSC_/)
  assert.doesNotMatch(msix, /CSC_LINK/)
})
