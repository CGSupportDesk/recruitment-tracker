param(
    [string]$ApiBaseUrl = 'https://api.theclosinggap.net',
    [string]$AdminUsername = $(if ($env:TRUHYRE_QA_ADMIN_USERNAME) { $env:TRUHYRE_QA_ADMIN_USERNAME } else { 'admin' }),
    [string]$AdminPassword = $env:TRUHYRE_QA_ADMIN_PASSWORD,
    [string]$LeadUsername = $(if ($env:TRUHYRE_QA_LEAD_USERNAME) { $env:TRUHYRE_QA_LEAD_USERNAME } else { 'sach' }),
    [string]$LeadPassword = $env:TRUHYRE_QA_LEAD_PASSWORD,
    [string]$ExecutiveUsername = $(if ($env:TRUHYRE_QA_EXECUTIVE_USERNAME) { $env:TRUHYRE_QA_EXECUTIVE_USERNAME } else { 'kris' }),
    [string]$ExecutivePassword = $env:TRUHYRE_QA_EXECUTIVE_PASSWORD,
    [int]$TimeoutSeconds = 20
)

$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($AdminPassword) -or [string]::IsNullOrWhiteSpace($LeadPassword) -or [string]::IsNullOrWhiteSpace($ExecutivePassword)) {
    throw 'Set TRUHYRE_QA_ADMIN_PASSWORD, TRUHYRE_QA_LEAD_PASSWORD and TRUHYRE_QA_EXECUTIVE_PASSWORD before running this verifier.'
}

function Get-ApiJson([string]$Path, [hashtable]$Headers = @{}) {
    Invoke-RestMethod -Uri "$ApiBaseUrl$Path" -Headers $Headers -TimeoutSec $TimeoutSeconds
}

function Invoke-WebRequestAllowError([string]$Uri) {
    try {
        return Invoke-WebRequest -Uri $Uri -TimeoutSec $TimeoutSeconds -UseBasicParsing
    } catch {
        $response = $_.Exception.Response
        if ($null -eq $response) { throw }

        $content = if (-not [string]::IsNullOrWhiteSpace($_.ErrorDetails.Message)) { $_.ErrorDetails.Message } else { '' }
        if ([string]::IsNullOrWhiteSpace($content) -and $response.PSObject.Properties.Name -contains 'Content' -and $null -ne $response.Content) {
            if ($response.Content -is [string]) {
                $content = $response.Content
            } elseif ($response.Content.PSObject.Methods.Name -contains 'ReadAsStringAsync') {
                $content = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
            }
        } elseif ([string]::IsNullOrWhiteSpace($content) -and $response.PSObject.Methods.Name -contains 'GetResponseStream') {
            $stream = $response.GetResponseStream()
            $reader = New-Object System.IO.StreamReader($stream)
            try { $content = $reader.ReadToEnd() } finally { $reader.Dispose(); $stream.Dispose() }
        }

        return [pscustomobject]@{ StatusCode = [int]$response.StatusCode; Content = $content }
    }
}

function Assert-Array($Value, [string]$Name) {
    if ($null -eq $Value -or $Value -is [string] -or $Value -isnot [System.Collections.IEnumerable]) {
        throw "Expected $Name to be an array."
    }
}

function Assert-Property($Value, [string]$Name) {
    if ($null -eq $Value.PSObject.Properties[$Name]) { throw "Expected response property '$Name'." }
}

$health = Get-ApiJson '/api/health'
if ($health.provider -ne 'oracle' -or $health.configured -ne $true) { throw 'Oracle health contract failed.' }
$readyResponse = Invoke-WebRequestAllowError "$ApiBaseUrl/ready"
$ready = $readyResponse.Content | ConvertFrom-Json
$capacityGateOnly = [int]$readyResponse.StatusCode -eq 503 -and
    $ready.status -eq 'not_ready' -and
    $ready.checks.database -eq 'ok' -and
    $ready.checks.migrations -eq 'ok' -and
    $ready.checks.redis -eq 'ok' -and
    $ready.checks.resume_storage -eq 'ok' -and
    $ready.checks.resume_storage_capacity -eq 'unavailable'
if ($capacityGateOnly) {
    Write-Output 'Readiness contract accepted with the documented resume-capacity gate.'
} elseif ([int]$readyResponse.StatusCode -ne 200 -or $ready.status -ne 'ready') {
    throw 'Readiness contract failed.'
} else {
    foreach ($check in @('database', 'migrations', 'redis', 'resume_storage', 'resume_storage_capacity')) {
        if ($ready.checks.$check -ne 'ok') { throw "Readiness check '$check' is not ok." }
    }
}

$users = @(
    @{ name = 'Admin'; username = $AdminUsername; password = $AdminPassword; role = 'admin' },
    @{ name = 'HR Lead'; username = $LeadUsername; password = $LeadPassword; role = 'hr_lead' },
    @{ name = 'HR Executive'; username = $ExecutiveUsername; password = $ExecutivePassword; role = 'hr_executive' }
)

$checks = 2
foreach ($user in $users) {
    $body = @{ username = $user.username; password = $user.password } | ConvertTo-Json
    $session = Invoke-RestMethod -Uri "$ApiBaseUrl/api/auth/login" -Method Post -ContentType 'application/json' -Body $body -TimeoutSec $TimeoutSeconds
    if ([string]::IsNullOrWhiteSpace($session.token) -or $session.profile.role -ne $user.role) { throw "$($user.name) authentication contract failed." }
    $headers = @{ Authorization = "Bearer $($session.token)" }

    $me = Get-ApiJson '/api/auth/me' $headers
    if ($me.profile.username -ne $user.username.ToLowerInvariant() -or $me.profile.role -ne $user.role) { throw "$($user.name) profile contract failed." }
    $data = Get-ApiJson '/api/v1/recruitment-data' $headers
    foreach ($property in @('clients', 'roles', 'candidates')) { Assert-Property $data $property; Assert-Array $data.$property "recruitment-data.$property" }

    $search = Get-ApiJson '/api/v1/candidates/search?page=1&page_size=1' $headers
    foreach ($property in @('items', 'page', 'page_size')) { Assert-Property $search $property }
    Assert-Array $search.items 'candidate-search.items'

    $applications = Get-ApiJson '/api/v1/applications?page=1&page_size=1' $headers
    foreach ($property in @('applications', 'page', 'page_size')) { Assert-Property $applications $property }
    Assert-Array $applications.applications 'applications.applications'

    $tasks = Get-ApiJson '/api/v1/tasks?limit=1' $headers
    Assert-Array $tasks 'tasks'

    $chat = Get-ApiJson '/api/v1/chat?limit=1' $headers
    foreach ($property in @('messages', 'unread_count')) { Assert-Property $chat $property }
    Assert-Array $chat.messages 'chat.messages'

    $notifications = Get-ApiJson '/api/v1/notifications?limit=1' $headers
    foreach ($property in @('notifications', 'count')) { Assert-Property $notifications $property }
    Assert-Array $notifications.notifications 'notifications.notifications'

    $commandCentre = Get-ApiJson '/api/v1/command-centre' $headers
    foreach ($property in @('performance', 'tasks', 'scheduled_interviews')) { Assert-Property $commandCentre $property }
    Assert-Array $commandCentre.tasks 'command-centre.tasks'
    Assert-Array $commandCentre.scheduled_interviews 'command-centre.scheduled_interviews'

    $attendancePath = if ($user.role -eq 'hr_executive') { '/api/v1/attendance/self?year=2027&month=1' } else { '/api/v1/attendance/review?year=2027&month=1' }
    $attendance = Get-ApiJson $attendancePath $headers
    if ($user.role -eq 'hr_executive') {
        Assert-Property $attendance 'attendance'
        Assert-Array $attendance.attendance 'attendance.attendance'
    } else {
        foreach ($property in @('members', 'attendance')) { Assert-Property $attendance $property; Assert-Array $attendance.$property "attendance.$property" }
    }
    $checks += 10

    if ($user.role -eq 'admin' -or $user.role -eq 'hr_lead') {
        $reports = Get-ApiJson '/api/v1/reports/productivity' $headers
        Assert-Property $reports 'rows'
        Assert-Array $reports.rows 'reports.rows'
        $checks += 1
    }
    if ($user.role -eq 'hr_lead') {
        $team = Get-ApiJson '/api/v1/team-command-centre' $headers
        foreach ($property in @('tasks', 'workload')) { Assert-Property $team $property }
        Assert-Array $team.tasks 'team-command-centre.tasks'
        $checks += 1
    }
}

Write-Output "Live Oracle API contract verification passed ($checks contract checks across health, readiness and three roles)."
