import { continuityId, ensureContinuityTables, handleApiError, legacyApiDisabled, methodNotAllowed, readBody, requireAuth, send, type ApiRequest, type ApiResponse } from './_shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  try {
    const profile = requireAuth(req);
    const sql = await ensureContinuityTables();
    const id = typeof req.query.id === 'string' ? req.query.id : null;
    if (req.method === 'GET') {
      const page = Math.max(Number(req.query.page ?? 1) || 1, 1);
      const pageSize = Math.min(Math.max(Number(req.query.page_size ?? 50) || 50, 1), 100);
      const scope = profile.role === 'hr_executive' ? 'and s.submitted_by = $1' : '';
      const values: unknown[] = profile.role === 'hr_executive' ? [profile.id] : [];
      const count = await sql.query(`select count(*)::int as total from public.client_submissions s where true ${scope}`, values);
      const rows = await sql.query(`select s.* from public.client_submissions s where true ${scope} order by s.submitted_at desc limit $${values.length + 1} offset $${values.length + 2}`, [...values, pageSize, (page - 1) * pageSize]);
      return send(res, 200, { submissions: rows, total: count[0]?.total ?? 0, page, page_size: pageSize });
    }
    if (req.method === 'POST') {
      const body = readBody<Record<string, unknown>>(req);
      if (!body.candidate_id || !body.role_id || !body.candidate_summary) return send(res, 400, { error: 'Candidate, role and summary are required.' });
      if (profile.role === 'hr_executive') {
        const visible = await sql.query('select id from public.candidate_submissions where id = $1 and assigned_to = $2 limit 1', [body.candidate_id, profile.id]);
        if (!visible.length) return send(res, 403, { error: 'You can only submit candidates assigned to you.' });
      }
      const duplicate = await sql.query('select id from public.client_submissions where candidate_id = $1 and role_id = $2 limit 1', [body.candidate_id, body.role_id]);
      if (duplicate.length) return send(res, 409, { error: 'This candidate has already been submitted for this role.' });
      const rows = await sql.query(`insert into public.client_submissions (id,candidate_id,role_id,client_id,submitted_by,candidate_summary)
        values ($1,$2,$3,$4,$5,$6) returning *`, [continuityId(), body.candidate_id, body.role_id, body.client_id ?? null, profile.id, String(body.candidate_summary).trim()]);
      return send(res, 201, rows[0]);
    }
    if (req.method === 'PATCH') {
      if (!id) return send(res, 400, { error: 'Submission id is required.' });
      if (!['admin', 'hr_lead'].includes(profile.role)) return send(res, 403, { error: 'HR Lead access required.' });
      const body = readBody<Record<string, unknown>>(req);
      const rows = await sql.query('update public.client_submissions set client_response = coalesce($1, client_response), response_status = coalesce($2, response_status), response_at = now() where id = $3 returning *', [body.client_response ?? null, body.response_status ?? null, id]);
      if (!rows.length) return send(res, 404, { error: 'Submission not found.' });
      return send(res, 200, { submission: rows[0] });
    }
    return methodNotAllowed(res);
  } catch (reason) { handleApiError(res, reason); }
}
