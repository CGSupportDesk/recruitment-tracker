import { continuityId, ensureContinuityTables, handleApiError, legacyApiDisabled, methodNotAllowed, readBody, requireAuth, send, type ApiRequest, type ApiResponse } from './_shared.js';

const fields = ['status','offer_date','joining_date','placement_date','replacement_until','salary','fee_amount','invoice_number','invoice_status','invoice_date','payment_due_date','payment_received_date','payment_amount','notes'];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  try {
    const profile = requireAuth(req);
    const sql = await ensureContinuityTables();
    const id = typeof req.query.id === 'string' ? req.query.id : null;
    if (req.method === 'GET') {
      const page = Math.max(Number(req.query.page ?? 1) || 1, 1);
      const pageSize = Math.min(Math.max(Number(req.query.page_size ?? 50) || 50, 1), 100);
      const values: unknown[] = profile.role === 'hr_executive' ? [profile.id] : [];
      const scope = profile.role === 'hr_executive' ? 'where candidate_id in (select id from public.candidate_submissions where assigned_to = $1)' : '';
      const count = await sql.query(`select count(*)::int as total from public.continuity_placements ${scope}`, values);
      const rows = await sql.query(`select p.* from public.continuity_placements p ${scope} order by p.created_at desc limit $${values.length + 1} offset $${values.length + 2}`, [...values, pageSize, (page - 1) * pageSize]);
      return send(res, 200, { placements: rows, total: count[0]?.total ?? 0, page, page_size: pageSize });
    }
    if (req.method === 'POST') {
      if (profile.role === 'hr_executive') return send(res, 403, { error: 'HR Lead access required.' });
      const body = readBody<Record<string, unknown>>(req);
      if (!body.candidate_id || !body.role_id) return send(res, 400, { error: 'Candidate and role are required.' });
      const rows = await sql.query(`insert into public.continuity_placements (id,candidate_id,role_id,client_id,status,created_by) values ($1,$2,$3,$4,$5,$6) returning *`, [continuityId(), body.candidate_id, body.role_id, body.client_id ?? null, body.status ?? 'Offer extended', profile.id]);
      return send(res, 201, { placement: rows[0] });
    }
    if (req.method === 'PATCH') {
      if (!id) return send(res, 400, { error: 'Placement id is required.' });
      const body = readBody<Record<string, unknown>>(req);
      const cleaned = Object.fromEntries(fields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]]));
      const columns = Object.keys(cleaned);
      if (!columns.length) return send(res, 400, { error: 'No placement changes supplied.' });
      const assignments = columns.map((column, index) => `${column} = $${index + 1}`).join(', ');
      const rows = await sql.query(`update public.continuity_placements set ${assignments} where id = $${columns.length + 1} returning *`, [...Object.values(cleaned), id]);
      if (!rows.length) return send(res, 404, { error: 'Placement not found.' });
      return send(res, 200, { placement: rows[0] });
    }
    return methodNotAllowed(res);
  } catch (reason) { handleApiError(res, reason); }
}
