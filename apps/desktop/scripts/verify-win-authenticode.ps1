param(
  [Parameter(Mandatory = $true)][string]$ReleaseDir,
  [Parameter(Mandatory = $true)][string]$UnpackedDir,
  [switch]$AllPe
)

$ErrorActionPreference = 'Stop'
$exeClass = 0
$peClass = 0
$valid = 0
$uninstallerValid = 0

function Assert-Valid([string]$Path) {
  $sig = Get-AuthenticodeSignature -FilePath $Path
  if ($sig.Status -ne 'Valid') {
    throw "Authenticode $($sig.Status) for $Path"
  }
  if (-not $sig.TimeStamperCertificate) {
    throw "No timestamp on $Path"
  }
}

$installer = Get-ChildItem -Path $ReleaseDir -Filter 'OkVevo-*.exe' | Select-Object -First 1
if (-not $installer) { throw "No OkVevo-*.exe in $ReleaseDir" }
& signtool verify /pa /all /tw $installer.FullName
if ($LASTEXITCODE -ne 0) { throw "signtool verify failed for $($installer.Name)" }
Assert-Valid $installer.FullName
$exeClass++
$valid++

$pattern = if ($AllPe) { @('*.exe', '*.dll', '*.pyd', '*.node') } else { @('*.exe') }
foreach ($pat in $pattern) {
  Get-ChildItem -Path $UnpackedDir -Recurse -Filter $pat -File -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.FullName -match '\\uv-cache\\') { return }
    $sig = Get-AuthenticodeSignature -FilePath $_.FullName
    if ($pat -eq '*.exe') { $script:exeClass++ } else { $script:peClass++ }
    if ($sig.Status -eq 'Valid' -and $sig.TimeStamperCertificate) {
      $script:valid++
    } elseif ($AllPe -or $pat -eq '*.exe') {
      throw "signed-class not Valid: $($_.FullName) $($sig.Status)"
    }
  }
}

$tmp = Join-Path $env:TEMP "okvevo-nsis-verify-$(Get-Random)"
New-Item -ItemType Directory -Path $tmp | Out-Null
try {
  $setup = $installer.FullName
  $p = Start-Process -FilePath $setup -ArgumentList '/S', "/D=$tmp" -PassThru -Wait
  if ($p.ExitCode -ne 0) { throw "silent install exit $($p.ExitCode)" }
  $uninst = Get-ChildItem -Path $tmp -Filter 'Uninstall*.exe' -Recurse | Select-Object -First 1
  if (-not $uninst) { throw 'Uninstall*.exe missing after silent install' }
  Assert-Valid $uninst.FullName
  $uninstallerValid = 1
} finally {
  if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
}

Write-Host "signatures_per_build exe_class=$exeClass pe_class=$peClass valid=$valid uninstaller_valid=$uninstallerValid"
Write-Host "::notice::signatures-per-build exe=$exeClass pe=$peClass valid=$valid uninstaller=$uninstallerValid"
