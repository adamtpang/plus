# Installer for plus, an unofficial CLI for Surplus Intelligence (Windows).
#
#   irm https://raw.githubusercontent.com/adamtpang/plus/main/cli/install.ps1 | iex
#
# It downloads one JavaScript file and a small launcher into
# %LOCALAPPDATA%\plus\bin and adds that folder to your user PATH.
# Needs Node 18 or newer. Set PLUS_INSTALL_DIR to install somewhere else,
# or PLUS_NO_MODIFY_PATH=1 to leave PATH alone.

$ErrorActionPreference = 'Stop'

$name = 'plus'
$base = if ($env:PLUS_BASE_URL) { $env:PLUS_BASE_URL } else { 'https://raw.githubusercontent.com/adamtpang/plus/main/cli' }
$dir = if ($env:PLUS_INSTALL_DIR) { $env:PLUS_INSTALL_DIR } else { Join-Path $env:LOCALAPPDATA 'plus\bin' }

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "$name needs Node 18 or newer, and node was not found. Get it at https://nodejs.org"
}
$major = [int]((node --version) -replace '^v(\d+).*', '$1')
if ($major -lt 18) { throw "$name needs Node 18 or newer; this machine has Node $major." }

New-Item -ItemType Directory -Force $dir | Out-Null
Invoke-WebRequest "$base/plus.mjs" -OutFile (Join-Path $dir "$name.mjs") -UseBasicParsing
Invoke-WebRequest "$base/wallet.mjs" -OutFile (Join-Path $dir 'wallet.mjs') -UseBasicParsing

# The launchers: a two-line script so the name works as a command in
# PowerShell and cmd, and a shell script with plain line endings for Git Bash.
Set-Content -Path (Join-Path $dir "$name.cmd") -Value "@echo off`r`nnode `"%~dp0$name.mjs`" %*" -Encoding ascii
[IO.File]::WriteAllText((Join-Path $dir $name), "#!/bin/sh`nexec node `"`$(dirname `"`$0`")/$name.mjs`" `"`$@`"`n")

Write-Host "Installed $name to $dir"

# An older plus, from before this repository, lived in %LOCALAPPDATA%\surplusminus\bin.
# Terminals that started before this install still find that one first, so
# turn its plus.cmd into a forwarder to this one. Nothing else there is touched.
$old = Join-Path $env:LOCALAPPDATA 'surplusminus\bin\plus.cmd'
if ((Test-Path $old) -and ((Split-Path $old) -ne $dir)) {
  Set-Content -Path $old -Value "@echo off`r`nnode `"$(Join-Path $dir "$name.mjs")`" %*" -Encoding ascii
  Write-Host "Pointed the older plus in $(Split-Path $old) at this one."
}
# Put this folder first on the user PATH, so an older plus elsewhere does not win.
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
$others = @($userPath -split ';' | Where-Object { $_ -and $_ -ne $dir })
if ((($userPath -split ';') | Where-Object { $_ })[0] -ne $dir) {
  if ($env:PLUS_NO_MODIFY_PATH) {
    Write-Host "Add it to the front of your PATH: $dir"
  } else {
    [Environment]::SetEnvironmentVariable('Path', "$dir;$($others -join ';')", 'User')
    Write-Host 'Put it first on your PATH. Open a new terminal to use it.'
  }
}
Write-Host "Next:  open a new terminal and type  $name"
