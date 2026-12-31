import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, appendQuery, approveAttendanceBatch, deleteUser, fetchAttendanceReview, fetchAuditEvents, fetchChat, fetchCommandCentre, fetchNotifications, fetchOracleApplication, fetchOracleApplications, fetchOracleClientSubmissions, fetchOracleCommunications, fetchOraclePlacements, fetchRetentionAudit, fetchResumePreview, fetchSelfAttendance, getCurrentProfile, getResumePreviewUrl, login, markChatRead, reprocessOracleReviewBatch, requestAIAssist, resolveApiRouting, resolveStaffUserPath, retryOracleResume, saveSelfAttendance, searchOracleCandidates, sendChatMessage, sendPresenceHeartbeat, submitCareerApplication, updateUser, updateUserPassword, uploadResume, validateAttendanceApprovalBatch, validateBulkResumeCount, MAX_ATTENDANCE_APPROVAL_BATCH, MAX_BULK_RESUME_COUNT } from './apiClient';

describe('apiClient', () => {
  it('uses the self-service attendance and approval contracts', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ attendance: [], members: [], saved: 1 }) });
    vi.stubGlobal('fetch', fetchMock);

    await fetchSelfAttendance(2027, 1);
    await saveSelfAttendance({ attendance_date: '2027-01-02', status: 'Leave', remark: 'Medical leave' });
    await fetchAttendanceReview(2027, 1);
    await approveAttendanceBatch([{ user_id: 'user-1', attendance_date: '2027-01-02', approval_status: 'approved', approval_remark: null }]);

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/v1/attendance/self?year=2027&month=1',
      '/api/v1/attendance/self',
      '/api/v1/attendance/review?year=2027&month=1',
      '/api/v1/attendance/approve-batch',
    ]);
    expect(JSON.parse(String((fetchMock.mock.calls[1][1] as RequestInit).body))).toEqual({ attendance_date: '2027-01-02', status: 'Leave', remark: 'Medical leave' });
  });
  it('keeps the Oracle bulk-resume limit aligned with the backend contract', () => {
    expect(MAX_BULK_RESUME_COUNT).toBe(25);
    expect(validateBulkResumeCount(25)).toBeNull();
    expect(validateBulkResumeCount(26)).toBe('Select no more than 25 resumes per batch.');
  });

  it('validates attendance approval batches before making a request', async () => {
    const record = { user_id: 'user-1', attendance_date: '2027-01-02', approval_status: 'approved' as const };
    expect(MAX_ATTENDANCE_APPROVAL_BATCH).toBe(500);
    expect(validateAttendanceApprovalBatch([])).toBe('Select at least one attendance submission.');
    expect(validateAttendanceApprovalBatch([record, record])).toBe('Each team member and date can appear only once in an approval batch.');
    expect(validateAttendanceApprovalBatch(Array.from({ length: 501 }, (_, index) => ({ ...record, attendance_date: `2027-01-${String((index % 28) + 1).padStart(2, '0')}`, user_id: `user-${index}` })))).toBe('Approve no more than 500 submissions at once.');
    await expect(approveAttendanceBatch([])).rejects.toThrow('Select at least one attendance submission.');
  });

  it('uses the correct separator for Oracle and legacy query paths', () => {
    const query = new URLSearchParams({ page: '2', page_size: '50' });

    expect(appendQuery('/api/v1/applications', query)).toBe('/api/v1/applications?page=2&page_size=50');
    expect(appendQuery('/api/data?resource=applications', query)).toBe('/api/data?resource=applications&page=2&page_size=50');
  });

  it('keeps Vercel-hosted production aliases on the Oracle API', () => {
    expect(resolveApiRouting('recruitment-tracker-cg.vercel.app', '').apiBaseUrl).toBe('https://api.theclosinggap.net');
    expect(resolveApiRouting('recruitment-tracker-cg.vercel.app', '').usesOracleApi).toBe(true);
  });

  it('bounds the review reprocessing batch and uses the legacy-compatible route', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ requested: 100, queued: 100, skipped: 0, enqueue_failures: 0 }) });
    vi.stubGlobal('fetch', fetchMock);

    await reprocessOracleReviewBatch(500);

    expect(fetchMock.mock.calls[0][0]).toBe('/api/data?resource=resume-reprocess-review&limit=100');
  });

  it('rejects an HTML SPA fallback returned for an API request', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => null });
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/api/v1/command-centre')).rejects.toThrow('invalid response');
  });

  it('preserves chat retry timing when the API rate limiter rejects a message', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      headers: new Headers({ 'Retry-After': '23' }),
      json: async () => ({ detail: 'Too many team chat messages from this source. Please try again later.' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(sendChatMessage('Hello team')).rejects.toThrow('Please retry in 23 seconds.');
  });

  it('fails clearly when a read request exceeds the client timeout', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
    }));
    vi.stubGlobal('fetch', fetchMock);

    const pending = apiFetch('/api/v1/command-centre').then(
      () => ({ ok: true as const }),
      (error: unknown) => ({ ok: false as const, error }),
    );
    await vi.advanceTimersByTimeAsync(20_000);

    await expect(pending).resolves.toMatchObject({
      ok: false,
      error: expect.objectContaining({ message: 'The recruitment API timed out. Please retry in a moment.' }),
    });
    vi.useRealTimers();
  });

  it('supports a shorter timeout for startup health checks', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
    }));
    vi.stubGlobal('fetch', fetchMock);

    const pending = apiFetch('/health', {}, 8_000).then(
      () => ({ ok: true as const }),
      (error: unknown) => ({ ok: false as const, error }),
    );
    await vi.advanceTimersByTimeAsync(7_999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);

    await expect(pending).resolves.toMatchObject({ ok: false, error: expect.objectContaining({ message: 'The recruitment API timed out. Please retry in a moment.' }) });
    vi.useRealTimers();
  });
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('routes approved hosted portals to Oracle and leaves localhost configurable', () => {
    expect(resolveApiRouting('truhyre.theclosinggap.net', '').apiBaseUrl).toBe('https://api.theclosinggap.net');
    expect(resolveApiRouting('truhyre.theclosinggap.net', '').usesOracleApi).toBe(true);
    expect(resolveApiRouting('careers.theclosinggap.net', '').apiBaseUrl).toBe('https://api.theclosinggap.net');
    expect(resolveApiRouting('careers.theclosinggap.net', '').usesOracleApi).toBe(true);
    expect(resolveApiRouting('truhyre.theclosinggap.net', 'https://wrong-api.example.test').apiBaseUrl).toBe('https://api.theclosinggap.net');
    expect(resolveApiRouting('truhyre.theclosinggap.net', 'https://wrong-api.example.test').usesOracleApi).toBe(true);
    expect(resolveApiRouting('careers.theclosinggap.net', 'https://wrong-api.example.test').apiBaseUrl).toBe('https://api.theclosinggap.net');
    expect(resolveApiRouting('careers.theclosinggap.net', 'https://wrong-api.example.test').usesOracleApi).toBe(true);
    expect(resolveApiRouting('localhost', '').usesOracleApi).toBe(false);
    expect(resolveApiRouting('localhost', 'https://staging-api.example.test/').apiBaseUrl).toBe('https://staging-api.example.test');
  });

  it('adds the stored bearer token and returns JSON responses', async () => {
    sessionStorage.setItem('truhyre-session-token', 'session-token');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'ok' }) });
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch<{ status: string }>('/api/health')).resolves.toEqual({ status: 'ok' });
    expect(fetchMock).toHaveBeenCalledWith('/api/health', expect.objectContaining({ headers: expect.any(Headers) }));
    const requestHeaders = fetchMock.mock.calls[0][1].headers as Headers;
    expect(requestHeaders.get('Authorization')).toBe('Bearer session-token');
  });

  it('does not authenticate from persistent localStorage', async () => {
    localStorage.setItem('truhyre-session-token', 'persistent-token');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'ok' }) });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/api/health');

    const requestHeaders = fetchMock.mock.calls[0][1].headers as Headers;
    expect(requestHeaders.get('Authorization')).toBeNull();
  });

  it('surfaces FastAPI validation details as a useful error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ detail: [{ msg: 'Username is required.' }, { msg: 'Password is required.' }] }),
    }));

    await expect(apiFetch('/api/auth/login', { method: 'POST' })).rejects.toThrow('Username is required. Password is required.');
  });

  it('clears an expired session and emits a session-expired event on 401', async () => {
    sessionStorage.setItem('truhyre-session-token', 'expired-token');
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({ detail: 'Invalid or expired session.' }) });
    const listener = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    window.addEventListener('truhyre-session-expired', listener);

    await expect(apiFetch('/api/v1/candidates/search')).rejects.toThrow('Invalid or expired session.');

    expect(sessionStorage.getItem('truhyre-session-token')).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener('truhyre-session-expired', listener);
  });

  it('applies expired-session recovery to protected PDF previews', async () => {
    sessionStorage.setItem('truhyre-session-token', 'expired-token');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ detail: 'Invalid or expired session.' }),
    }));
    const listener = vi.fn();
    window.addEventListener('truhyre-session-expired', listener);

    await expect(fetchResumePreview('resume-1')).rejects.toThrow('Invalid or expired session.');

    expect(sessionStorage.getItem('truhyre-session-token')).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener('truhyre-session-expired', listener);
  });

  it('builds the protected PDF preview URL for PDF.js range loading', () => {
    expect(getResumePreviewUrl('resume 1')).toBe('/api/v1/resumes/resume%201/content');
  });

  it('passes the bounded communication history limit to the API', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    vi.stubGlobal('fetch', fetchMock);

    await fetchOracleCommunications({ limit: 100, offset: 200, client_id: 'client-1' });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/data?resource=communications&client_id=client-1&limit=100&offset=200');
  });

  it('loads one Oracle application without downloading the entire queue', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ application: { id: 'application-1' } }) });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchOracleApplication('application 1')).resolves.toMatchObject({ application: { id: 'application-1' } });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/applications/application%201');
  });

  it('passes optional application queue pagination parameters', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ applications: [], total: 12, page: 2, page_size: 7 }) });
    vi.stubGlobal('fetch', fetchMock);

    await fetchOracleApplications('New', { page: 2, page_size: 7 });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/data?resource=applications&status=New&page=2&page_size=7');
  });

  it('passes a global application search term with pagination', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ applications: [], total: 0, page: 1, page_size: 50 }) });
    vi.stubGlobal('fetch', fetchMock);

    await fetchOracleApplications(undefined, { page: 1, page_size: 50 }, 'Senior Recruiter');

    expect(fetchMock.mock.calls[0][0]).toBe('/api/data?resource=applications&query=Senior+Recruiter&page=1&page_size=50');
  });

  it('passes client-submission pagination parameters', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ submissions: [], total: 12, page: 2, page_size: 7 }) });
    vi.stubGlobal('fetch', fetchMock);

    await fetchOracleClientSubmissions({ page: 2, page_size: 7 });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/data?resource=client-submissions&page=2&page_size=7');
  });

  it('passes placement pagination parameters', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ placements: [], total: 12, page: 2, page_size: 7 }) });
    vi.stubGlobal('fetch', fetchMock);

    await fetchOraclePlacements({ page: 2, page_size: 7 });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/data?resource=placements&page=2&page_size=7');
  });

  it('loads the protected admin retention audit endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ retention_days: 730, candidate_count: 1 }) });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchRetentionAudit()).resolves.toMatchObject({ retention_days: 730 });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/retention/audit');
  });

  it('bounds and loads the protected audit activity endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchAuditEvents(999)).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/audit-events?limit=500');
  });

  it('stores the session token returned by login', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: 'new-token', profile: { id: '1', username: 'admin', full_name: 'Admin', role: 'admin' } }),
    }));

    await expect(login('admin', 'password')).resolves.toMatchObject({ token: 'new-token' });
    expect(sessionStorage.getItem('truhyre-session-token')).toBe('new-token');
  });

  it('uses the consolidated continuity handlers for AI assist and profile bootstrap', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ result: 'ok', provider: 'local-fallback', profile: { id: '1' } }) });
    vi.stubGlobal('fetch', fetchMock);

    await requestAIAssist('polish_note', 'A note');
    await getCurrentProfile();

    expect(fetchMock.mock.calls[0][0]).toBe('/api/ai/assist');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/login?me=1');
  });

  it('sends the signed career application token in the public application contract', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'received' }) });
    vi.stubGlobal('fetch', fetchMock);

    await submitCareerApplication({
      role_id: 'role-1',
      candidate_id: 'candidate-1',
      application_token: 'signed-upload-token',
      candidate_name: 'Candidate',
      candidate_email: 'candidate@example.com',
      candidate_phone: '1234567890',
      resume_url: 'https://api.example.test/resume',
    });

    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(request.body))).toMatchObject({ candidate_id: 'candidate-1', application_token: 'signed-upload-token' });
  });

  it('uses the streaming multipart career upload endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ url: '/resume', candidate_id: 'candidate-1', application_token: 'token' }) });
    vi.stubGlobal('fetch', fetchMock);

    await uploadResume(new File(['%PDF-1.7'], 'resume.pdf', { type: 'application/pdf' }));

    expect(fetchMock.mock.calls[0][0]).toBe('/api/careers/upload-multipart');
    expect((fetchMock.mock.calls[0][1] as RequestInit).body).toBeInstanceOf(FormData);
  });

  it('falls back to the legacy career upload only when multipart is not deployed yet', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({ detail: 'Not Found' }), headers: new Headers() })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ url: '/candidate', application_token: 'token' }) });
    vi.stubGlobal('fetch', fetchMock);
    const file = new File([new Uint8Array([37, 80, 68, 70])], 'resume.pdf', { type: 'application/pdf' });

    await expect(uploadResume(file)).resolves.toMatchObject({ application_token: 'token' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toBe('/api/careers/upload');
  });

  it('uses the backend path contract for admin password updates and user deletion', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);

    await updateUserPassword('user-1', 'new-password');
    await deleteUser('user-1');

    expect(fetchMock.mock.calls[0][0]).toBe('/api/users?id=user-1');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/users?id=user-1');
  });

  it('uses the Oracle path-parameter contract for admin user mutations', () => {
    expect(resolveStaffUserPath('user-1', true)).toBe('/api/users/user-1');
    expect(resolveStaffUserPath('user/1', true)).toBe('/api/users/user%2F1');
    expect(resolveStaffUserPath('user-1', false)).toBe('/api/users?id=user-1');
  });

  it('sends the complete admin user edit payload to the protected user endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ user: { id: 'user-1' } }) });
    vi.stubGlobal('fetch', fetchMock);

    await updateUser('user-1', { username: 'updated.user', full_name: 'Updated User', role: 'hr_lead', password: 'admin-set' });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/users?id=user-1');
    expect(JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string)).toEqual({ username: 'updated.user', full_name: 'Updated User', role: 'hr_lead', password: 'admin-set' });
  });

  it('uses the indexed continuity resume search when Oracle is unavailable', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [], total: 0, page: 1, page_size: 10 }) });
    vi.stubGlobal('fetch', fetchMock);

    await searchOracleCandidates({ role_id: 'role-1', page: 1, page_size: 10 });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/data?resource=resume-search&query=&page=1&page_size=10');
  });

  it('preserves the resume review-status filter in the continuity search contract', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [], total: 0, page: 1, page_size: 10 }) });
    vi.stubGlobal('fetch', fetchMock);

    await searchOracleCandidates({ review_required: true, page: 1, page_size: 10 });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/data?resource=resume-search&query=&review_required=true&page=1&page_size=10');
  });

  it('serializes the resume location filter for the continuity search contract', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [], total: 0, page: 1, page_size: 10 }) });
    vi.stubGlobal('fetch', fetchMock);

    await searchOracleCandidates({ location: 'Bengaluru', page: 1, page_size: 10 });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/data?resource=resume-search&query=&location=Bengaluru&page=1&page_size=10');
  });

  it('uses the continuity resume retry endpoint when Oracle is not configured', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ resume_id: 'resume-1', candidate_id: 'candidate-1', status: 'queued' }) });
    vi.stubGlobal('fetch', fetchMock);

    await retryOracleResume('resume-1');

    expect(fetchMock.mock.calls[0][0]).toBe('/api/data?resource=resume-retry&id=resume-1');
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe('POST');
  });

  it('sends the real-activity flag with presence heartbeats', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    vi.stubGlobal('fetch', fetchMock);

    await sendPresenceHeartbeat(false);

    expect(fetchMock.mock.calls[0][0]).toBe('/api/data?resource=presence');
    expect(JSON.parse(String((fetchMock.mock.calls[0][1] as RequestInit).body))).toEqual({ active: false });
  });

  it('keeps command-centre, notifications and team-chat contracts wired together', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ assignments: [], performance: {} }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ notifications: [], count: 0 }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ messages: [], unread_count: 0 }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ message: { id: 'message-1' } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ read: true }) });
    vi.stubGlobal('fetch', fetchMock);

    await fetchCommandCentre();
    await fetchNotifications();
    await fetchChat();
    await sendChatMessage('Hello team');
    await markChatRead();

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/data?resource=command-centre',
      '/api/data?resource=notifications',
      '/api/data?resource=chat',
      '/api/data?resource=chat',
      '/api/data?resource=chat-read',
    ]);
    expect(JSON.parse(String((fetchMock.mock.calls[3][1] as RequestInit).body))).toEqual({ message: 'Hello team' });
    expect((fetchMock.mock.calls[4][1] as RequestInit).method).toBe('POST');
  });
});
