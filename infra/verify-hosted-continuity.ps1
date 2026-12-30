param(
  [string]$InternalHost = 'truhyre.theclosinggap.net',
  [string]$CareersHost = 'careers.theclosinggap.net',
  [string]$OracleHost = 'api.theclosinggap.net',
  # Hostinger/edge responses can briefly time out from GitHub runners even
  # while the origin is healthy. Keep the check strict, but allow four bounded
  # attempts before declaring the hosted shell unavailable.
  [int]$RetryCount = 3,
  [switch]$CheckOracle,
  [switch]$AllowResumeCapacityGate
)

$ErrorActionPreference = 'Stop'
$failures = [System.Collections.Generic.List[string]]::new()

function Get-Http([string]$Name, [string]$Uri, [int[]]$ExpectedStatus) {
  for ($attempt = 0; $attempt -le $RetryCount; $attempt++) {
    $bodyPath = Join-Path ([System.IO.Path]::GetTempPath()) ("truhyre-hosted-{0}.body" -f ([guid]::NewGuid().ToString('N')))
    try {
      # Hostinger currently publishes an IPv6 record that is not reachable from
      # GitHub's Windows runner. Force IPv4 for this read-only smoke probe so a
      # broken address family cannot masquerade as a Careers outage. Status and
      # body validation remain strict.
      $statusText = & curl.exe --ipv4 --silent --show-error --location --max-time 20 --output $bodyPath --write-out '%{http_code}' $Uri 2>&1 | Out-String
      if ($LASTEXITCODE -ne 0) { throw ($(if ($statusText.Trim()) { $statusText.Trim() } else { "curl exited with code $LASTEXITCODE" })) }
      $statusCode = [int]$statusText.Trim()
      $content = if (Test-Path -LiteralPath $bodyPath) { Get-Content -LiteralPath $bodyPath -Raw } else { '' }
      Write-Host "HTTP $statusCode $Uri (attempt $($attempt + 1), IPv4)"
      if ($ExpectedStatus -notcontains $statusCode) {
        $failures.Add("$Name returned HTTP $statusCode; expected $($ExpectedStatus -join ', ')")
      }
      return [pscustomobject]@{ StatusCode = $statusCode; Content = $content }
    } catch {
      if ($attempt -ge $RetryCount) {
        $failures.Add("$Name failed after $($attempt + 1) attempts: $($_.Exception.Message)")
        return $null
      }
      Start-Sleep -Seconds ([Math]::Min(5, [Math]::Max(1, $attempt + 1)))
    } finally {
      Remove-Item -LiteralPath $bodyPath -Force -ErrorAction SilentlyContinue
    }
  }
}

function Require-Dns([string]$Name) {
  try {
    $records = @(Resolve-DnsName -Name $Name -ErrorAction Stop | Where-Object { $_.IPAddress })
    if (-not $records) { throw 'no A or AAAA record returned' }
    Write-Host "DNS $Name -> $($records.IPAddress -join ', ')"
  } catch {
    $failures.Add("DNS $Name failed: $($_.Exception.Message)")
  }
}

function Test-CorsPreflight([string]$Name, [string]$Uri, [string]$Origin) {
  for ($attempt = 0; $attempt -le $RetryCount; $attempt++) {
    $headerPath = Join-Path ([System.IO.Path]::GetTempPath()) ("truhyre-cors-{0}.headers" -f ([guid]::NewGuid().ToString('N')))
    try {
      $statusText = & curl.exe --ipv4 --silent --show-error --location --max-time 20 --request OPTIONS --header "Origin: $Origin" --header 'Access-Control-Request-Method: GET' --header 'Access-Control-Request-Headers: Authorization,Content-Type' --dump-header $headerPath --output NUL --write-out '%{http_code}' $Uri 2>&1 | Out-String
      if ($LASTEXITCODE -ne 0) { throw ($(if ($statusText.Trim()) { $statusText.Trim() } else { "curl exited with code $LASTEXITCODE" })) }
      $statusCode = [int]$statusText.Trim()
      $allowOrigin = ((Get-Content -LiteralPath $headerPath -ErrorAction Stop | Where-Object { $_ -match '(?i)^access-control-allow-origin:' } | Select-Object -First 1) -replace '(?i)^access-control-allow-origin:\s*', '').Trim()
      Write-Host "CORS $statusCode $Origin -> $Uri (allow-origin: $allowOrigin; attempt $($attempt + 1), IPv4)"
      if ($statusCode -ne 200) {
        $failures.Add("$Name returned HTTP $statusCode; expected 200")
      }
      if ($allowOrigin -ne $Origin) {
        $failures.Add("$Name returned Access-Control-Allow-Origin '$allowOrigin'; expected '$Origin'")
      }
      return
    } catch {
      if ($attempt -ge $RetryCount) {
        $failures.Add("$Name failed after $($attempt + 1) attempts: $($_.Exception.Message)")
        return
      }
      Start-Sleep -Seconds ([Math]::Min(5, [Math]::Max(1, $attempt + 1)))
    } finally {
      Remove-Item -LiteralPath $headerPath -Force -ErrorAction SilentlyContinue
    }
  }
}

Require-Dns $InternalHost
Require-Dns $CareersHost
Require-Dns $OracleHost

$internal = Get-Http 'internal shell' "https://$InternalHost/" @(200)
$legacyHealth = Get-Http 'retired compatibility health' "https://$InternalHost/api/health" @(410)
$careers = Get-Http 'careers shell' "https://$CareersHost/" @(200)
# The old Vercel compatibility API is deliberately retired. Keep this check so
# a future deployment cannot silently resurrect the public legacy surface.
$legacyCareers = Get-Http 'retired compatibility careers data' "https://$InternalHost/api/careers" @(410)
$legacyData = Get-Http 'retired compatibility data' "https://$InternalHost/api/data" @(410)
# Protected internal data must fail closed at the Oracle authority, not at the
# retired Vercel compatibility shell.
$protected = Get-Http 'protected Oracle candidate search' "https://$OracleHost/api/v1/candidates/search?limit=1" @(401)

if ($CheckOracle) {
  $oracleHealth = Get-Http 'Oracle provider health' "https://$OracleHost/api/health" @(200)
  if ($oracleHealth -and $oracleHealth.Content) {
    try {
      $healthJson = $oracleHealth.Content | ConvertFrom-Json
      if ($healthJson.provider -ne 'oracle') {
        $failures.Add("Oracle provider health did not identify Oracle (got '$($healthJson.provider)')")
      }
      Write-Host "Oracle provider: $($healthJson.provider)"
    } catch {
      $failures.Add("Oracle provider health was not valid JSON: $($_.Exception.Message)")
    }
  }

  $readyStatuses = if ($AllowResumeCapacityGate) { @(200, 503) } else { @(200) }
  $oracle = Get-Http 'Oracle readiness' "https://$OracleHost/ready" $readyStatuses
  if ($oracle -and $oracle.Content) {
    try {
      $oracleJson = $oracle.Content | ConvertFrom-Json
      $oracleReady = ($oracleJson.ready -eq $true) -or ($oracleJson.status -eq 'ready')
      $capacityGateOnly = $AllowResumeCapacityGate -and
        $oracle.StatusCode -eq 503 -and
        $oracleJson.status -eq 'not_ready' -and
        $oracleJson.checks.database -eq 'ok' -and
        $oracleJson.checks.migrations -eq 'ok' -and
        $oracleJson.checks.redis -eq 'ok' -and
        $oracleJson.checks.resume_storage -eq 'ok' -and
        $oracleJson.checks.resume_storage_capacity -eq 'unavailable'
      if ($capacityGateOnly) {
        Write-Host 'Oracle readiness is capacity-gated only: resume_storage_capacity is unavailable.' -ForegroundColor Yellow
      } elseif (-not $oracleReady) {
        $failures.Add('Oracle readiness endpoint did not report status=ready or ready=true')
      }
    } catch {
      $failures.Add("Oracle readiness was not valid JSON: $($_.Exception.Message)")
    }
  }

  $oracleCareerRoles = Get-Http 'Oracle public careers data' "https://$OracleHost/api/careers" @(200)
  if ($oracleCareerRoles -and $oracleCareerRoles.Content) {
    try {
      $oracleRolesJson = $oracleCareerRoles.Content | ConvertFrom-Json
      if ($null -eq $oracleRolesJson.roles -or @($oracleRolesJson.roles).Count -eq 0) {
        $failures.Add('Oracle public careers response did not contain any roles')
      }
      Write-Host "Oracle public career roles returned: $(@($oracleRolesJson.roles).Count)"
    } catch {
      $failures.Add("Oracle public careers response was not valid JSON: $($_.Exception.Message)")
    }
  }

  Test-CorsPreflight 'internal CORS preflight' "https://$OracleHost/api/v1/presence" "https://$InternalHost"
  Test-CorsPreflight 'careers CORS preflight' "https://$OracleHost/api/v1/presence" "https://$CareersHost"
}

if ($failures.Count) {
  $failures | ForEach-Object { Write-Host "FAIL: $_" -ForegroundColor Red }
  exit 1
}

Write-Host 'Hosted continuity preflight passed.' -ForegroundColor Green
