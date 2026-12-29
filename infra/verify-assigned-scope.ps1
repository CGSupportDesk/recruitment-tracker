param(
    [string]$ApiBaseUrl = 'https://api.theclosinggap.net',
    [string]$ExecutiveUsername = $(if ($env:TRUHYRE_QA_EXECUTIVE_USERNAME) { $env:TRUHYRE_QA_EXECUTIVE_USERNAME } else { 'kris' }),
    [string]$ExecutivePassword = $env:TRUHYRE_QA_EXECUTIVE_PASSWORD,
    [switch]$RequirePopulatedScope,
    [int]$TimeoutSeconds = 20
)

$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($ExecutivePassword)) {
    throw 'Set TRUHYRE_QA_EXECUTIVE_PASSWORD before running this verifier.'
}

function Get-Items([object]$Response, [string]$Property) {
    if ($null -ne $Response -and $null -ne $Response.PSObject.Properties[$Property]) {
        return @($Response.$Property)
    }
    return @($Response)
}

function Get-Json([string]$Path, [hashtable]$Headers) {
    return Invoke-RestMethod -Uri "$ApiBaseUrl$Path" -Headers $Headers -TimeoutSec $TimeoutSeconds
}

$loginBody = @{ username = $ExecutiveUsername; password = $ExecutivePassword } | ConvertTo-Json -Compress
$login = Invoke-RestMethod -Uri "$ApiBaseUrl/api/auth/login" -Method Post -ContentType 'application/json' -Body $loginBody -TimeoutSec $TimeoutSeconds
$headers = @{ Authorization = "Bearer $($login.token)" }
$userId = [string]$login.profile.id

# Every read is scoped to the authenticated executive. No mutation endpoint is
# called, and the verifier only compares relationships returned by the API.
$candidatesResponse = Get-Json '/api/v1/candidates/search?page=1&page_size=100' $headers
$applications = Get-Items (Get-Json '/api/v1/applications?page=1&page_size=100' $headers) 'applications'
$tasks = Get-Items (Get-Json '/api/v1/tasks?limit=500' $headers) 'tasks'
$roles = Get-Items (Get-Json '/api/v1/roles?limit=500' $headers) 'roles'
$clients = Get-Items (Get-Json '/api/v1/clients' $headers) 'clients'
$submissions = Get-Items (Get-Json '/api/v1/client-submissions?page=1&page_size=100' $headers) 'submissions'
$placements = Get-Items (Get-Json '/api/v1/placements?page=1&page_size=100' $headers) 'placements'
$candidateCount = @(Get-Items $candidatesResponse 'items').Count

$applicationCandidateIds = @($applications | Where-Object { $_.candidate_id } | ForEach-Object { [string]$_.candidate_id } | Sort-Object -Unique)
$applicationRoleIds = @($applications | Where-Object { $_.role_id } | ForEach-Object { [string]$_.role_id } | Sort-Object -Unique)
$roleClientIds = @($roles | Where-Object { $_.client_id } | ForEach-Object { [string]$_.client_id } | Sort-Object -Unique)

$violations = [System.Collections.Generic.List[string]]::new()
if (@($applications | Where-Object { [string]$_.assigned_to -ne $userId }).Count -gt 0) { $violations.Add('Executive can see an application not assigned to the authenticated executive.') }
if (@($tasks | Where-Object { [string]$_.assignee_id -ne $userId }).Count -gt 0) { $violations.Add('Executive can see a task not assigned to the authenticated executive.') }
if (@($roles | Where-Object { $applicationRoleIds -notcontains [string]$_.id }).Count -gt 0) { $violations.Add('Executive can see a role without an assigned application.') }
if (@($clients | Where-Object { $roleClientIds -notcontains [string]$_.id }).Count -gt 0) { $violations.Add('Executive can see a client without an assigned role context.') }
if (@($submissions | Where-Object { $applicationCandidateIds -notcontains [string]$_.candidate_id -or $applicationRoleIds -notcontains [string]$_.role_id }).Count -gt 0) { $violations.Add('Executive can see a client submission outside assigned candidate/role context.') }
if (@($placements | Where-Object { $applicationCandidateIds -notcontains [string]$_.candidate_id -or $applicationRoleIds -notcontains [string]$_.role_id }).Count -gt 0) { $violations.Add('Executive can see a placement outside assigned candidate/role context.') }

Write-Output "Executive $ExecutiveUsername scoped counts: candidates=$candidateCount applications=$(@($applications).Count) tasks=$(@($tasks).Count) roles=$(@($roles).Count) clients=$(@($clients).Count) submissions=$(@($submissions).Count) placements=$(@($placements).Count)"
if (@($applications).Count -eq 0 -and @($tasks).Count -eq 0) {
    $message = 'No assigned applications or recruiter tasks were returned; scope relationships were not exercised against populated executive work.'
    if ($RequirePopulatedScope) {
        throw $message
    }
    Write-Warning $message
}
if ($violations.Count -gt 0) {
    throw ("Assigned-record scope verification failed:`n" + ($violations -join "`n"))
}

Write-Output 'Assigned-record scope verification passed.'
