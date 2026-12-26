import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'vitest'

const nsh = readFileSync(new URL('./nsis-stop-okvevo.nsh', import.meta.url), 'utf8')
const ps1 = readFileSync(new URL('./nsis-stop-okvevo.ps1', import.meta.url), 'utf8')

test('NSIS overwrite stops only processes whose executable is inside this install folder', () => {
  assert.match(nsh, /customCheckAppRunning/)
  assert.match(nsh, /nsis-stop-okvevo\.ps1/)
  assert.match(nsh, /\$\{PROJECT_DIR\}\\scripts\\nsis-stop-okvevo\.ps1/)
  assert.doesNotMatch(nsh, /__FILEDIR__/)
  assert.match(ps1, /ExecutablePath/)
  assert.match(ps1, /StartsWith/)
  assert.match(ps1, /IsNullOrWhiteSpace/)
  assert.doesNotMatch(ps1, /taskkill/i)
  assert.doesNotMatch(ps1, /Get-Process\s+-Name/i)
  assert.doesNotMatch(nsh, /taskkill/i)
})
