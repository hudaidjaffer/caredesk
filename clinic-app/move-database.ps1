# Copies all CareDesk data to a NEW Supabase project (for example one in Canada) and then points this PC at it.
# Run by double-clicking move-database.bat. Nothing typed here is shown on screen or sent anywhere except Supabase.
# The old project is only read, never changed, so it stays as a fallback.
$ErrorActionPreference = 'Stop'
$envFile = Join-Path $PSScriptRoot '.env'
if (-not (Test-Path $envFile)) { Write-Host '  clinic-app\.env is missing, so there is nothing to move.' -ForegroundColor Red; exit 1 }

function Plain($secure) { [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)) }

Write-Host ''
Write-Host '  Move CareDesk to a new Supabase project' -ForegroundColor Cyan
Write-Host '  ---------------------------------------'
Write-Host '  1) Open the NEW project in Supabase, click "Connect" (top of the page) -> Connection String'
Write-Host '     -> Type: URI -> Method: Session pooler. Copy the line that starts with postgresql://'
Write-Host '     To paste here: right-click in this window.'
Write-Host ''
$Uri = (Read-Host '  Paste the NEW connection string').Trim().Trim('"')
if ($Uri -notmatch '^postgres(ql)?://[^:]+:.+@[^/]+/\w+') { Write-Host '  That does not look like a postgresql:// connection string. Nothing was changed.' -ForegroundColor Red; exit 1 }
if ($Uri -match ':6543/') { Write-Host '  That is the "Transaction pooler" (port 6543). Please choose "Session pooler" (port 5432). Nothing was changed.' -ForegroundColor Red; exit 1 }
if ($Uri -notmatch 'ca-central-1') { Write-Host '  Note: this address is not in the Canada (Central) region.' -ForegroundColor Yellow }

if ($Uri -match '\[YOUR-PASSWORD\]') {
  Write-Host ''
  Write-Host '  2) Type the NEW project''s database password (hidden while you type).'
  $Password = Plain (Read-Host '  Database password' -AsSecureString)
  if (-not $Password) { Write-Host '  No password typed. Nothing was changed.' -ForegroundColor Red; exit 1 }
  $Uri = $Uri.Replace('[YOUR-PASSWORD]', [Uri]::EscapeDataString($Password))
}

# the project's web address comes from the connection string: user postgres.<ref> or host db.<ref>.supabase.co
$ref = $null
if ($Uri -match '://postgres\.([a-z0-9]+):') { $ref = $Matches[1] } elseif ($Uri -match '@db\.([a-z0-9]+)\.supabase\.co') { $ref = $Matches[1] }
if (-not $ref) { Write-Host '  Could not find the project id in that connection string. Nothing was changed.' -ForegroundColor Red; exit 1 }
$NewUrl = "https://$ref.supabase.co"

Write-Host ''
Write-Host '  3) In the NEW project: Project Settings -> API Keys -> "Secret keys" -> copy the sb_secret_ key.'
$NewKey = (Plain (Read-Host '  Paste the NEW secret key' -AsSecureString)).Trim()
if ($NewKey -notmatch '^(sb_secret_|eyJ)') { Write-Host '  That is not a secret key (it should start with sb_secret_). Nothing was changed.' -ForegroundColor Red; exit 1 }

Write-Host ''
Write-Host '  4) Now the OLD project (the one in Singapore): Project Settings -> API Keys -> "Secret keys" -> copy its sb_secret_ key.'
Write-Host '     It is needed to copy the uploaded photos and documents.'
$OldKey = (Plain (Read-Host '  Paste the OLD secret key' -AsSecureString)).Trim()
if ($OldKey -and $OldKey -notmatch '^(sb_secret_|eyJ)') { Write-Host '  That is not a secret key. Nothing was changed.' -ForegroundColor Red; exit 1 }
if ($OldKey -eq $NewKey) { Write-Host '  The old and new keys are the same; please copy the key from the OLD project. Nothing was changed.' -ForegroundColor Red; exit 1 }

$env:NEW_DATABASE_URL = $Uri
$env:NEW_SUPABASE_URL = $NewUrl
$env:NEW_SUPABASE_SECRET_KEY = $NewKey
$env:OLD_SUPABASE_SECRET_KEY = $OldKey
Push-Location $PSScriptRoot
try { & node tools\move-database.js; $code = $LASTEXITCODE } finally { Pop-Location }
if ($code -ne 0) { Write-Host '  Nothing on this PC was changed. The old project is untouched.' -ForegroundColor Red; exit 1 }

# point this PC at the new project; the old lines are kept as comments in case you need to go back
$lines = [Collections.Generic.List[string]]([IO.File]::ReadAllLines($envFile))
$set = [ordered]@{ 'DATABASE_URL' = $Uri; 'SUPABASE_URL' = $NewUrl; 'SUPABASE_SECRET_KEY' = $NewKey }
foreach ($k in $set.Keys) {
  $i = -1
  for ($j = 0; $j -lt $lines.Count; $j++) { if ($lines[$j] -match "^\s*$k=") { $i = $j; break } }
  if ($i -ge 0) {
    $old = $lines[$i] -replace '^\s*', ''
    if ($old -ne "$k=") { $lines.Insert($i, "# before the move: $old") ; $i++ }
    $lines[$i] = "$k=$($set[$k])"
  } else { $lines.Add("$k=$($set[$k])") }
}
[IO.File]::WriteAllLines($envFile, $lines, (New-Object Text.UTF8Encoding $false))
Write-Host ''
Write-Host '  Done. Everything is copied and this PC now uses the new project.' -ForegroundColor Green
Write-Host '  Go back to Claude and type: done'
Write-Host ''
