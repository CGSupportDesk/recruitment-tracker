param(
  [string]$ApiHost = 'api.theclosinggap.net',
  [string]$CareersHost = 'careers.theclosinggap.net',
  [string]$InternalHost = 'truhyre.theclosinggap.net'
)

$ErrorActionPreference = 'Stop'
$failures = [System.Collections.Generic.List[string]]::new()

function Test-Endpoint([string]$Name, [string]$Uri, [switch]$RequireApiHealth) {
  try {
    $records = @(Resolve-DnsName -Name $Name -ErrorAction Stop | Where-Object { $_.IPAddress })
    if (-not $records) { throw 'no A or AAAA record returned' }
    Write-Host "DNS $Name -> $($records.IPAddress -join ', ')"
  } catch {
    $failures.Add("DNS $Name failed: $($_.Exception.Message)")
    return
  }

  $tcp = Test-NetConnection -ComputerName $Name -Port 443 -WarningAction SilentlyContinue
  if (-not $tcp.TcpTestSucceeded) {
    $failures.Add("HTTPS $Name:443 is not reachable")
    return
  }

  try {
    $response = Invoke-WebRequest -Uri $Uri -Method Get -TimeoutSec 15 -UseBasicParsing
    Write-Host "HTTPS $Uri -> $($response.StatusCode)"
    if ($RequireApiHealth -and $response.StatusCode -ne 200) {
      $failures.Add("API health returned HTTP $($response.StatusCode)")
    }
  } catch {
    $failures.Add("HTTPS $Uri failed: $($_.Exception.Message)")
  }
}

Test-Endpoint $ApiHost "https://$ApiHost/health" -RequireApiHealth
Test-Endpoint $CareersHost "https://$CareersHost/"
Test-Endpoint $InternalHost "https://$InternalHost/"

if ($failures.Count) {
  $failures | ForEach-Object { Write-Host "FAIL: $_" -ForegroundColor Red }
  exit 1
}

Write-Host 'Hosted endpoint preflight passed.'
