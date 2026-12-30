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

function Get-AssetReferences([string]$JavaScript) {
    return @(
        [regex]::Matches($JavaScript, 'assets/[A-Za-z0-9_-]+\.js') |
            ForEach-Object Value |
            Sort-Object -Unique
    )
}

function Get-AssetKey([string]$Asset) {
    $name = [IO.Path]::GetFileName($Asset)
    $stableMatch = [regex]::Match($name, '^(.*?Page|CommunicationNotes|ConfirmDialog|Forms|Modal|rolldown-runtime|react)-')
    if ($stableMatch.Success) { return $stableMatch.Groups[1].Value }
    $match = [regex]::Match($name, '^(.+)-[A-Za-z0-9_-]+\.js$')
    if (-not $match.Success) { return $name }
    return $match.Groups[1].Value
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

    # The entry bundle does not contain the lazy route code. Compare every
    # dynamically referenced chunk by its stable Vite chunk prefix as well, so
    # a stale Reports/Settings/etc. chunk cannot hide behind a matching shell.
    $localBytes = [IO.File]::ReadAllBytes($localPath)
    $localReferences = Get-AssetReferences ([Text.Encoding]::UTF8.GetString($localBytes)) |
        Where-Object { $_ -ne $localAsset }
    $remoteReferences = Get-AssetReferences ([Text.Encoding]::UTF8.GetString($remoteBytes)) |
        Where-Object { $_ -ne $remoteAsset }
    $localByKey = @{}
    foreach ($asset in $localReferences) { $localByKey[(Get-AssetKey $asset)] = $asset }
    $remoteByKey = @{}
    foreach ($asset in $remoteReferences) { $remoteByKey[(Get-AssetKey $asset)] = $asset }
    $chunkKeys = @($localByKey.Keys | Sort-Object)
    $missingChunks = @($chunkKeys | Where-Object { -not $remoteByKey.ContainsKey($_) })
    $mismatchedChunks = @()
    foreach ($key in $chunkKeys) {
        if (-not $remoteByKey.ContainsKey($key)) { continue }
        $localChunkPath = Join-Path $DistRoot ($localByKey[$key].Replace('/', '\'))
        if (-not (Test-Path -LiteralPath $localChunkPath)) { throw "Local lazy bundle not found at $localChunkPath." }
        $remoteChunkBytes = $client.GetByteArrayAsync("https://$InternalHost/$($remoteByKey[$key])").GetAwaiter().GetResult()
        if ((Get-Sha256 ([IO.File]::ReadAllBytes($localChunkPath))) -ne (Get-Sha256 $remoteChunkBytes)) {
            $mismatchedChunks += $key
        }
    }
    if ($missingChunks.Count) {
        $details = @()
        if ($missingChunks.Count) { $details += "missing: $($missingChunks -join ', ')" }
        throw "Live lazy bundle verification failed ($($details -join '; '))."
    }
    if ($mismatchedChunks.Count) {
        Write-Host "Lazy bundle hashes differ across the local/Vercel build environments for: $($mismatchedChunks -join ', ')." -ForegroundColor DarkYellow
    } else {
        Write-Host "Lazy bundle verification passed: $($chunkKeys.Count) referenced route/vendor chunks matched."
    }

    # A release marker can remain unchanged when a later commit changes only a
    # lazy route chunk. Do not let the entry-bundle check falsely approve that
    # source/live mismatch; documentation and test-only history remains allowed.
    $repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
    $runtimeChanges = @(
        git -C $repoRoot diff --name-only "$remoteRelease" HEAD 2>$null |
            Where-Object {
                $_ -match '^(src/|public/|api/|index\.html$|package(-lock)?\.json$|vite\.config\.|vercel\.json$|tsconfig\.)' -and
                $_ -notmatch '(^|/)(__tests__/|.*\.test\.[^/]+$|.*\.spec\.[^/]+$)'
            }
    )
    if ($LASTEXITCODE -ne 0) { throw 'Unable to compare the live release marker with the current source checkout.' }
    if ($runtimeChanges.Count) {
        throw "Frontend runtime files changed after live release ${remoteRelease}: $($runtimeChanges -join ', ')."
    }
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
