import { db, handleApiError, legacyApiDisabled, methodNotAllowed, readBody, requireAuth, send, type ApiRequest, type ApiResponse } from './_shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  try {
    const profile = requireAuth(req);
    const sql = db();
    if (req.method === 'GET') {
      const page = Math.max(Number(req.query.page ?? 1) || 1, 1);
      const pageSize = Math.min(Math.max(Number(req.query.page_size ?? 500) || 500, 1), 500);
      const status = typeof req.query.status === 'string' ? req.query.status : null;
      const values: unknown[] = [];
      const predicates = ['true'];
      if (status) { values.push(status); predicates.push(`c.status = $${values.length}`); }
      if (profile.role === 'hr_executive') { values.push(profile.id); predicates.push(`c.assigned_to = $${values.length}`); }
      const where = predicates.join(' and ');
      const count = await sql.query(`select count(*)::int as total from public.candidate_submissions c where ${where}`, values);
      const rows = await sql.query(`select c.id, c.id as candidate_id, c.role_id, c.candidate_name, c.status, c.interview_date, c.interview_comments, c.assigned_to, r.job_title as role_title from public.candidate_submissions c left join public.roles r on r.id = c.role_id where ${where} order by c.date_shared desc limit $${values.length + 1} offset $${values.length + 2}`, [...values, pageSize, (page - 1) * pageSize]);
      return send(res, 200, { applications: rows, total: count[0]?.total ?? 0, page, page_size: pageSize });
    }
    if (req.method === 'PATCH') {
      const id = typeof req.query.id === 'string' ? req.query.id : null;
      if (!id) return send(res, 400, { error: 'Application id is required.' });
      const body = readBody<Record<string, unknown>>(req);
      const allowed = ['status', 'interview_date', 'interview_comments'];
      const entries = Object.entries(body).filter(([key, value]) => allowed.includes(key) && value !== undefined);
      if (!entries.length) return send(res, 400, { error: 'No application changes supplied.' });
      const assignments = entries.map(([key], index) => `${key} = $${index + 1}`).join(', ');
      const rows = await sql.query(`update public.candidate_submissions set ${assignments} where id = $${entries.length + 1} returning *`, [...entries.map(([, value]) => value), id]);
      if (!rows.length) return send(res, 404, { error: 'Application not found.' });
      return send(res, 200, { application: rows[0] });
    }
    return methodNotAllowed(res);
  } catch (reason) { handleApiError(res, reason); }
}
