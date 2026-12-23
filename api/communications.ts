import { ensureContinuityTables, continuityId, handleApiError, legacyApiDisabled, methodNotAllowed, readBody, requireAuth, send, type ApiRequest, type ApiResponse } from './_shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  try {
    const profile = requireAuth(req);
    const sql = await ensureContinuityTables();
    if (req.method === 'GET') {
      const candidateId = typeof req.query.candidate_id === 'string' ? req.query.candidate_id : null;
      const clientId = typeof req.query.client_id === 'string' ? req.query.client_id : null;
      const limit = Math.min(Math.max(Number(req.query.limit ?? 100) || 100, 1), 500);
      const offset = Math.max(Number(req.query.offset ?? 0) || 0, 0);
      const rows = await sql.query(`select m.* from public.continuity_communications m
        where ($1::uuid is null or m.candidate_id = $1) and ($2::uuid is null or m.client_id = $2)
        and ($3 <> 'hr_executive' or m.created_by = $4) order by m.contact_at desc nulls last, m.created_at desc limit $5 offset $6`, [candidateId, clientId, profile.role, profile.id, limit, offset]);
      return send(res, 200, rows);
    }
    if (req.method === 'POST') {
      const body = readBody<Record<string, unknown>>(req);
      const candidateId = body.candidate_id ? String(body.candidate_id) : null;
      const clientId = body.client_id ? String(body.client_id) : null;
      if (!candidateId && !clientId) return send(res, 400, { error: 'A candidate or client is required.' });
      if (!body.summary || !body.channel || !body.direction) return send(res, 400, { error: 'Channel, direction and summary are required.' });
      if (profile.role === 'hr_executive' && candidateId) {
        const visible = await sql.query('select id from public.candidate_submissions where id = $1 and assigned_to = $2 limit 1', [candidateId, profile.id]);
        if (!visible.length) return send(res, 403, { error: 'You can only record notes for candidates assigned to you.' });
      }
      const rows = await sql.query(`insert into public.continuity_communications
        (id, candidate_id, client_id, channel, direction, summary, contact_at, external_reference, created_by)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`, [continuityId(), candidateId, clientId, String(body.channel), String(body.direction), String(body.summary).trim(), body.contact_at ?? null, body.external_reference ?? null, profile.id]);
      return send(res, 201, rows[0]);
    }
    return methodNotAllowed(res);
  } catch (reason) { handleApiError(res, reason); }
}
