import { db, handleApiError, legacyApiDisabled, methodNotAllowed, readBody, send, type ApiRequest, type ApiResponse } from './_shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  try {
    if (req.method === 'POST') {
      const body = readBody<Record<string, unknown>>(req);
      const required = ['role_id', 'candidate_name', 'candidate_email', 'candidate_phone'];
      if (required.some((field) => typeof body[field] !== 'string' || !String(body[field]).trim())) {
        return send(res, 400, { error: 'Role, name, email and phone are required.' });
      }
      const sql = db();
      const roles = await sql.query("select id from public.roles where id = $1 and role_status in ('Open', 'In Progress')", [body.role_id]);
      if (!roles.length) return send(res, 404, { error: 'This role is no longer accepting applications.' });
      const rows = await sql.query(
        `insert into public.candidate_submissions
          (role_id, candidate_name, candidate_email, candidate_phone, resume_url, source, status, remarks)
         values ($1, $2, $3, $4, $5, 'career_portal', 'New', 'Application submitted through the careers portal')
         returning id`,
        [body.role_id, body.candidate_name, body.candidate_email, body.candidate_phone, body.resume_url ?? null],
      );
      return send(res, 201, { application: { id: rows[0].id } });
    }
    if (req.method === 'GET') {
      const sql = db();
      const rows = await sql.query("select r.id, r.job_title, r.job_location, r.experience_required, null::text as required_skills, null::text as qualifications, r.job_description, r.openings, 'Confidential client' as client_name from public.roles r where r.role_status in ('Open', 'In Progress') order by r.role_received_date desc");
      return send(res, 200, { roles: rows });
    }
    return methodNotAllowed(res);
  } catch (reason) {
    handleApiError(res, reason);
  }
}
