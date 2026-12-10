# One-time Fly.io setup for CareDesk (Toronto). Run by double-clicking fly-setup.bat.
# 1) installs the Fly command-line tool if needed, 2) signs you in (in your browser),
# 3) creates the two apps, 4) copies the four secrets from this PC straight into Fly.
# The secrets are read from clinic-app\.env and clinic-app\data\secret.key and are never shown on screen.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$envFile = Join-Path $root 'clinic-app\.env'
$keyFile = Join-Path $root 'clinic-app\data\secret.key'
$apps = @('caredesk-ca', 'caredesk-owner-ca')

function Stop-Setup($msg) { Write-Host ''; Write-Host "  $msg" -ForegroundColor Red; Write-Host ''; exit 1 }

Write-Host ''
Write-Host '  CareDesk on Fly.io (Toronto) - one-time setup' -ForegroundColor Cyan
Write-Host '  ---------------------------------------------'

# --- the data must already be in the Canada Supabase project
if (-not (Test-Path $envFile)) { Stop-Setup 'clinic-app\.env is missing.' }
$vals = @{}
foreach ($line in [IO.File]::ReadAllLines($envFile)) {
  if ($line -match '^\s*([A-Z_]+)=(.*)$') { $vals[$Matches[1]] = $Matches[2].Trim() }
}
foreach ($k in 'DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY') { if (-not $vals[$k]) { Stop-Setup "$k is empty in clinic-app\.env. Run clinic-app\move-database.bat first." } }
if ($vals['DATABASE_URL'] -notmatch 'ca-central-1') { Stop-Setup 'This PC still uses the Singapore database. Run clinic-app\move-database.bat first.' }
if (-not (Test-Path $keyFile)) { Stop-Setup 'clinic-app\data\secret.key is missing.' }
$key = ([IO.File]::ReadAllText($keyFile)).Trim()

# --- 1) Fly command-line tool
$fly = Join-Path $env:USERPROFILE '.fly\bin\flyctl.exe'
if (-not (Test-Path $fly)) {
  $cmd = Get-Command flyctl -ErrorAction SilentlyContinue
  if ($cmd) { $fly = $cmd.Source } else {
    Write-Host '  1) Installing the Fly command-line tool (from fly.io)...'
    Invoke-RestMethod 'https://fly.io/install.ps1' | Invoke-Expression
    if (-not (Test-Path $fly)) { Stop-Setup 'The Fly tool did not install. Please tell Claude.' }
  }
}
Write-Host '  1) Fly tool: ready.'

# --- 2) sign in
& $fly auth whoami *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host '  2) Your browser will open: sign in to Fly.io there, then come back to this window.'
  & $fly auth login
  if ($LASTEXITCODE -ne 0) { Stop-Setup 'Sign-in did not finish. Run this again.' }
}
Write-Host '  2) Signed in to Fly.io.'

# --- 3) the two apps
$existing = (& $fly apps list) -join "`n"
foreach ($a in $apps) {
  if ($existing -match "(?m)^\s*$a\s") { continue }
  & $fly apps create $a --org personal
  if ($LASTEXITCODE -ne 0) { Stop-Setup "Could not create the app $a (the name may be taken). Please tell Claude." }
}
Write-Host '  3) Apps ready: caredesk-ca (clinics) and caredesk-owner-ca (your owner panel).'

# --- 4) secrets, piped straight in (never shown)
$secrets = "DATABASE_URL=$($vals['DATABASE_URL'])`nSUPABASE_URL=$($vals['SUPABASE_URL'])`nSUPABASE_SECRET_KEY=$($vals['SUPABASE_SECRET_KEY'])`nCAREDESK_KEY=$key"
foreach ($a in $apps) {
  $secrets | & $fly secrets import --stage -a $a *> $null
  if ($LASTEXITCODE -ne 0) { Stop-Setup "Could not save the secrets in $a. Please tell Claude." }
}
Write-Host '  4) Secrets saved in both apps.'
Write-Host ''
Write-Host '  All set. Go back to Claude and type: done' -ForegroundColor Green
Write-Host ''
