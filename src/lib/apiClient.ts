const tokenKey = 'truhyre-session-token';
const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
export function resolveApiRouting(currentHostname: string, configuredApiBaseUrl: string) {
  const isCareerPortal = currentHostname === 'careers.theclosinggap.net';
  const isHostedInternalApp = currentHostname === 'truhyre.theclosinggap.net';
  const isVercelHostedInternalApp = currentHostname.endsWith('.vercel.app');
  // Hosted production now uses the verified Oracle origin by default. Local
  // development can still opt into an explicit API base URL, while the legacy
  // Vercel/Neon path remains available for controlled migration work.
  const hostedOracleApiBaseUrl = isCareerPortal || isHostedInternalApp || isVercelHostedInternalApp ? 'https://api.theclosinggap.net' : '';
  // Never allow a stale build-time variable to override the production
  // cutover. Hosted domains must stay on the verified Oracle API; only local
  // and explicitly configured non-hosted environments may choose their base.
  const resolvedApiBaseUrl = hostedOracleApiBaseUrl || configuredApiBaseUrl;
  return {
    apiBaseUrl: resolvedApiBaseUrl.replace(/\/$/, ''),
    isCareerPortal,
    usesOracleApi: Boolean(hostedOracleApiBaseUrl || configuredApiBaseUrl),
  };
}

const routing = resolveApiRouting(hostname, import.meta.env.VITE_API_BASE_URL ?? '');
const apiBaseUrl = routing.apiBaseUrl;
export const usesOracleApi = routing.usesOracleApi;
export const MAX_BULK_RESUME_COUNT = 25;
export const MAX_ATTENDANCE_APPROVAL_BATCH = 500;

export function validateBulkResumeCount(count: number): string | null {
  return count > MAX_BULK_RESUME_COUNT
    ? `Select no more than ${MAX_BULK_RESUME_COUNT} resumes per batch.`
    : null;
}

export type AttendanceApprovalRecord = { user_id: string; attendance_date: string; approval_status: 'approved' | 'rejected'; approval_remark?: string | null };

export function validateAttendanceApprovalBatch(records: AttendanceApprovalRecord[]): string | null {
  if (!records.length) return 'Select at least one attendance submission.';
  if (records.length > MAX_ATTENDANCE_APPROVAL_BATCH) return `Approve no more than ${MAX_ATTENDANCE_APPROVAL_BATCH} submissions at once.`;
  const seen = new Set<string>();
  for (const record of records) {
    const key = `${record.user_id}:${record.attendance_date}`;
    if (seen.has(key)) return 'Each team member and date can appear only once in an approval batch.';
    seen.add(key);
  }
  return null;
}

const READ_REQUEST_TIMEOUT_MS = 20_000;
const MUTATION_REQUEST_TIMEOUT_MS = 60_000;
const UPLOAD_REQUEST_TIMEOUT_MS = 120_000;
const STARTUP_HEALTH_TIMEOUT_MS = 8_000;

export function appendQuery(path: string, query: URLSearchParams) {
  const encoded = query.toString();
  if (!encoded) return path;
  return `${path}${path.includes('?') ? '&' : '?'}${encoded}`;
}

export interface AuthProfile {
  id: string;
  username: string;
  full_name: string | null;
  role: 'admin' | 'hr_lead' | 'hr_executive';
}

export interface AuthSession {
  token: string;
  profile: AuthProfile;
}

export function getStoredToken() {
  return typeof window === 'undefined' ? null : window.sessionStorage.getItem(tokenKey);
}

export function storeToken(token: string) {
  window.sessionStorage.setItem(tokenKey, token);
}

export function clearToken() {
  if (typeof window !== 'undefined') window.sessionStorage.removeItem(tokenKey);
}

export async function apiFetch<T>(path: string, options: RequestInit = {}, timeoutOverrideMs?: number): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const method = (options.method ?? 'GET').toUpperCase();
  const isUpload = options.body instanceof FormData || path.includes('/upload') || path.includes('/resumes/bulk');
  const timeoutMs = timeoutOverrideMs ?? (isUpload ? UPLOAD_REQUEST_TIMEOUT_MS : method === 'GET' ? READ_REQUEST_TIMEOUT_MS : MUTATION_REQUEST_TIMEOUT_MS);
  const controller = new AbortController();
  let externallyAborted = false;
  const abortFromCaller = () => {
    externallyAborted = true;
    controller.abort();
  };
  if (options.signal) {
    if (options.signal.aborted) abortFromCaller();
    else options.signal.addEventListener('abort', abortFromCaller, { once: true });
  }
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers, signal: controller.signal });
  } catch (reason) {
    if (controller.signal.aborted && !externallyAborted) {
      throw new Error('The recruitment API timed out. Please retry in a moment.');
    }
    throw reason;
  } finally {
    clearTimeout(timeoutId);
    options.signal?.removeEventListener('abort', abortFromCaller);
  }
  const payload = await response.json().catch(() => null);

  if (response.ok && payload === null) {
    throw new Error('The API returned an invalid response. Please retry or contact your administrator.');
  }

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
    }
    const detail = Array.isArray(payload?.detail)
      ? payload.detail.map((item: { msg?: string }) => item.msg).filter(Boolean).join(' ')
      : payload?.detail;
    const message = detail ?? payload?.error ?? 'Request failed.';
    const retryAfter = response.headers?.get?.('Retry-After');
    const retryHint = response.status === 429 && retryAfter && !/retry (?:again )?in \d+ seconds/i.test(message)
      ? ` Please retry in ${retryAfter} seconds.`
      : '';
    throw new Error(`${message}${retryHint}`);
  }

  return payload as T;
}

export async function checkApiHealth() {
  if (usesOracleApi) {
    // Use liveness for the browser bootstrap. `/ready` intentionally remains
    // a strict deployment gate and can be 503 while the app is still usable
    // (for example when only the planned resume-volume capacity is missing).
    // The release/hosted verifiers continue to check `/ready` explicitly.
    const health = await apiFetch<{ status: string }>('/health', {}, STARTUP_HEALTH_TIMEOUT_MS);
    return { configured: health.status === 'ok', provider: 'oracle' as const };
  }
  return apiFetch<{ configured: boolean; provider: 'neon' | 'oracle' }>('/api/health');
}

export async function login(username: string, password: string) {
  const session = await apiFetch<AuthSession>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  storeToken(session.token);
  return session;
}

export interface ManagedUser {
  id: string;
  username: string;
  full_name: string;
  role: AuthProfile['role'];
  created_at: string;
  updated_at: string;
}

export async function fetchUsers() {
  return apiFetch<{ users: ManagedUser[] }>('/api/users');
}

export function resolveStaffUserPath(userId: string, oracleApi = usesOracleApi) {
  const encodedUserId = encodeURIComponent(userId);
  return oracleApi ? `/api/users/${encodedUserId}` : `/api/users?id=${encodedUserId}`;
}

export async function createUser(payload: { username: string; full_name: string; password: string; role: Exclude<AuthProfile['role'], 'admin'> | 'admin' }) {
  return apiFetch<{ user: ManagedUser }>('/api/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateUserPassword(userId: string, password: string) {
  return apiFetch<{ user: ManagedUser }>(resolveStaffUserPath(userId), {
    method: 'PATCH',
    body: JSON.stringify({ password }),
  });
}

export async function updateUser(userId: string, payload: { username?: string; full_name?: string; role?: AuthProfile['role']; password?: string }) {
  return apiFetch<{ user: ManagedUser }>(resolveStaffUserPath(userId), {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteUser(userId: string) {
  return apiFetch<{ deleted: string }>(resolveStaffUserPath(userId), { method: 'DELETE' });
}

export interface AuditEvent {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export async function fetchAuditEvents(limit = 100) {
  const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 500);
  return apiFetch<AuditEvent[]>(`/api/v1/audit-events?limit=${boundedLimit}`);
}

export interface RetentionAudit {
  retention_days: number;
  cutoff_at: string;
  candidate_count: number;
  stale_candidate_count: number;
  stale_candidates?: Array<{ id: string; full_name: string | null; extraction_status: string; last_activity_at: string }>;
  resume_bytes: number;
  storage_total_bytes?: number | null;
  storage_free_bytes?: number | null;
  storage_capacity_required_bytes?: number | null;
  storage_capacity_compliant?: boolean | null;
  action: 'review_only';
  deletion_enabled: false;
}

export async function fetchRetentionAudit() {
  return apiFetch<RetentionAudit>('/api/v1/retention/audit');
}

export async function downloadRetentionAuditCsv(): Promise<Blob> {
  const token = getStoredToken();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), READ_REQUEST_TIMEOUT_MS);
  try {
    const headers = new Headers();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const response = await fetch(`${apiBaseUrl}/api/v1/retention/audit.csv`, { headers, signal: controller.signal });
    if (!response.ok) {
      if (response.status === 401) handleUnauthorized();
      const payload = await response.json().catch(() => null);
      throw new Error(payload?.detail ?? payload?.error ?? 'Unable to export retention review.');
    }
    return await response.blob();
  } catch (reason) {
    if (controller.signal.aborted) throw new Error('The recruitment API timed out. Please retry in a moment.');
    throw reason;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchTeam() {
  return apiFetch<{ users: Array<{ id: string; username: string; full_name: string; role: AuthProfile['role'] }> }>('/api/users?team=1');
}

export async function fetchAttendance(date: string) {
  const path = usesOracleApi ? '/api/v1/attendance' : '/api/attendance';
  return apiFetch<{ attendance: Array<{ id?: string; user_id: string; full_name: string; username: string; role: AuthProfile['role']; attendance_date: string; status: string; remark: string | null; approval_status?: string; approval_remark?: string | null }> }>(`${path}?date=${encodeURIComponent(date)}`);
}

export type AttendanceCalendarEntry = { id?: string; user_id: string; attendance_date: string; status: string; remark: string | null; approval_status: 'pending' | 'approved' | 'rejected'; approval_remark: string | null };
export type AttendanceReviewMember = { user_id: string; full_name: string; username: string; role: AuthProfile['role'] };

export async function fetchSelfAttendance(year: number, month: number) {
  return apiFetch<{ attendance: AttendanceCalendarEntry[] }>(`/api/v1/attendance/self?year=${year}&month=${month}`);
}

export async function saveSelfAttendance(payload: { attendance_date: string; status: string; remark?: string | null }) {
  return apiFetch<{ attendance: AttendanceCalendarEntry }>('/api/v1/attendance/self', { method: 'POST', body: JSON.stringify(payload) });
}

export async function fetchAttendanceReview(year: number, month: number) {
  return apiFetch<{ members: AttendanceReviewMember[]; attendance: AttendanceCalendarEntry[] }>(`/api/v1/attendance/review?year=${year}&month=${month}`);
}

export async function approveAttendanceBatch(records: AttendanceApprovalRecord[]) {
  const validationError = validateAttendanceApprovalBatch(records);
  if (validationError) throw new Error(validationError);
  return apiFetch<{ saved: number }>('/api/v1/attendance/approve-batch', { method: 'POST', body: JSON.stringify({ records }) });
}

export async function saveAttendance(payload: { user_id: string; attendance_date: string; status: string; remark?: string | null }) {
  return apiFetch(usesOracleApi ? '/api/v1/attendance' : '/api/attendance', { method: 'POST', body: JSON.stringify(payload) });
}

export async function saveAttendanceBatch(records: Array<{ user_id: string; attendance_date: string; status: string; remark?: string | null }>) {
  return apiFetch(usesOracleApi ? '/api/v1/attendance/batch' : '/api/attendance', { method: 'POST', body: JSON.stringify({ records }) });
}

export async function fetchOracleApplications(status?: string, pagination?: { page?: number; page_size?: number }, searchQuery?: string) {
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (searchQuery?.trim()) query.set('query', searchQuery.trim());
  if (pagination?.page !== undefined) query.set('page', String(pagination.page));
  if (pagination?.page_size !== undefined) query.set('page_size', String(pagination.page_size));
  const path = usesOracleApi ? '/api/v1/applications' : '/api/data?resource=applications';
  return apiFetch<{ applications: Array<Record<string, unknown>>; total?: number; page?: number; page_size?: number }>(appendQuery(path, query));
}

export async function fetchOracleApplication(applicationId: string) {
  return apiFetch<{ application: Record<string, unknown> }>(`/api/v1/applications/${encodeURIComponent(applicationId)}`);
}

export async function updateOracleApplication(applicationId: string, payload: { status?: string; interview_date?: string | null; interview_comments?: string | null }) {
  return apiFetch<{ application: Record<string, unknown> }>(`/api/v1/applications/${encodeURIComponent(applicationId)}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function assignOracleApplication(applicationId: string, payload: { assigned_to?: string | null; auto_assign?: boolean }) {
  return apiFetch<{ application: Record<string, unknown> }>(`/api/v1/applications/${encodeURIComponent(applicationId)}/assign`, { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateOracleClientSubmission(submissionId: string, payload: { client_response?: string | null; response_status?: string; response_at?: string | null }) {
  return apiFetch<{ submission: Record<string, unknown> }>(usesOracleApi ? `/api/v1/client-submissions/${encodeURIComponent(submissionId)}` : `/api/data?resource=client-submissions&id=${encodeURIComponent(submissionId)}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export interface OracleClientSubmission {
  id: string;
  candidate_id: string;
  role_id: string;
  client_id: string | null;
  submitted_by: string | null;
  submitted_at: string;
  candidate_summary: string | null;
  resume_id?: string | null;
  jd_shared: boolean;
  interview_tips_shared: boolean;
  client_response: string | null;
  response_status: string;
}

export async function fetchOracleClientSubmissions(pagination?: { page?: number; page_size?: number }) {
  const query = new URLSearchParams();
  if (pagination?.page !== undefined) query.set('page', String(pagination.page));
  if (pagination?.page_size !== undefined) query.set('page_size', String(pagination.page_size));
  const path = usesOracleApi ? '/api/v1/client-submissions' : '/api/data?resource=client-submissions';
  return apiFetch<OracleClientSubmission[] | { submissions: OracleClientSubmission[]; total: number; page: number; page_size: number }>(appendQuery(path, query));
}

export async function createOracleClientSubmission(payload: { candidate_id: string; role_id: string; client_id?: string | null; candidate_summary: string; resume_id?: string | null; jd_shared: boolean; interview_tips_shared: boolean }) {
  return apiFetch<{ id: string; status: string }>(usesOracleApi ? '/api/v1/client-submissions' : '/api/data?resource=client-submissions', { method: 'POST', body: JSON.stringify(payload) });
}

type TeamCommandCentreResponse = {
  tasks: Array<{ id: string; title: string; task_type: string; assignee_id: string | null; assignee_name: string | null; due_at: string | null; status: string; notes: string | null }>;
  workload: Array<{ user_id: string; full_name: string; role: AuthProfile['role']; open_tasks: number }>;
  scope: string;
};

export async function fetchTeamCommandCentre() {
  if (!usesOracleApi) {
    return apiFetch<TeamCommandCentreResponse>('/api/data?resource=team-command-centre');
  }
  return apiFetch<TeamCommandCentreResponse>('/api/v1/team-command-centre');
}

export async function fetchOracleProductivity(fromDate?: string, toDate?: string) {
  if (!usesOracleApi) {
    const [teamResult, dataResult] = await Promise.all([
      fetchTeam(),
      apiFetch<{ candidates: Array<Record<string, unknown>> }>('/api/data'),
    ]);
    const candidates = dataResult.candidates ?? [];
    const activeCandidates = candidates.filter((candidate) => !['Rejected', 'Selected'].includes(String(candidate.status ?? '')));
    const rows = teamResult.users.map((user) => {
      const owned = candidates.filter((candidate) => String(candidate.assigned_to ?? '') === user.id);
      return {
        user_id: user.id,
        full_name: user.full_name,
        role: user.role,
        completed_tasks: 0,
        open_tasks: 0,
        overdue_tasks: 0,
        active_candidates: owned.filter((candidate) => activeCandidates.includes(candidate)).length,
        submissions: owned.filter((candidate) => Boolean(candidate.date_shared)).length,
      };
    });
    return {
      from_date: fromDate ?? new Date().toISOString().slice(0, 10),
      to_date: toDate ?? new Date().toISOString().slice(0, 10),
      rows,
      scope: 'continuity',
    };
  }
  const query = new URLSearchParams();
  if (fromDate) query.set('from_date', fromDate);
  if (toDate) query.set('to_date', toDate);
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return apiFetch<{
    from_date: string;
    to_date: string;
    rows: Array<{ user_id: string; full_name: string; role: AuthProfile['role']; completed_tasks: number; open_tasks: number; overdue_tasks: number; active_candidates: number; submissions: number }>;
  }>(`/api/v1/reports/productivity${suffix}`);
}

export async function updateOracleTask(taskId: string, payload: { assignee_id?: string | null; status?: string; due_at?: string | null; notes?: string | null }) {
  return apiFetch(usesOracleApi ? `/api/v1/tasks/${encodeURIComponent(taskId)}` : `/api/data?resource=tasks&id=${encodeURIComponent(taskId)}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function createOracleTask(payload: { title: string; task_type?: string; assignee_id: string; due_at?: string | null; notes?: string | null }) {
  return apiFetch(usesOracleApi ? '/api/v1/tasks' : '/api/data?resource=tasks', { method: 'POST', body: JSON.stringify(payload) });
}

export async function requestAIAssist(mode: 'polish_note' | 'summarize_note' | 'next_actions' | 'guidebook' | 'cv_match' | 'linkedin_post' | 'recruiter_quiz' | 'guidebook_question', content: string) {
  return apiFetch<{ result: string; provider: string }>(usesOracleApi ? '/api/v1/ai/assist' : '/api/ai/assist', { method: 'POST', body: JSON.stringify({ mode, content }) });
}

export interface OracleCommunication {
  id: string;
  candidate_id: string | null;
  client_id: string | null;
  channel: 'call' | 'whatsapp' | 'email' | 'meeting' | 'note';
  direction: 'inbound' | 'outbound' | 'internal';
  summary: string;
  contact_at: string | null;
  external_reference: string | null;
  created_by: string;
  created_at: string;
}

export async function fetchOracleCommunications(filters: { candidate_id?: string; client_id?: string; limit?: number; offset?: number } = {}) {
  const query = new URLSearchParams();
  if (filters.candidate_id) query.set('candidate_id', filters.candidate_id);
  if (filters.client_id) query.set('client_id', filters.client_id);
  if (filters.limit !== undefined) query.set('limit', String(filters.limit));
  if (filters.offset !== undefined) query.set('offset', String(filters.offset));
  const path = usesOracleApi ? '/api/v1/communications' : '/api/data?resource=communications';
  return apiFetch<OracleCommunication[]>(appendQuery(path, query));
}

export async function createOracleCommunication(payload: { candidate_id?: string | null; client_id?: string | null; channel: OracleCommunication['channel']; direction: OracleCommunication['direction']; summary: string; contact_at?: string | null; external_reference?: string | null }) {
  return apiFetch<OracleCommunication>(usesOracleApi ? '/api/v1/communications' : '/api/data?resource=communications', { method: 'POST', body: JSON.stringify(payload) });
}

export interface OracleMatchExplanation {
  candidate_id: string;
  candidate_name: string | null;
  score: number;
  components: Record<string, number>;
  matched_skills: string[];
  missing_skills: string[];
  reasons: string[];
  availability: string | null;
}

export async function fetchOracleRoleMatches(roleId: string) {
  return apiFetch<OracleMatchExplanation[]>(usesOracleApi ? `/api/v1/roles/${encodeURIComponent(roleId)}/matches` : `/api/data?resource=matches&role_id=${encodeURIComponent(roleId)}`);
}

export interface OraclePlacement {
  id: string;
  candidate_id: string;
  role_id: string;
  client_id: string | null;
  status: string;
  offer_date: string | null;
  joining_date: string | null;
  placement_date: string | null;
  replacement_until: string | null;
  salary: number | null;
  fee_amount: number | null;
  invoice_number: string | null;
  invoice_status: string;
  invoice_date: string | null;
  payment_due_date: string | null;
  payment_received_date: string | null;
  payment_amount: number | null;
  notes: string | null;
}

export async function fetchOraclePlacements(pagination?: { page?: number; page_size?: number }) {
  const query = new URLSearchParams();
  if (pagination?.page !== undefined) query.set('page', String(pagination.page));
  if (pagination?.page_size !== undefined) query.set('page_size', String(pagination.page_size));
  const path = usesOracleApi ? '/api/v1/placements' : '/api/data?resource=placements';
  return apiFetch<{ placements: OraclePlacement[]; total?: number; page?: number; page_size?: number }>(appendQuery(path, query));
}

export async function createOraclePlacement(payload: { candidate_id: string; role_id: string; client_id?: string | null; status?: string; offer_date?: string | null; notes?: string | null }) {
  return apiFetch<{ placement: OraclePlacement }>(usesOracleApi ? '/api/v1/placements' : '/api/data?resource=placements', { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateOraclePlacement(placementId: string, payload: Partial<Omit<OraclePlacement, 'id' | 'candidate_id' | 'role_id'>>) {
  return apiFetch<{ placement: OraclePlacement }>(usesOracleApi ? `/api/v1/placements/${encodeURIComponent(placementId)}` : `/api/data?resource=placements&id=${encodeURIComponent(placementId)}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function fetchCareerRoles() {
  return apiFetch<{ roles: Array<{ id: string; job_title: string; job_location: string | null; experience_required: string | null; required_skills: string | null; qualifications: string | null; job_description: string | null; openings: number; client_name: string }> }>('/api/careers');
}

export async function uploadResume(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  try {
    return await apiFetch<{ url: string; candidate_id?: string; application_token: string }>('/api/careers/upload-multipart', { method: 'POST', body: formData });
  } catch (reason) {
    // Keep older API deployments usable while the Oracle rollout is being
    // propagated. Only a missing route falls back; validation, quota and
    // storage errors must remain visible to the applicant.
    if (!(reason instanceof Error) || !/not found/i.test(reason.message)) throw reason;
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Unable to read resume.'));
      reader.readAsDataURL(file);
    });
    return apiFetch<{ url: string; candidate_id?: string; application_token: string }>('/api/careers/upload', { method: 'POST', body: JSON.stringify({ filename: file.name, content_type: file.type, data }) });
  }
}

export async function submitCareerApplication(payload: { role_id: string; candidate_name: string; candidate_email: string; candidate_phone: string; resume_url: string; candidate_id?: string; application_token: string }) {
  return apiFetch('/api/careers', { method: 'POST', body: JSON.stringify(payload) });
}

export interface OracleCandidateProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  skills: string | null;
  experience_years: number | null;
  job_titles: string | null;
  previous_companies: string | null;
  education: string | null;
  certifications: string | null;
  keywords: string | null;
  extraction_status: string;
  extraction_review_required: boolean;
  extraction_warnings: string | null;
  resume_id: string | null;
  resume_filename: string | null;
  resume_mime_type: string | null;
  created_at: string;
}

export async function fetchOracleRoles() {
  return apiFetch<{ roles: Array<{ id: string; title: string; client_name: string | null }> }>('/api/v1/roles');
}

export async function searchOracleCandidates(params: { query?: string; role_id?: string; skill?: string; location?: string; min_experience?: string; review_required?: boolean; page?: number; page_size?: number }) {
  if (!usesOracleApi) {
    const search = new URLSearchParams({ resource: 'resume-search', query: params.query ?? '' });
    if (params.skill) search.set('skill', params.skill);
    if (params.location) search.set('location', params.location);
    if (params.min_experience) search.set('min_experience', params.min_experience);
    if (params.review_required !== undefined) search.set('review_required', String(params.review_required));
    if (params.page) search.set('page', String(params.page));
    if (params.page_size) search.set('page_size', String(params.page_size));
    return apiFetch<{ items: OracleCandidateProfile[]; total: number | null; page: number; page_size: number; has_more?: boolean }>(`/api/data?${search.toString()}`);
  }
  const search = new URLSearchParams();
  if (params.query) search.set('query', params.query);
  if (params.role_id) search.set('role_id', params.role_id);
  if (params.skill) search.set('skill', params.skill);
  if (params.location) search.set('location', params.location);
  if (params.min_experience) search.set('min_experience', params.min_experience);
  if (params.review_required !== undefined) search.set('review_required', String(params.review_required));
  if (params.page) search.set('page', String(params.page));
  if (params.page_size) search.set('page_size', String(params.page_size));
  return apiFetch<{ items: OracleCandidateProfile[]; total: number | null; page: number; page_size: number; has_more?: boolean }>(`/api/v1/candidates/search?${search.toString()}`);
}

export async function fetchOracleCandidateHistory(candidateId: string) {
  return apiFetch<{ candidate_id: string; events: Array<{ id: string; event_type: string; payload: Record<string, unknown>; created_by: string | null; created_at: string }> }>(usesOracleApi ? `/api/v1/candidates/${encodeURIComponent(candidateId)}/history` : `/api/data?resource=candidate-history&candidate_id=${encodeURIComponent(candidateId)}`);
}

export async function updateOracleCandidate(candidateId: string, payload: Partial<Pick<OracleCandidateProfile, 'full_name' | 'email' | 'phone' | 'location' | 'skills' | 'experience_years' | 'job_titles' | 'previous_companies' | 'education' | 'certifications' | 'keywords'>>) {
  if (!usesOracleApi) return apiFetch<OracleCandidateProfile>(`/api/data?resource=resume-profile&id=${encodeURIComponent(candidateId)}`, { method: 'PATCH', body: JSON.stringify(payload) });
  return apiFetch<OracleCandidateProfile>(`/api/v1/candidates/${encodeURIComponent(candidateId)}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function uploadOracleResumes(files: FileList | File[]) {
  const selectedFiles = Array.from(files);
  if (!usesOracleApi) {
    const results: Array<Record<string, string | boolean>> = [];
    for (const file of selectedFiles.slice(0, 20)) {
      if (file.size > 2 * 1024 * 1024) { results.push({ filename: file.name, error: 'File exceeds the 2 MB continuity limit.' }); continue; }
      const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error(`Unable to read ${file.name}.`)); reader.readAsDataURL(file); });
      try {
        const result = await apiFetch<Record<string, string | boolean>>('/api/data?resource=resume-intake', { method: 'POST', body: JSON.stringify({ filename: file.name, mime_type: file.type, size_bytes: file.size, data_url: data }) });
        results.push({ filename: file.name, ...result });
      } catch (reason) { results.push({ filename: file.name, error: reason instanceof Error ? reason.message : 'Unable to queue resume.' }); }
    }
    return { results };
  }
  const bulkLimitError = validateBulkResumeCount(selectedFiles.length);
  if (bulkLimitError) throw new Error(bulkLimitError);
  const formData = new FormData();
  selectedFiles.forEach((file) => formData.append('uploads', file));
  return apiFetch<{ results: Array<Record<string, string | boolean>> }>('/api/v1/resumes/bulk', { method: 'POST', body: formData });
}

export async function createOracleApplicationWithResume(payload: { role_id: string; file: File; candidate_name?: string; candidate_email?: string; candidate_phone?: string; status?: string; interview_comments?: string; date_shared?: string }) {
  const form = new FormData();
  form.append('file', payload.file);
  form.append('role_id', payload.role_id);
  if (payload.candidate_name) form.append('candidate_name', payload.candidate_name);
  if (payload.candidate_email) form.append('candidate_email', payload.candidate_email);
  if (payload.candidate_phone) form.append('candidate_phone', payload.candidate_phone);
  if (payload.status) form.append('status', payload.status);
  if (payload.interview_comments) form.append('interview_comments', payload.interview_comments);
  if (payload.date_shared) form.append('date_shared', payload.date_shared);
  return apiFetch<{ application_id: string; candidate_id: string; status: string; resume_status: string }>('/api/v1/applications/with-resume', { method: 'POST', body: form });
}

export async function createOracleApplicationFromProfile(payload: { role_id: string; candidate_id: string; status?: string; interview_comments?: string; date_shared?: string }) {
  return apiFetch<{ application_id: string; candidate_id: string; status: string; resume_status: string }>('/api/v1/applications/from-profile', { method: 'POST', body: JSON.stringify(payload) });
}

export async function retryOracleResume(resumeId: string, reprocessReview = false) {
  if (!usesOracleApi) return apiFetch<Record<string, unknown>>(`/api/data?resource=resume-retry&id=${encodeURIComponent(resumeId)}`, { method: 'POST' });
  const suffix = reprocessReview ? '?reprocess_review=true' : '';
  return apiFetch<{ resume_id: string; candidate_id: string; status: string }>(`/api/v1/resumes/${encodeURIComponent(resumeId)}/retry${suffix}`, { method: 'POST' });
}

export async function reprocessOracleReviewBatch(limit = 25) {
  const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
  return apiFetch<{ requested: number; queued: number; skipped: number; enqueue_failures: number }>(
    usesOracleApi
      ? `/api/v1/resumes/reprocess-review?limit=${boundedLimit}`
      : `/api/data?resource=resume-reprocess-review&limit=${boundedLimit}`,
    { method: 'POST' },
  );
}

export async function fetchResumePreview(resumeId: string) {
  if (!usesOracleApi) {
    const result = await apiFetch<{ data_url: string }>(`/api/data?resource=resume-content&id=${encodeURIComponent(resumeId)}`);
    const response = await fetch(result.data_url);
    if (!response.ok) throw new Error('Unable to decode the resume preview.');
    return response.blob();
  }
  const token = getStoredToken();
  const response = await fetch(`${apiBaseUrl}/api/v1/resumes/${encodeURIComponent(resumeId)}/content`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    if (response.status === 401) handleUnauthorized();
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.detail ?? 'Unable to load the resume preview.');
  }
  return response.blob();
}

export function getResumePreviewUrl(resumeId: string) {
  return `${apiBaseUrl}/api/v1/resumes/${encodeURIComponent(resumeId)}/content`;
}

type CommandCentreResponse = {
  date: string;
  tasks: Array<{ id: string; title: string; task_type: string; due_at: string | null; status: string; notes: string | null }>;
  overdue_tasks: Array<{ id: string; title: string; due_at: string | null }>;
  scheduled_interviews: Array<{ application_id: string; candidate_id: string; candidate_name: string | null; status: string; interview_date: string }>;
  pending_calls: Array<{ id: string; title: string; task_type: string; due_at: string | null }>;
  performance: { open_tasks: number; overdue_tasks: number; assigned_candidates: number; completed_tasks_today: number; submissions_today: number };
  scope: string;
};

export async function fetchCommandCentre() {
  if (!usesOracleApi) {
    return apiFetch<CommandCentreResponse>('/api/data?resource=command-centre');
  }
  return apiFetch<CommandCentreResponse>('/api/v1/command-centre');
}

export interface OracleNotification {
  id: string;
  kind: 'task' | 'interview' | 'chat';
  title: string;
  detail: string;
  due_at: string | null;
  severity: 'urgent' | 'normal';
  link: string;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  sender_name: string | null;
  body: string;
  created_at: string;
  /** Present on chat-list responses so a cold page load can alert on messages not yet read. */
  is_unread?: boolean;
}

export async function fetchChat() {
  return apiFetch<{ messages: ChatMessage[]; unread_count: number }>(usesOracleApi ? '/api/v1/chat' : '/api/data?resource=chat');
}

export async function sendChatMessage(message: string) {
  return apiFetch<{ message: ChatMessage }>(usesOracleApi ? '/api/v1/chat' : '/api/data?resource=chat', { method: 'POST', body: JSON.stringify({ message }) });
}

export async function markChatRead() {
  return apiFetch<{ read: boolean }>(usesOracleApi ? '/api/v1/chat/read' : '/api/data?resource=chat-read', { method: 'POST' });
}

export interface PresenceRecord {
  id: string;
  username: string;
  full_name: string;
  role: AuthProfile['role'];
  status: 'available' | 'away' | 'ooo';
  effective_status: 'available' | 'away' | 'ooo';
  last_seen_at: string | null;
  platform_minutes_today: number;
  laptop_minutes_today: number | null;
  laptop_tracking_available: boolean;
}

export async function sendPresenceHeartbeat(active = true) {
  return apiFetch<{ ok: boolean }>(usesOracleApi ? '/api/v1/presence' : '/api/data?resource=presence', { method: 'POST', body: JSON.stringify({ active }) });
}

export async function fetchPresence() {
  return apiFetch<{ users: PresenceRecord[] }>(usesOracleApi ? '/api/v1/presence' : '/api/data?resource=presence');
}

export async function updatePresenceStatus(userId: string, status: PresenceRecord['status']) {
  return apiFetch<{ presence: PresenceRecord }>(usesOracleApi ? `/api/v1/presence/${encodeURIComponent(userId)}` : `/api/data?resource=presence&user_id=${encodeURIComponent(userId)}`, { method: 'PATCH', body: JSON.stringify({ status }) });
}

export async function fetchNotifications() {
  return apiFetch<{ notifications: OracleNotification[]; count: number }>(usesOracleApi ? '/api/v1/notifications' : '/api/data?resource=notifications');
}

export async function getCurrentProfile() {
  return apiFetch<{ profile: AuthProfile }>(usesOracleApi ? '/api/auth/me' : '/api/auth/login?me=1');
}

export function logout() {
  clearToken();
}

export function notifySessionExpired() {
  handleUnauthorized();
}

function handleUnauthorized() {
  clearToken();
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('truhyre-session-expired'));
}
