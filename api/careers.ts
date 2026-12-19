import { put } from '@vercel/blob';
import { db, handleApiError, methodNotAllowed, readBody, send, type ApiRequest, type ApiResponse } from './_shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    const sql = db();
    if (req.method === 'POST' && req.query.upload === '1') {
      const body = readBody<{ filename?: string; content_type?: string; data?: string }>(req);
      if (!body.filename || !body.data) return send(res, 400, { error: 'Resume file is required.' });
      const match = body.data.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) return send(res, 400, { error: 'Invalid resume file.' });
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 5 * 1024 * 1024) return send(res, 413, { error: 'Resume must be 5MB or smaller.' });
      const safeName = body.filename.replace(/[^a-zA-Z0-9._-]/g, '-');
      const blob = await put(`resumes/${Date.now()}-${safeName}`, buffer, { access: 'public', contentType: body.content_type || match[1], addRandomSuffix: false });
      return send(res, 201, { url: blob.url });
    }
    if (req.method === 'GET') {
      const rows = await sql.query("select r.id, r.job_title, r.job_location, r.experience_required, r.job_description, r.openings, c.client_name from public.roles r join public.clients c on c.id = r.client_id where r.role_status in ('Open', 'In Progress') order by r.role_received_date desc");
      return send(res, 200, { roles: rows });
    }
    if (req.method === 'POST') {
      const body = readBody<{ role_id?: string; candidate_name?: string; candidate_email?: string; candidate_phone?: string; resume_url?: string | null }>(req);
      if (!body.role_id || !body.candidate_name?.trim() || !body.candidate_email?.trim() || !body.resume_url) return send(res, 400, { error: 'Role, name, email, and resume are required.' });
      const roles = await sql.query("select id from public.roles where id = $1 and role_status in ('Open', 'In Progress')", [body.role_id]);
      if (!roles.length) return send(res, 400, { error: 'That role is no longer accepting applications.' });
      const rows = await sql.query("insert into public.candidate_submissions (role_id, candidate_name, candidate_email, candidate_phone, date_shared, status, source, resume_url) values ($1, $2, $3, $4, current_date, 'New', 'career_portal', $5) returning id, candidate_name, status", [body.role_id, body.candidate_name.trim(), body.candidate_email.trim().toLowerCase(), body.candidate_phone?.trim() || null, body.resume_url]);
      return send(res, 201, { candidate: rows[0] });
    }
    return methodNotAllowed(res);
  } catch (reason) {
    handleApiError(res, reason);
  }
}
