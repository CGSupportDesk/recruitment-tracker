import bcrypt from 'bcryptjs';
import { db, handleApiError, legacyApiDisabled, methodNotAllowed, readBody, requireAuth, send, type ApiRequest, type ApiResponse, type UserRole } from '../../server/_shared.js';

const roles: UserRole[] = ['admin', 'hr_lead', 'hr_executive'];

function publicUser(row: Record<string, unknown>) {
  const user = { ...row };
  delete user.password_hash;
  delete user.email;
  return user;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  try {
    const profile = requireAuth(req);
    const sql = db();

    if (req.method === 'GET') {
      if (req.query.team !== '1' && profile.role !== 'admin') return send(res, 403, { error: 'Admin access required.' });
      if (req.query.team === '1' && !['admin', 'hr_lead'].includes(profile.role)) return send(res, 403, { error: 'HR Lead access required.' });
      if (req.query.team === '1') {
        const team = await sql.query("select id, username, full_name, role from public.profiles where role in ('hr_lead', 'hr_executive') order by full_name asc");
        return send(res, 200, { users: team });
      }
      const rows = await sql.query(
        'select id, username, full_name, role, created_at, updated_at from public.profiles order by created_at asc',
      );
      return send(res, 200, { users: rows });
    }

    if (req.method === 'POST') {
      if (profile.role !== 'admin') return send(res, 403, { error: 'Admin access required.' });
      const body = readBody<{ username?: string; full_name?: string; password?: string; role?: UserRole }>(req);
      const username = body.username?.trim().toLowerCase();
      const fullName = body.full_name?.trim();
      const password = body.password;

      if (!username || !fullName || !password || !body.role) {
        return send(res, 400, { error: 'Full name, username, password, and role are required.' });
      }
      if (!/^[a-z0-9._-]+$/.test(username)) {
        return send(res, 400, { error: 'Username may contain only lowercase letters, numbers, dots, underscores, and hyphens.' });
      }
      if (!roles.includes(body.role)) {
        return send(res, 400, { error: 'Invalid user role.' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const rows = await sql.query(
        'insert into public.profiles (username, full_name, password_hash, role) values ($1, $2, $3, $4) returning id, username, full_name, role, created_at, updated_at',
        [username, fullName, passwordHash, body.role],
      );
      return send(res, 201, { user: publicUser(rows[0]) });
    }

    const userId = typeof req.query.id === 'string' ? req.query.id : null;
    if ((req.method === 'PATCH' || req.method === 'DELETE') && !userId) {
      return send(res, 400, { error: 'User id is required.' });
    }

    if (req.method === 'PATCH') {
      if (profile.role !== 'admin') return send(res, 403, { error: 'Admin access required.' });
      const body = readBody<{ username?: string; full_name?: string; password?: string; role?: UserRole }>(req);
      const username = body.username?.trim().toLowerCase();
      const fullName = body.full_name?.trim();
      if (username !== undefined && (!username || !/^[a-z0-9._-]+$/.test(username))) {
        return send(res, 400, { error: 'Username may contain only lowercase letters, numbers, dots, underscores, and hyphens.' });
      }
      if (fullName !== undefined && !fullName) return send(res, 400, { error: 'Full name cannot be empty.' });
      if (body.role !== undefined && !roles.includes(body.role)) return send(res, 400, { error: 'Invalid user role.' });
      if (body.role && body.role !== 'admin') {
        const target = await sql.query('select role from public.profiles where id = $1 limit 1', [userId]);
        if (target[0]?.role === 'admin') {
          const admins = await sql.query("select count(*)::int as count from public.profiles where role = 'admin'");
          if (admins[0]?.count <= 1) return send(res, 400, { error: 'At least one admin account must remain.' });
        }
      }
      const assignments: string[] = [];
      const values: unknown[] = [];
      if (username !== undefined) { assignments.push(`username = $${values.length + 1}`); values.push(username); }
      if (fullName !== undefined) { assignments.push(`full_name = $${values.length + 1}`); values.push(fullName); }
      if (body.role !== undefined) { assignments.push(`role = $${values.length + 1}`); values.push(body.role); }
      if (body.password) { assignments.push(`password_hash = $${values.length + 1}`); values.push(await bcrypt.hash(body.password, 12)); }
      if (!assignments.length) return send(res, 400, { error: 'Provide at least one user field to update.' });
      assignments.push('updated_at = now()');
      values.push(userId);
      const rows = await sql.query(
        `update public.profiles set ${assignments.join(', ')} where id = $${values.length} returning id, username, full_name, role, created_at, updated_at`,
        values,
      );
      if (!rows.length) return send(res, 404, { error: 'User not found.' });
      return send(res, 200, { user: publicUser(rows[0]) });
    }

    if (req.method === 'DELETE') {
      if (profile.role !== 'admin') return send(res, 403, { error: 'Admin access required.' });
      if (userId === profile.id) return send(res, 400, { error: 'You cannot delete the account you are currently using.' });
      const target = await sql.query('select role from public.profiles where id = $1 limit 1', [userId]);
      if (!target.length) return send(res, 404, { error: 'User not found.' });
      if (target[0].role === 'admin') {
        const admins = await sql.query("select count(*)::int as count from public.profiles where role = 'admin'");
        if (admins[0]?.count <= 1) return send(res, 400, { error: 'At least one admin account must remain.' });
      }
      await sql.query('delete from public.profiles where id = $1', [userId]);
      return send(res, 200, { deleted: userId });
    }

    return methodNotAllowed(res);
  } catch (reason) {
    const message = reason instanceof Error ? reason.message : '';
    if (message.includes('duplicate key') || message.includes('profiles_username_lower_idx')) {
      return send(res, 409, { error: 'That username is already in use.' });
    }
    handleApiError(res, reason);
  }
}
