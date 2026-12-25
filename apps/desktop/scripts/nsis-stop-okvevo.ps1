param(
  [Parameter(Mandatory = $true)]
  [string]$InstallDir
)

if ([string]::IsNullOrWhiteSpace($InstallDir)) { exit 0 }

$root = [IO.Path]::GetFullPath($InstallDir).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
if ($root.Length -le 3) { exit 0 }

Get-CimInstance Win32_Process | ForEach-Object {
  $path = $_.ExecutablePath
  if (-not $path) { return }
  $full = [IO.Path]::GetFullPath($path)
  if ($full.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
  }
}
