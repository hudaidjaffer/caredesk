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
Write-Host '  1) Open the NEW project in Supabase, click "Connect" (top of the page) -> "Direct / Connection string"'
Write-Host '     -> Type: URI -> Method: SESSION POOLER. Copy the line that starts with postgresql://'
Write-Host '     To paste here: right-click in this window ONCE, then press Enter.'
$Uri = $null
while (-not $Uri) {
  Write-Host ''
  $in = Read-Host '  Paste the NEW connection string'
  $in = ($in -replace '[\x00-\x1F]', '').Trim().Trim('"')          # stray Ctrl+Z etc.
  $parts = [regex]::Matches($in, 'postgres(ql)?://\S+?(?=postgres(ql)?://|$)') | ForEach-Object { $_.Value.Trim() } | Select-Object -Unique
  if (@($parts).Count -eq 1) { $in = @($parts)[0] }                   # pasted twice: keep one copy
  if ($in -notmatch '^postgres(ql)?://[^:]+:.+@[^/]+/\w+$') { Write-Host '  That does not look like one connection string. Please copy it again and paste it once.' -ForegroundColor Red; continue }
  if ($in -match ':6543/') { Write-Host '  That is the "Transaction pooler" (port 6543). Please choose Method: "Session pooler" and copy again.' -ForegroundColor Red; continue }
  if ($in -match '@db\.[a-z0-9]+\.supabase\.co') { Write-Host '  That is the "Direct connection" (it starts with @db.). Please choose Method: "Session pooler" and copy again.' -ForegroundColor Red; continue }
  $Uri = $in
}
if ($Uri -match 'ca-central-1') { Write-Host '  Region: Canada (Central). Good.' -ForegroundColor Green }
else { Write-Host '  Note: this project is NOT in the Canada (Central) region. Close this window if that is a mistake.' -ForegroundColor Yellow }

# Supabase writes [YOUR-PASSWORD] or [YOUR-DATABASE-PASSWORD]
$ph = [regex]::Match($Uri, '\[YOUR-[A-Z-]*PASSWORD\]').Value
if ($ph) {
  Write-Host ''
  Write-Host '  2) Type the NEW project''s database password (nothing shows while you type), then press Enter.'
  $Password = Plain (Read-Host '  Database password' -AsSecureString)
  if (-not $Password) { Write-Host '  No password typed. Nothing was changed.' -ForegroundColor Red; exit 1 }
  $Uri = $Uri.Replace($ph, [Uri]::EscapeDataString($Password))
}

# the project's web address comes from the connection string: user postgres.<ref> or host db.<ref>.supabase.co
$ref = $null
if ($Uri -match '://postgres\.([a-z0-9]+):') { $ref = $Matches[1] } elseif ($Uri -match '@db\.([a-z0-9]+)\.supabase\.co') { $ref = $Matches[1] }
if (-not $ref) { Write-Host '  Could not find the project id in that connection string. Nothing was changed.' -ForegroundColor Red; exit 1 }
$NewUrl = "https://$ref.supabase.co"

# Keys are taken from what you COPIED (no pasting needed): copy the key in Supabase, then press Enter here.
# Pasting still works too. The key is never shown, and the clipboard is emptied afterwards.
function Get-CopiedKey($label, $notThis) {
  while ($true) {
    $typed = (Plain (Read-Host "  Copy the $label secret key in Supabase, then press Enter here" -AsSecureString)).Trim()
    $k = if ($typed) { $typed } else { ((Get-Clipboard -Raw) -replace '\s', '') }
    if ($k -notmatch '^(sb_secret_|eyJ)') {
      Write-Host '  What you copied is not a secret key (it should start with sb_secret_). Click the copy icon next to the SECRET key and press Enter again.' -ForegroundColor Red
      continue
    }
    if ($notThis -and $k -eq $notThis) {
      Write-Host '  That is the same key as before. Please copy the key from the OTHER project and press Enter again.' -ForegroundColor Red
      continue
    }
    cmd /c 'echo off | clip'
    Write-Host "  Got it (sb_secret_..., $($k.Length) characters)." -ForegroundColor Green
    return $k
  }
}

Write-Host ''
Write-Host '  3) NEW project (caredesk-canada): Project Settings -> API Keys -> "Secret keys" -> click the copy icon.'
$NewKey = Get-CopiedKey 'NEW' $null

Write-Host ''
Write-Host '  4) OLD project (the one in Singapore): Project Settings -> API Keys -> "Secret keys" -> click the copy icon.'
Write-Host '     It is needed to copy the uploaded photos and documents.'
$OldKey = Get-CopiedKey 'OLD' $NewKey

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
