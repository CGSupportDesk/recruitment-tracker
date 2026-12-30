param(
  [string]$ApiBaseUrl = 'https://api.theclosinggap.net',
  [string]$Origin = 'https://truhyre.theclosinggap.net',
  [int]$TimeoutSeconds = 20
)

$ErrorActionPreference = 'Stop'
$uri = "$($ApiBaseUrl.TrimEnd('/'))/api/v1/presence"
$headers = @{
  Origin = $Origin
  'Access-Control-Request-Method' = 'GET'
  'Access-Control-Request-Headers' = 'Authorization,Content-Type,Range'
}

try {
  $response = Invoke-WebRequest -Uri $uri -Method Options -Headers $headers -TimeoutSec $TimeoutSeconds
} catch {
  $status = $_.Exception.Response.StatusCode.value__
  throw "Oracle range-CORS preflight failed with HTTP $status. Expected HTTP 200 after the guarded backend rollout."
}

if ([int]$response.StatusCode -ne 200) {
  throw "Oracle range-CORS preflight returned HTTP $($response.StatusCode); expected HTTP 200."
}

$allowOrigin = [string]$response.Headers['Access-Control-Allow-Origin']
if ($allowOrigin -ne $Origin) {
  throw "Oracle range-CORS preflight returned Access-Control-Allow-Origin '$allowOrigin'; expected '$Origin'."
}

$allowHeaders = [string]$response.Headers['Access-Control-Allow-Headers']
if ($allowHeaders -notmatch '(?i)(^|,\s*)Range(\s*,|$)') {
  throw "Oracle range-CORS preflight did not allow the Range request header. Returned: $allowHeaders"
}

Write-Output "Oracle range-CORS preflight passed: HTTP 200, origin '$Origin', Range allowed."
