param(
    [string]$InternalHost = 'https://truhyre.theclosinggap.net',
    [string]$CareersHost = 'https://careers.theclosinggap.net',
    [string]$SessionName = '',
    [ValidateSet('chrome', 'firefox', 'webkit', 'msedge')]
    [string]$Browser = 'chrome',
    [switch]$PublicOnly
)

$ErrorActionPreference = 'Stop'

# A unique default prevents parallel browser-matrix jobs and stale local
# daemons from colliding. Callers can still provide a stable name when they
# explicitly need to attach to a named session.
if ([string]::IsNullOrWhiteSpace($SessionName)) {
    $SessionName = "truhyre-live-ui-qa-$([guid]::NewGuid().ToString('N'))"
}

if (-not $PublicOnly -and ([string]::IsNullOrWhiteSpace($env:TRUHYRE_QA_ADMIN_PASSWORD) -or
    [string]::IsNullOrWhiteSpace($env:TRUHYRE_QA_LEAD_PASSWORD) -or
    [string]::IsNullOrWhiteSpace($env:TRUHYRE_QA_EXECUTIVE_PASSWORD))) {
    throw 'Set TRUHYRE_QA_ADMIN_PASSWORD, TRUHYRE_QA_LEAD_PASSWORD and TRUHYRE_QA_EXECUTIVE_PASSWORD. Password values are read from the environment and never embedded in the browser script.'
}

$env:TRUHYRE_QA_UI_INTERNAL_HOST = $InternalHost.TrimEnd('/')
$env:TRUHYRE_QA_UI_CAREERS_HOST = $CareersHost.TrimEnd('/')

$browserScriptPath = Join-Path $PSScriptRoot 'verify-live-ui.browser.js'
$runtimeScriptPath = Join-Path ([System.IO.Path]::GetTempPath()) ("truhyre-live-ui-{0}.js" -f ([guid]::NewGuid().ToString('N')))
$credentials = if ($PublicOnly) { $null } else {
    @{
        admin = @{ username = if ($env:TRUHYRE_QA_ADMIN_USERNAME) { $env:TRUHYRE_QA_ADMIN_USERNAME } else { 'admin' }; password = $env:TRUHYRE_QA_ADMIN_PASSWORD }
        lead = @{ username = if ($env:TRUHYRE_QA_LEAD_USERNAME) { $env:TRUHYRE_QA_LEAD_USERNAME } else { 'sach' }; password = $env:TRUHYRE_QA_LEAD_PASSWORD }
        executive = @{ username = if ($env:TRUHYRE_QA_EXECUTIVE_USERNAME) { $env:TRUHYRE_QA_EXECUTIVE_USERNAME } else { 'kris' }; password = $env:TRUHYRE_QA_EXECUTIVE_PASSWORD }
    }
}
$runtimeScript = Get-Content -LiteralPath $browserScriptPath -Raw
$runtimeScript = $runtimeScript.Replace('__TRUHYRE_QA_UI_INTERNAL_HOST__', $env:TRUHYRE_QA_UI_INTERNAL_HOST)
$runtimeScript = $runtimeScript.Replace('__TRUHYRE_QA_UI_CAREERS_HOST__', $env:TRUHYRE_QA_UI_CAREERS_HOST)
$credentialsJson = if ($PublicOnly) { 'null' } else { $credentials | ConvertTo-Json -Compress -Depth 4 }
$runtimeScript = $runtimeScript.Replace('__TRUHYRE_QA_CREDENTIALS__', $credentialsJson)
$runtimeScript = $runtimeScript.Replace('__TRUHYRE_QA_PUBLIC_ONLY__', $(if ($PublicOnly) { 'true' } else { 'false' }))
[System.IO.File]::WriteAllText($runtimeScriptPath, $runtimeScript)

try {
    Write-Output "Running live UI verification in $Browser."
    & npx --yes --package @playwright/cli playwright-cli --session $SessionName open $InternalHost --browser $Browser
    if ($LASTEXITCODE -ne 0) { throw "Unable to open Playwright session: $LASTEXITCODE" }
    & npx --yes --package @playwright/cli playwright-cli --session $SessionName run-code --filename $runtimeScriptPath
    $result = $LASTEXITCODE
    if ($result -ne 0) { throw "Live UI verification failed with exit code $result." }
}
finally {
    & npx --yes --package @playwright/cli playwright-cli --session $SessionName close 2>$null | Out-Null
    Remove-Item -LiteralPath $runtimeScriptPath -Force -ErrorAction SilentlyContinue
}
