param(
    [string]$ApiBaseUrl = 'https://api.theclosinggap.net',
    [string]$AdminUsername = $(if ($env:TRUHYRE_QA_ADMIN_USERNAME) { $env:TRUHYRE_QA_ADMIN_USERNAME } else { 'admin' }),
    [string]$AdminPassword = $env:TRUHYRE_QA_ADMIN_PASSWORD,
    [int]$PageSize = 100,
    [int]$TimeoutSeconds = 20
)

$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($AdminPassword)) {
    throw 'Set TRUHYRE_QA_ADMIN_PASSWORD before running this audit.'
}
if ($PageSize -lt 1 -or $PageSize -gt 100) {
    throw 'PageSize must be between 1 and 100.'
}

$loginBody = @{ username = $AdminUsername; password = $AdminPassword } | ConvertTo-Json -Compress
$login = Invoke-RestMethod -Uri "$ApiBaseUrl/api/auth/login" -Method Post -ContentType 'application/json' -Body $loginBody -TimeoutSec $TimeoutSeconds
$headers = @{ Authorization = "Bearer $($login.token)" }
$records = [System.Collections.Generic.List[object]]::new()
$page = 1
do {
    $response = Invoke-RestMethod -Uri "$ApiBaseUrl/api/v1/candidates/search?page=$page&page_size=$PageSize" -Headers $headers -TimeoutSec $TimeoutSeconds
    foreach ($item in @($response.items)) { $records.Add($item) }
    $hasMore = [bool]$response.has_more
    $page++
} while ($hasMore)

$fields = @('full_name', 'email', 'phone', 'location', 'skills', 'experience_years', 'job_titles', 'previous_companies', 'education', 'certifications', 'keywords')
Write-Output "Resume field completeness: records=$($records.Count) pages=$($page - 1)"
foreach ($field in $fields) {
    $missing = @($records | Where-Object { [string]::IsNullOrWhiteSpace([string]$_.($field)) }).Count
    Write-Output "$field missing=$missing present=$($records.Count - $missing)"
}
$complete = @($records | Where-Object { $_.extraction_status -eq 'complete' }).Count
$review = @($records | Where-Object { $_.extraction_review_required }).Count
Write-Output "extraction_complete=$complete review_required=$review"
Write-Output 'Audit is read-only; missing resume facts are not inferred or fabricated.'
