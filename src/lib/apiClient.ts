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

export async function getCurrentProfile() {
  return apiFetch<{ profile: AuthProfile }>('/api/auth/me');
}

export function logout() {
  clearToken();
}
