import { db, deleteRow, handleApiError, legacyApiDisabled, methodNotAllowed, readBody, requireAuth, send, updateRow, type ApiRequest, type ApiResponse } from '../server/_shared.js';

const fields = ['role_id', 'candidate_name', 'candidate_email', 'candidate_phone', 'date_shared', 'status', 'remarks', 'resume_url', 'source', 'assigned_to', 'interview_comments', 'interview_date'];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  const id = String(req.query.id ?? '');

  try {
    const profile = requireAuth(req);

    if (!id) {
      return send(res, 400, { error: 'Candidate id is required.' });
    }

    if (req.method === 'PATCH') {
      const payload = readBody(req);
      if (profile.role === 'hr_executive') {
        const sql = db();
        const rows = await sql.query('select id from public.candidate_submissions where id = $1 and assigned_to = $2', [id, profile.id]);
        if (!rows.length) return send(res, 403, { error: 'You can only update candidates assigned to you.' });
        delete payload.assigned_to;
      }
      if (payload.assigned_to === 'auto') {
        if (!['admin', 'hr_lead'].includes(profile.role)) return send(res, 403, { error: 'HR Lead access required for automatic assignment.' });
        const sql = db();
        const available = await sql.query("select p.id from public.profiles p left join public.staff_attendance a on a.user_id = p.id and a.attendance_date = current_date left join public.candidate_submissions c on c.assigned_to = p.id and c.status not in ('Rejected', 'Selected') where p.role = 'hr_executive' and a.status in ('Present', 'Half day - first half', 'Half day - second half') group by p.id, p.full_name order by count(c.id) asc, p.full_name asc limit 1");
        if (!available.length) return send(res, 409, { error: 'No available HR Executive is marked present today.' });
        payload.assigned_to = available[0].id;
        if (payload.status === 'New') payload.status = 'Assigned';
      }
      if (payload.assigned_to) {
        const sql = db();
        const assignee = await sql.query("select id from public.profiles where id = $1 and role = 'hr_executive' limit 1", [payload.assigned_to]);
        if (!assignee.length) return send(res, 400, { error: 'Candidates can only be assigned to an HR Executive.' });
      }
      const row = await updateRow('candidate_submissions', id, payload, fields);
      return send(res, 200, { candidate: row });
    }

    if (req.method === 'DELETE') {
      if (profile.role === 'hr_executive') {
        const sql = db();
        const rows = await sql.query('select id from public.candidate_submissions where id = $1 and assigned_to = $2', [id, profile.id]);
        if (!rows.length) return send(res, 403, { error: 'You can only delete candidates assigned to you.' });
      }
      await deleteRow('candidate_submissions', id);
      return send(res, 200, { ok: true });
    }

    return methodNotAllowed(res);
  } catch (reason) {
    handleApiError(res, reason);
  }
}
