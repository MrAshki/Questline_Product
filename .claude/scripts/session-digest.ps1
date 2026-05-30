# session-digest.ps1
# Auto-capture hook for QuestLine Smart Memory.
# Triggered by the Claude Code `SessionEnd` hook.
# Appends a raw entry (timestamp, branch, changed files) to Session Digest.md.

$ErrorActionPreference = 'SilentlyContinue'

$repo   = 'C:\Users\ashkriz\Desktop\QL\Questline_Product'
$digest = Join-Path $repo 'Questline_memory\00 - System\Session Digest.md'

Set-Location $repo

$ts     = Get-Date -Format 'yyyy-MM-dd HH:mm'
$branch = (git rev-parse --abbrev-ref HEAD 2>$null)
if (-not $branch) { $branch = '(no branch)' }

$status = (git status --short 2>$null) -join "`n"
$stat   = (git diff --stat 2>$null)   -join "`n"

if ([string]::IsNullOrWhiteSpace($status)) { $status = '(no uncommitted changes)' }

$entry = @"

## $ts  |  branch: $branch

**Changed files (git status --short):**
``````
$status
``````

**Diff stat:**
``````
$stat
``````
"@

# Ensure the digest file exists before appending.
if (-not (Test-Path $digest)) {
    New-Item -ItemType File -Path $digest -Force | Out-Null
    Set-Content -Path $digest -Value "# Session Digest`n" -Encoding utf8
}

Add-Content -Path $digest -Value $entry -Encoding utf8
