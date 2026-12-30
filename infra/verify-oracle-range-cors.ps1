param(
  [string]$ApiBaseUrl = 'https://api.theclosinggap.net',
  [string]$Origin = 'https://truhyre.theclosinggap.net',
  [int]$TimeoutSeconds = 20
)

$ErrorActionPreference = 'Stop'
$null = Add-Type -AssemblyName System.Net.Http
$uri = "$($ApiBaseUrl.TrimEnd('/'))/api/v1/presence"
$headers = @{
  Origin = $Origin
  'Access-Control-Request-Method' = 'GET'
  'Access-Control-Request-Headers' = 'Authorization,Content-Type,Range'
}

try {
  # Use HttpClient instead of Invoke-WebRequest here. Windows PowerShell can
  # throw a WebException for an OPTIONS response while exposing no status code,
  # which made a healthy 200 preflight appear as an empty-status failure.
  $client = [System.Net.Http.HttpClient]::new()
  $client.Timeout = [TimeSpan]::FromSeconds($TimeoutSeconds)
  $request = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Options, $uri)
  foreach ($header in $headers.GetEnumerator()) {
    [void]$request.Headers.TryAddWithoutValidation($header.Key, [string]$header.Value)
  }
  $response = $client.SendAsync($request).GetAwaiter().GetResult()
} catch {
  throw "Oracle range-CORS preflight failed: $($_.Exception.Message)"
} finally {
  if ($request) { $request.Dispose() }
  if ($client) { $client.Dispose() }
}

if ([int]$response.StatusCode -ne 200) {
  throw "Oracle range-CORS preflight returned HTTP $([int]$response.StatusCode); expected HTTP 200."
}

$allowOrigin = [string]($response.Headers.GetValues('Access-Control-Allow-Origin') -join ',')
if ($allowOrigin -ne $Origin) {
  throw "Oracle range-CORS preflight returned Access-Control-Allow-Origin '$allowOrigin'; expected '$Origin'."
}

$allowHeaders = [string]($response.Headers.GetValues('Access-Control-Allow-Headers') -join ',')
if ($allowHeaders -notmatch '(?i)(^|,\s*)Range(\s*,|$)') {
  throw "Oracle range-CORS preflight did not allow the Range request header. Returned: $allowHeaders"
}

Write-Output "Oracle range-CORS preflight passed: HTTP 200, origin '$Origin', Range allowed."
