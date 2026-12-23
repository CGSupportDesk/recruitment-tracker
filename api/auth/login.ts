import bcrypt from 'bcryptjs';
import { db, handleApiError, legacyApiDisabled, methodNotAllowed, readBody, requireAuth, send, signProfile, type ApiRequest, type ApiResponse } from '../../server/_shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  const isProfileRequest = req.method === 'GET' && req.query?.me === '1';
  if (isProfileRequest) {
    try {
      const profile = requireAuth(req);
      return send(res, 200, { profile });
    } catch (reason) {
      return handleApiError(res, reason);
    }
  }
  if (req.method !== 'POST') return methodNotAllowed(res);

  try {
    const { username, password } = readBody<{ username?: string; password?: string }>(req);
    if (!username || !password) {
      return send(res, 400, { error: 'Username and password are required.' });
    }

    const sql = db();
    const rows = await sql.query(
      'select id, username, full_name, role, password_hash from public.profiles where lower(username) = lower($1) limit 1',
      [username.trim()],
    );
    const profile = rows[0] as
      | { id: string; username: string; full_name: string | null; role: 'admin' | 'hr_lead' | 'hr_executive'; password_hash: string }
      | undefined;

    if (!profile || !(await bcrypt.compare(password, profile.password_hash))) {
      return send(res, 401, { error: 'Invalid username or password.' });
    }

    const publicProfile = {
      id: profile.id,
      username: profile.username,
      full_name: profile.full_name,
      role: profile.role,
    };

    send(res, 200, { token: signProfile(publicProfile), profile: publicProfile });
  } catch (reason) {
    handleApiError(res, reason);
  }
}
