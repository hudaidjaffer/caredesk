# Puts the three Render secrets on the clipboard one at a time, so they can be pasted into Render's setup page
# without opening any files. The values are never shown on screen, and the clipboard is emptied at the end.
# Run by double-clicking render-secrets.bat.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$envFile = Join-Path $root 'clinic-app\.env'
$keyFile = Join-Path $root 'clinic-app\data\secret.key'
function Stop-Now($msg) { Write-Host ''; Write-Host "  $msg" -ForegroundColor Red; Write-Host ''; exit 1 }

if (-not (Test-Path $envFile)) { Stop-Now 'clinic-app\.env is missing.' }
$vals = @{}
foreach ($line in [IO.File]::ReadAllLines($envFile)) { if ($line -match '^\s*([A-Z_]+)=(.*)$') { $vals[$Matches[1]] = $Matches[2].Trim() } }
if ($vals['DATABASE_URL'] -notmatch 'ca-central-1') { Stop-Now 'This PC still uses the Singapore database. Run clinic-app\move-database.bat first.' }
if (-not $vals['SUPABASE_SECRET_KEY']) { Stop-Now 'SUPABASE_SECRET_KEY is empty in clinic-app\.env.' }
if (-not (Test-Path $keyFile)) { Stop-Now 'clinic-app\data\secret.key is missing.' }
$items = [ordered]@{
  'DATABASE_URL'        = $vals['DATABASE_URL']
  'SUPABASE_SECRET_KEY' = $vals['SUPABASE_SECRET_KEY']
  'CAREDESK_KEY'        = ([IO.File]::ReadAllText($keyFile)).Trim()
}

Write-Host ''
Write-Host '  Copy CareDesk secrets into Render' -ForegroundColor Cyan
Write-Host '  ---------------------------------'
Write-Host '  Render asks for three values. For each one: press Enter here, then click into the matching box'
Write-Host '  in Render and press Ctrl+V. Nothing is shown on screen.'
$n = 0
foreach ($k in $items.Keys) {
  $n++
  Write-Host ''
  [void](Read-Host "  $n/3  Press Enter to copy $k")
  Set-Clipboard -Value $items[$k]
  Write-Host "       Copied. In Render, paste it (Ctrl+V) into the box named $k." -ForegroundColor Green
}
Write-Host ''
[void](Read-Host '  When all three are pasted in Render, press Enter here to empty the clipboard')
cmd /c 'echo off | clip'
Write-Host '  Clipboard emptied. Go back to Claude and type: done' -ForegroundColor Green
Write-Host ''
