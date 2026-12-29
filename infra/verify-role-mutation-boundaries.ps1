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

# These requests intentionally use a non-existent UUID or an empty batch. They
# must not create, update or delete production data. Their purpose is to verify
# that role checks happen before an HR Executive can reach a restricted write.
$missingId = '00000000-0000-0000-0000-000000000000'
$attendance = @{ user_id = $missingId; attendance_date = '2026-12-28'; status = 'Present' } | ConvertTo-Json -Compress
$invalidAttendanceRecord = @{ user_id = $missingId; attendance_date = '2026-12-28'; status = 'Present' }
$invalidBatch = @{ records = @($invalidAttendanceRecord) } | ConvertTo-Json -Compress
$invalidApprovalRecord = @{ user_id = $missingId; attendance_date = '2026-12-28'; approval_status = 'approved' }
$invalidApprovalBatch = @{ records = @($invalidApprovalRecord) } | ConvertTo-Json -Compress
$assignment = @{ auto_assign = $false; assigned_to = $null } | ConvertTo-Json -Compress
$duplicateUser = @{ username = $AdminUsername.ToUpperInvariant(); full_name = 'Duplicate QA Probe'; password = 'qa-probe-password'; role = 'hr_executive' } | ConvertTo-Json -Compress

$checks = @(
    @{ Name = 'create attendance'; Method = 'Post'; Path = '/api/v1/attendance'; Body = $attendance; Admin = 400; Lead = 403; Executive = 403 },
    @{ Name = 'batch attendance'; Method = 'Post'; Path = '/api/v1/attendance/batch'; Body = $invalidBatch; Admin = 400; Lead = 403; Executive = 403 },
    @{ Name = 'approve attendance batch'; Method = 'Post'; Path = '/api/v1/attendance/approve-batch'; Body = $invalidApprovalBatch; Admin = 404; Lead = 404; Executive = 403 },
    @{ Name = 'assign application'; Method = 'Post'; Path = "/api/v1/applications/$missingId/assign"; Body = $assignment; Admin = 404; Lead = 404; Executive = 403 },
    @{ Name = 'update client'; Method = 'Patch'; Path = "/api/v1/clients/$missingId"; Body = '{}'; Admin = 404; Lead = 404; Executive = 403 },
    @{ Name = 'delete client'; Method = 'Delete'; Path = "/api/v1/clients/$missingId"; Body = $null; Admin = 404; Lead = 404; Executive = 403 },
    @{ Name = 'update role'; Method = 'Patch'; Path = "/api/v1/roles/$missingId"; Body = '{}'; Admin = 404; Lead = 404; Executive = 403 },
    @{ Name = 'delete role'; Method = 'Delete'; Path = "/api/v1/roles/$missingId"; Body = $null; Admin = 404; Lead = 404; Executive = 403 },
    @{ Name = 'role matching'; Method = 'Get'; Path = "/api/v1/roles/$missingId/matches"; Body = $null; Admin = 404; Lead = 404; Executive = 403 },
    @{ Name = 'delete missing user'; Method = 'Delete'; Path = "/api/users/$missingId"; Body = $null; Admin = 404; Lead = 403; Executive = 403 },
    @{ Name = 'create duplicate username'; Method = 'Post'; Path = '/api/users'; Body = $duplicateUser; Admin = 409; Lead = 403; Executive = 403 }
)

$users = @(
    @{ Name = 'Admin'; Key = 'Admin'; Username = $AdminUsername; Password = $AdminPassword },
    @{ Name = 'HR Lead'; Key = 'Lead'; Username = $LeadUsername; Password = $LeadPassword },
    @{ Name = 'HR Executive'; Key = 'Executive'; Username = $ExecutiveUsername; Password = $ExecutivePassword }
)

$failures = [System.Collections.Generic.List[string]]::new()
foreach ($user in $users) {
    $loginBody = @{ username = $user.Username; password = $user.Password } | ConvertTo-Json -Compress
    try {
        $login = Invoke-RestMethod -Uri "$ApiBaseUrl/api/auth/login" -Method Post -ContentType 'application/json' -Body $loginBody -TimeoutSec $TimeoutSeconds
    } catch {
        $failures.Add("$($user.Name) login failed: $($_.Exception.Message)")
        continue
    }

    $headers = @{ Authorization = "Bearer $($login.token)" }
    foreach ($check in $checks) {
        try {
            $request = @{
                Uri = "$ApiBaseUrl$($check.Path)"
                Method = $check.Method
                Headers = $headers
                UseBasicParsing = $true
                TimeoutSec = $TimeoutSeconds
                ErrorAction = 'Stop'
            }
            if ($null -ne $check.Body) {
                $request.ContentType = 'application/json'
                $request.Body = $check.Body
            }
            $response = Invoke-WebRequest @request
            $actual = [int]$response.StatusCode
        } catch {
            $actual = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode.value__ } else { 0 }
        }
        $expected = [int]$check[$user.Key]
        $result = if ($actual -eq $expected) { 'PASS' } else { 'FAIL' }
        Write-Output "$result [$($user.Name)] $($check.Name) expected=$expected actual=$actual"
        if ($actual -ne $expected) { $failures.Add("$($user.Name) $($check.Name): expected $expected, got $actual") }
    }

    # An Admin must not be able to delete the account currently used for this
    # session. Non-admins must still be denied before the self-delete guard.
    $currentDeletePath = "/api/users/$($login.profile.id)"
    try {
        $response = Invoke-WebRequest -Uri "$ApiBaseUrl$currentDeletePath" -Method Delete -Headers $headers -UseBasicParsing -TimeoutSec $TimeoutSeconds -ErrorAction Stop
        $actual = [int]$response.StatusCode
    } catch {
        $actual = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode.value__ } else { 0 }
    }
    $expected = if ($user.Key -eq 'Admin') { 400 } else { 403 }
    $result = if ($actual -eq $expected) { 'PASS' } else { 'FAIL' }
    Write-Output "$result [$($user.Name)] delete current user expected=$expected actual=$actual"
    if ($actual -ne $expected) { $failures.Add("$($user.Name) delete current user: expected $expected, got $actual") }
}

if ($failures.Count -gt 0) {
    throw ("Role mutation boundary verification failed:`n" + ($failures -join "`n"))
}

Write-Output 'Role mutation boundary verification passed.'
