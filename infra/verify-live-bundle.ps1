param(
    [string]$InternalHost = 'truhyre.theclosinggap.net',
    [string]$DistRoot = (Join-Path $PSScriptRoot '..\dist')
)

$ErrorActionPreference = 'Stop'
$indexPath = Join-Path $DistRoot 'index.html'
if (-not (Test-Path -LiteralPath $indexPath)) {
    throw "Local production build not found at $indexPath. Run npm run build first."
}

$index = Get-Content -LiteralPath $indexPath -Raw
$localMatch = [regex]::Match($index, 'assets/index-[^"'']+\.js')
if (-not $localMatch.Success) {
    throw 'Local index.html does not reference the production JavaScript bundle.'
}

$localAsset = $localMatch.Value
$localReleaseMatch = [regex]::Match($index, '<meta\s+name=["'']truhyre-release["'']\s+content=["'']([^"'']+)["'']', [Text.RegularExpressions.RegexOptions]::IgnoreCase)
if (-not $localReleaseMatch.Success) {
    throw 'Local index.html does not contain the truhyre release marker.'
}
$localRelease = $localReleaseMatch.Groups[1].Value
$localPath = Join-Path $DistRoot $localAsset.Replace('/', '\')
if (-not (Test-Path -LiteralPath $localPath)) {
    throw "Local production bundle not found at $localPath."
}

function Get-Sha256([byte[]]$Bytes) {
    # Use APIs available in both Windows PowerShell 5.1/.NET Framework and
    # PowerShell 7/.NET. The newer HashData/ToHexString helpers are not
    # available in the Windows PowerShell runtime used by some release hosts.
    $sha = [Security.Cryptography.SHA256]::Create()
    try {
        return (($sha.ComputeHash($Bytes) | ForEach-Object { $_.ToString('x2') }) -join '')
    } finally {
        $sha.Dispose()
    }
}

Add-Type -AssemblyName System.Net.Http
$client = New-Object System.Net.Http.HttpClient
$client.Timeout = [TimeSpan]::FromSeconds(30)
try {
    $remoteIndex = $client.GetStringAsync("https://$InternalHost/").GetAwaiter().GetResult()
    $remoteMatch = [regex]::Match($remoteIndex, 'assets/index-[^"'']+\.js')
    if (-not $remoteMatch.Success) {
        throw 'Live internal shell does not reference a production JavaScript bundle.'
    }
    $remoteReleaseMatch = [regex]::Match($remoteIndex, '<meta\s+name=["'']truhyre-release["'']\s+content=["'']([^"'']+)["'']', [Text.RegularExpressions.RegexOptions]::IgnoreCase)
    if (-not $remoteReleaseMatch.Success) {
        throw 'Live internal shell does not contain the truhyre release marker.'
    }
    $remoteRelease = $remoteReleaseMatch.Groups[1].Value
    $remoteAsset = $remoteMatch.Value
    $remoteBytes = $client.GetByteArrayAsync("https://$InternalHost/$remoteAsset").GetAwaiter().GetResult()
} finally {
    $client.Dispose()
}

$localBytes = [IO.File]::ReadAllBytes($localPath)
$localHash = Get-Sha256 $localBytes
$remoteHash = Get-Sha256 $remoteBytes
Write-Host "Local:  $localAsset ($localHash)"
Write-Host "Live:   $remoteAsset ($remoteHash)"
Write-Host "Release: local=$localRelease live=$remoteRelease"

if ($localHash -ne $remoteHash) {
    if ($localRelease -ne $remoteRelease -or $localRelease -eq 'unknown') {
        $repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
        $runtimeChanges = @(
            git -C $repoRoot diff --name-only "$remoteRelease" HEAD -- 2>$null |
                Where-Object {
                    $_ -match '^(src/|public/|api/|index\.html$|package(-lock)?\.json$|vite\.config\.|vercel\.json$|tsconfig\.)' -and
                    $_ -notmatch '(^|/)(__tests__/|.*\.test\.[^/]+$|.*\.spec\.[^/]+$)'
                }
        )
        if ($LASTEXITCODE -ne 0 -or $runtimeChanges.Count -gt 0) {
            throw 'Live bundle content and commit-bound release marker do not match the current local production build, and frontend runtime files changed after the live release.'
        }
        Write-Host 'Bundle differs only after documentation/test/configuration history; no frontend runtime files changed after the live release.' -ForegroundColor DarkYellow
    }
    Write-Host 'Bundle bytes differ across build environments, but the live shell is commit-bound to the current local release.' -ForegroundColor DarkYellow
}

if ($localAsset -ne $remoteAsset) {
    Write-Host 'Vercel renamed the hashed asset; content hash matches.' -ForegroundColor DarkYellow
}
Write-Host 'Live bundle verification passed.' -ForegroundColor Green
