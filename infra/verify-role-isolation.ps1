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

$checks = @(
    @{ Path = '/api/auth/me'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/users'; Admin = 200; Lead = 403; Executive = 403 },
    @{ Path = '/api/v1/audit-events?limit=1'; Admin = 200; Lead = 403; Executive = 403 },
    @{ Path = '/api/v1/retention/audit'; Admin = 200; Lead = 403; Executive = 403 },
    @{ Path = '/api/v1/attendance/review?year=2026&month=12'; Admin = 200; Lead = 200; Executive = 403 },
    @{ Path = '/api/v1/candidates/search?page=1&page_size=1'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/v1/presence'; Admin = 200; Lead = 403; Executive = 403 },
    @{ Path = '/api/v1/clients'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/v1/roles'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/v1/applications?page=1&page_size=1'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/v1/client-submissions?page=1&page_size=1'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/v1/placements?page=1&page_size=1'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/v1/tasks?limit=1'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/v1/communications?limit=1'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/v1/notifications?limit=1'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/v1/chat?limit=1'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/v1/command-centre'; Admin = 200; Lead = 200; Executive = 200 },
    @{ Path = '/api/v1/team-command-centre'; Admin = 200; Lead = 200; Executive = 403 },
    @{ Path = '/api/v1/reports/productivity'; Admin = 200; Lead = 200; Executive = 403 }
)

$users = @(
    @{ Name = 'Admin'; Key = 'Admin'; Username = $AdminUsername; Password = $AdminPassword },
    @{ Name = 'HR Lead'; Key = 'Lead'; Username = $LeadUsername; Password = $LeadPassword },
    @{ Name = 'HR Executive'; Key = 'Executive'; Username = $ExecutiveUsername; Password = $ExecutivePassword }
)

$failures = [System.Collections.Generic.List[string]]::new()
foreach ($user in $users) {
    $loginBody = @{ username = $user.Username; password = $user.Password } | ConvertTo-Json
    try {
        $login = Invoke-RestMethod -Uri "$ApiBaseUrl/api/auth/login" -Method Post -ContentType 'application/json' -Body $loginBody -TimeoutSec $TimeoutSeconds
    } catch {
        $failures.Add("$($user.Name) login failed: $($_.Exception.Message)")
        continue
    }

    $headers = @{ Authorization = "Bearer $($login.token)" }
    foreach ($check in $checks) {
        try {
            $response = Invoke-WebRequest -Uri "$ApiBaseUrl$($check.Path)" -Headers $headers -UseBasicParsing -TimeoutSec $TimeoutSeconds -ErrorAction Stop
            $actual = [int]$response.StatusCode
        } catch {
            $actual = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode.value__ } else { 0 }
        }
        $expected = [int]$check[$user.Key]
        $result = if ($actual -eq $expected) { 'PASS' } else { 'FAIL' }
        Write-Output "$result [$($user.Name)] $($check.Path) expected=$expected actual=$actual"
        if ($actual -ne $expected) { $failures.Add("$($user.Name) $($check.Path): expected $expected, got $actual") }
    }
}

if ($failures.Count -gt 0) {
    throw ("Role isolation verification failed:`n" + ($failures -join "`n"))
}

Write-Output 'Role isolation verification passed.'
