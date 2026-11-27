# Run ON THE SERVER (PowerShell as Administrator) to update the Landing Page to the latest pushed code.
# One command instead of the steps in TTA-LoginPortal/docs/MAINTENANCE_WORKFLOW.md section 4.2:
#   pull -> npm ci -> tests -> build -> check the build -> keep the live site as site-previous -> publish -> check
# nginx serves the files straight from the folder, so there is no restart and no downtime.
#
# Usage (from the clone, normally C:\temp\TTA-LandingPage):
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\kmutt\redeploy.ps1
#   ... -Commit c52cb7c     deploy that commit instead of the newest one on -Branch (e.g. to go back)
#   ... -Force              publish even if that commit is already live
#   ... -DryRun             pull, test and build only; the live site does not change
#   ... -Rollback           put back the previous version (site-previous); no pull, no build
#
# If the site does not answer correctly after publishing, the previous version is put back automatically.
# A log of every run is written to C:\sites\tta-landing\logs\redeploy-<date-time>.log.
param(
  [string]$Branch = 'main',
  [string]$Commit = '',
  [string]$SiteRoot = 'C:\sites\tta-landing',
  # Address nginx serves the Landing Page on, on this machine. Empty = skip the HTTP check.
  [string]$CheckUrl = 'http://127.0.0.1/',
  [string]$PortalUrl = 'https://tta2027.kmutt.ac.th/portal/',
  [switch]$Force,
  [switch]$DryRun,
  [switch]$Rollback,
  # Build what is checked out, without git fetch/checkout (for testing the script itself)
  [switch]$NoPull
)
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$site = Join-Path $SiteRoot 'site'
$previous = Join-Path $SiteRoot 'site-previous'
$releaseFile = Join-Path $SiteRoot 'RELEASE.txt'   # outside site\, so it is not served to visitors

function Step($text) { Write-Host "`n== $text" -ForegroundColor Cyan }
function Check-Robocopy { if ($LASTEXITCODE -ge 8) { throw "robocopy failed ($LASTEXITCODE)" } }
function Live-Commit {
  if (Test-Path $releaseFile) {
    $line = Get-Content $releaseFile | Where-Object { $_ -like 'commit *' } | Select-Object -First 1
    if ($line) { return $line.Substring(7).Trim() }
  }
  return ''
}
# Every /static/ or /assets/ file that index.html loads must exist in the folder, or visitors get a blank page.
function Assert-Complete($dir) {
  $index = Join-Path $dir 'index.html'
  if (-not (Test-Path $index)) { throw "$index is missing" }
  $html = Get-Content $index -Raw
  $refs = [regex]::Matches($html, '(?:src|href)="/((?:static|assets)/[^"?#]+)"') | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique
  if (-not $refs) { throw "$index does not load any /static/ script; the build looks wrong" }
  $missing = $refs | Where-Object { -not (Test-Path (Join-Path $dir ($_ -replace '/', '\'))) }
  if ($missing) { throw "Files that index.html needs are missing in ${dir}: $($missing -join ', ')" }
  return $html
}
# The live site answers with the index.html that is in the folder (and its main script loads)
function Test-Live($expectedHtml) {
  if (-not $CheckUrl) { return $true }
  try {
    $r = Invoke-WebRequest $CheckUrl -UseBasicParsing -TimeoutSec 10
    $script = [regex]::Match($expectedHtml, 'src="(/static/[^"]+\.js)"').Groups[1].Value
    if ($r.StatusCode -ne 200 -or -not $r.Content.Contains($script)) { return $false }
    $js = Invoke-WebRequest ($CheckUrl.TrimEnd('/') + $script) -UseBasicParsing -TimeoutSec 10
    return $js.StatusCode -eq 200
  } catch { return $false }
}

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin -and -not $DryRun) { throw 'Run this in PowerShell opened as Administrator (Start > PowerShell > right-click > Run as administrator).' }

$logDir = Join-Path $SiteRoot 'logs'
New-Item -ItemType Directory -Force $logDir | Out-Null
$log = Join-Path $logDir ("redeploy-{0}.log" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
Start-Transcript -Path $log | Out-Null
try {
  Write-Host "Live now: $(if (Live-Commit) { Live-Commit } else { 'unknown (no RELEASE.txt yet)' })"

  if ($Rollback) {
    if (-not (Test-Path (Join-Path $previous 'index.html'))) { throw "No previous version in $previous to roll back to." }
    $html = Assert-Complete $previous
    Step 'Rolling back to the previous version'
    if ($DryRun) { Write-Host 'DryRun: stopping here.'; return }
    robocopy $previous $site /MIR /NFL /NDL /NJH /NJS | Out-Null; Check-Robocopy
    if (Test-Path "$releaseFile.previous") { Copy-Item "$releaseFile.previous" $releaseFile -Force }
    if (-not (Test-Live $html)) { throw "Rolled back, but $CheckUrl does not serve it. Check nginx (Get-ScheduledTask TTA-Nginx)." }
    Write-Host "`nDONE. Rolled back. Live: $(Live-Commit)" -ForegroundColor Green
    return
  }

  # 1. Get the code
  Push-Location $repo
  try {
    if (-not $NoPull) {
      Step "Updating the code ($(if ($Commit) { "commit $Commit" } else { "newest on $Branch" }))"
      if (git status --porcelain --untracked-files=no) {
        throw "There are local edits in $repo. The server copy should only ever be pulled: run 'git status', then 'git checkout -- .' to drop them, and re-run."
      }
      git fetch origin --tags --prune
      if ($LASTEXITCODE) { throw 'git fetch failed (is the server online?)' }
      if ($Commit) {
        git checkout --detach $Commit
        if ($LASTEXITCODE) { throw "git checkout $Commit failed" }
      } else {
        git checkout $Branch
        if ($LASTEXITCODE) { throw "git checkout $Branch failed" }
        git merge --ff-only "origin/$Branch"
        if ($LASTEXITCODE) { throw "git merge --ff-only origin/$Branch failed" }
      }
    }
    $target = (git rev-parse --short HEAD).Trim()
    git log -1 --format='Deploying: %h %s (%cr)'

    if (-not $Force -and (Live-Commit) -eq $target) {
      Write-Host "`nAlready live: commit $target. Nothing to do (use -Force to publish it again)." -ForegroundColor Green
      return
    }

    # The Login button must open the KMUTT portal
    if (-not (Select-String -Path 'src\App.jsx' -SimpleMatch "'$PortalUrl'" -Quiet)) {
      Write-Warning "src\App.jsx does not set PORTAL_URL to $PortalUrl. The Login button may open the wrong address."
    }

    # 2. Install, test, build
    Step 'Installing packages (npm ci)'
    npm.cmd ci
    if ($LASTEXITCODE) { throw 'npm ci failed; the live site was not touched.' }
    Step 'Running the tests'
    npm.cmd test
    if ($LASTEXITCODE) { throw 'Tests failed; the live site was not touched.' }
    Step 'Building'
    npm.cmd run build
    if ($LASTEXITCODE) { throw 'Build failed; the live site was not touched.' }
    $dist = Join-Path $repo 'dist'
    $html = Assert-Complete $dist
    Write-Host 'Build is complete: every file index.html loads is there.'
  } finally { Pop-Location }

  if ($DryRun) { Write-Host "`nDryRun: built in $dist; the live site was not touched." -ForegroundColor Green; return }

  # 3. Keep the live version, then publish (nginx serves the new files at once)
  Step "Publishing to $site"
  if (Test-Path (Join-Path $site 'index.html')) {
    robocopy $site $previous /MIR /NFL /NDL /NJH /NJS | Out-Null; Check-Robocopy
    if (Test-Path $releaseFile) { Copy-Item $releaseFile "$releaseFile.previous" -Force }
    Write-Host "Previous version kept in $previous"
  }
  New-Item -ItemType Directory -Force $site | Out-Null
  robocopy $dist $site /MIR /NFL /NDL /NJH /NJS | Out-Null; Check-Robocopy
  "commit $target`nbranch $(if ($Commit) { 'detached' } else { $Branch })`npublished $(Get-Date -Format s)" | Set-Content $releaseFile -Encoding ASCII

  # 4. Check what visitors get; put the previous version back if it is broken
  Step 'Checking'
  if (Test-Live $html) {
    Write-Host "$(if ($CheckUrl) { "$CheckUrl serves the new version" } else { 'HTTP check skipped' }): OK"
  } elseif (Test-Path (Join-Path $previous 'index.html')) {
    robocopy $previous $site /MIR /NFL /NDL /NJH /NJS | Out-Null; Check-Robocopy
    if (Test-Path "$releaseFile.previous") { Copy-Item "$releaseFile.previous" $releaseFile -Force }
    throw "$CheckUrl did not serve the new version, so the previous version was put back. Check nginx (Get-ScheduledTask TTA-Nginx) and C:\nginx\logs\error.log."
  } else {
    throw "$CheckUrl does not serve the site. Check nginx (Get-ScheduledTask TTA-Nginx) and C:\nginx\logs\error.log."
  }
  Write-Host "`nDONE. Live: commit $target" -ForegroundColor Green
}
finally {
  Stop-Transcript | Out-Null
  Write-Host "Log: $log"
}
