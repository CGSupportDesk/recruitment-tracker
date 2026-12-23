import { db, handleApiError, legacyApiDisabled, methodNotAllowed, readBody, requireAuth, send, type ApiRequest, type ApiResponse } from '../server/_shared.js';

const statuses = ['Present', 'Absent', 'Half day - first half', 'Half day - second half', 'Leave'];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  try {
    const profile = requireAuth(req);
    if (!['admin', 'hr_lead'].includes(profile.role)) return send(res, 403, { error: 'HR Lead access required.' });
    const sql = db();
    if (req.method === 'GET') {
      const date = String(req.query.date ?? new Date().toISOString().slice(0, 10));
      const rows = await sql.query("select p.id as user_id, p.full_name, p.username, p.role, a.id, a.attendance_date, coalesce(a.status, 'Absent') as status, a.remark from public.profiles p left join public.staff_attendance a on a.user_id = p.id and a.attendance_date = $1 where p.role in ('hr_lead', 'hr_executive') order by p.full_name asc", [date]);
      return send(res, 200, { attendance: rows });
    }
    if (req.method === 'POST') {
      const body = readBody<{ user_id?: string; attendance_date?: string; status?: string; remark?: string | null; records?: Array<{ user_id?: string; attendance_date?: string; status?: string; remark?: string | null }> }>(req);
      if (Array.isArray(body.records)) {
        if (!body.records.length) return send(res, 400, { error: 'At least one attendance record is required.' });
        for (const record of body.records) {
          if (!record.user_id || !record.attendance_date || !record.status || !statuses.includes(record.status)) return send(res, 400, { error: 'Every attendance record requires a user, date, and valid status.' });
          if (record.status === 'Leave' && !record.remark?.trim()) return send(res, 400, { error: 'A leave remark is required for every employee marked on leave.' });
        }
        const saved = [];
        for (const record of body.records) {
          const member = await sql.query("select id from public.profiles where id = $1 and role in ('hr_lead', 'hr_executive') limit 1", [record.user_id]);
          if (!member.length) return send(res, 400, { error: 'Attendance can only be recorded for HR team members.' });
          const rows = await sql.query('insert into public.staff_attendance (user_id, attendance_date, status, remark) values ($1, $2, $3, $4) on conflict (user_id, attendance_date) do update set status = excluded.status, remark = excluded.remark returning *', [record.user_id, record.attendance_date, record.status, record.remark?.trim() || null]);
          saved.push(rows[0]);
        }
        return send(res, 200, { attendance: saved });
      }
      if (!body.user_id || !body.attendance_date || !body.status || !statuses.includes(body.status)) return send(res, 400, { error: 'User, date, and a valid attendance status are required.' });
      if (body.status === 'Leave' && !body.remark?.trim()) return send(res, 400, { error: 'A leave remark is required.' });
      const member = await sql.query("select id from public.profiles where id = $1 and role in ('hr_lead', 'hr_executive') limit 1", [body.user_id]);
      if (!member.length) return send(res, 400, { error: 'Attendance can only be recorded for HR team members.' });
      const rows = await sql.query('insert into public.staff_attendance (user_id, attendance_date, status, remark) values ($1, $2, $3, $4) on conflict (user_id, attendance_date) do update set status = excluded.status, remark = excluded.remark returning *', [body.user_id, body.attendance_date, body.status, body.remark?.trim() || null]);
      return send(res, 200, { attendance: rows[0] });
    }
    return methodNotAllowed(res);
  } catch (reason) {
    handleApiError(res, reason);
  }
}
