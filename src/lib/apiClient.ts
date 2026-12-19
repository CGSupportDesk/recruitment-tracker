const tokenKey = 'truhyre-session-token';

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
  return localStorage.getItem(tokenKey);
}

export function storeToken(token: string) {
  localStorage.setItem(tokenKey, token);
}

export function clearToken() {
  localStorage.removeItem(tokenKey);
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(path, { ...options, headers });
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.error ?? 'Request failed.');
  }

  return payload as T;
}

export async function checkApiHealth() {
  return apiFetch<{ configured: boolean; provider: 'neon' }>('/api/health');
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

export async function createUser(payload: { username: string; full_name: string; password: string; role: Exclude<AuthProfile['role'], 'admin'> | 'admin' }) {
  return apiFetch<{ user: ManagedUser }>('/api/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchTeam() {
  return apiFetch<{ users: Array<{ id: string; username: string; full_name: string; role: AuthProfile['role'] }> }>('/api/users?team=1');
}

export async function fetchAttendance(date: string) {
  return apiFetch<{ attendance: Array<{ id?: string; user_id: string; full_name: string; username: string; role: AuthProfile['role']; attendance_date: string; status: string; remark: string | null }> }>(`/api/attendance?date=${encodeURIComponent(date)}`);
}

export async function saveAttendance(payload: { user_id: string; attendance_date: string; status: string; remark?: string | null }) {
  return apiFetch('/api/attendance', { method: 'POST', body: JSON.stringify(payload) });
}

export async function fetchCareerRoles() {
  return apiFetch<{ roles: Array<{ id: string; job_title: string; job_location: string | null; experience_required: string | null; job_description: string | null; openings: number; client_name: string }> }>('/api/careers');
}

export async function uploadResume(file: File) {
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read resume.'));
    reader.readAsDataURL(file);
  });
  return apiFetch<{ url: string }>('/api/careers?upload=1', { method: 'POST', body: JSON.stringify({ filename: file.name, content_type: file.type, data }) });
}

export async function submitCareerApplication(payload: { role_id: string; candidate_name: string; candidate_email: string; candidate_phone: string; resume_url: string }) {
  return apiFetch('/api/careers', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getCurrentProfile() {
  return apiFetch<{ profile: AuthProfile }>('/api/auth/me');
}

export function logout() {
  clearToken();
}
