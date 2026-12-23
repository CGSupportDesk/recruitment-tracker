import { db, handleApiError, insertRow, legacyApiDisabled, methodNotAllowed, readBody, requireAuth, send, type ApiRequest, type ApiResponse } from '../../server/_shared.js';

const fields = ['role_id', 'candidate_name', 'candidate_email', 'candidate_phone', 'date_shared', 'status', 'remarks', 'resume_url', 'source', 'assigned_to', 'interview_comments', 'interview_date'];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  try {
    const profile = requireAuth(req);
    if (req.method === 'GET') {
      const sql = db();
      const rows = profile.role === 'hr_executive'
        ? await sql.query('select c.*, p.full_name as assigned_name from public.candidate_submissions c left join public.profiles p on p.id = c.assigned_to where c.assigned_to = $1 order by c.date_shared desc', [profile.id])
        : await sql.query('select c.*, p.full_name as assigned_name from public.candidate_submissions c left join public.profiles p on p.id = c.assigned_to order by c.date_shared desc');
      return send(res, 200, { candidates: rows });
    }
    if (req.method === 'POST') {
      const payload = readBody<Record<string, unknown>>(req);
      if (profile.role === 'hr_executive') payload.assigned_to = profile.id;
      const row = await insertRow('candidate_submissions', payload, fields);
      return send(res, 201, { candidate: row });
    }
    return methodNotAllowed(res);
  } catch (reason) {
    handleApiError(res, reason);
  }
}
