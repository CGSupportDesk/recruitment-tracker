param(
  [string]$InternalHost = 'truhyre.theclosinggap.net',
  [string]$CareersHost = 'careers.theclosinggap.net',
  [string]$OracleHost = 'api.theclosinggap.net',
  [switch]$CheckOracle
)

$ErrorActionPreference = 'Stop'
$failures = [System.Collections.Generic.List[string]]::new()

function Get-Http([string]$Name, [string]$Uri, [int[]]$ExpectedStatus) {
  $client = New-Object System.Net.Http.HttpClient
  $client.Timeout = [TimeSpan]::FromSeconds(20)
  try {
    $response = $client.GetAsync($Uri).GetAwaiter().GetResult()
    $content = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
    $statusCode = [int]$response.StatusCode
    Write-Host "HTTP $statusCode $Uri"
    if ($ExpectedStatus -notcontains $statusCode) {
      $failures.Add("$Name returned HTTP $statusCode; expected $($ExpectedStatus -join ', ')")
    }
    return [pscustomobject]@{ StatusCode = $statusCode; Content = $content }
  } catch {
    $failures.Add("$Name failed: $($_.Exception.Message)")
    return $null
  } finally {
    $client.Dispose()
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

Require-Dns $InternalHost
Require-Dns $CareersHost
Require-Dns $OracleHost

$internal = Get-Http 'internal shell' "https://$InternalHost/" @(200)
$health = Get-Http 'continuity health' "https://$InternalHost/api/health" @(200)
$careers = Get-Http 'careers shell' "https://$CareersHost/" @(200)
$careerRoles = Get-Http 'public careers data' "https://$InternalHost/api/careers" @(200)
$protected = Get-Http 'protected data boundary' "https://$InternalHost/api/data" @(401)

if ($health -and $health.Content) {
  try {
    $healthJson = $health.Content | ConvertFrom-Json
    if ($healthJson.configured -ne $true) {
      $failures.Add('Continuity health did not report configured=true')
    }
    if ($healthJson.legacy -ne $true) {
      $failures.Add('Continuity health did not explicitly identify the compatibility API as legacy=true')
    }
    if ($healthJson.authoritative_provider -ne 'oracle') {
      $failures.Add("Continuity health did not identify Oracle as authoritative (got '$($healthJson.authoritative_provider)')")
    }
    if ($healthJson.authoritative_api_origin -ne 'https://api.theclosinggap.net') {
      $failures.Add("Continuity health reported an unexpected authoritative API origin ('$($healthJson.authoritative_api_origin)')")
    }
    Write-Host "Continuity provider: $($healthJson.provider)"
    Write-Host "Authoritative provider: $($healthJson.authoritative_provider)"
  } catch {
    $failures.Add("Continuity health was not valid JSON: $($_.Exception.Message)")
  }
}

if ($careerRoles -and $careerRoles.Content) {
  try {
    $rolesJson = $careerRoles.Content | ConvertFrom-Json
    if ($null -eq $rolesJson.roles) {
      $failures.Add('Public careers response did not contain a roles collection')
    }
    Write-Host "Public career roles returned: $(@($rolesJson.roles).Count)"
  } catch {
    $failures.Add("Public careers response was not valid JSON: $($_.Exception.Message)")
  }
}

if ($CheckOracle) {
  $oracle = Get-Http 'Oracle readiness' "https://$OracleHost/ready" @(200)
  if ($oracle -and $oracle.Content) {
    try {
      $oracleJson = $oracle.Content | ConvertFrom-Json
      $oracleReady = ($oracleJson.ready -eq $true) -or ($oracleJson.status -eq 'ready')
      if (-not $oracleReady) {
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
}

if ($failures.Count) {
  $failures | ForEach-Object { Write-Host "FAIL: $_" -ForegroundColor Red }
  exit 1
}

Write-Host 'Hosted continuity preflight passed.' -ForegroundColor Green
