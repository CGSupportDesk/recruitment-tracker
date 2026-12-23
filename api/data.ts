import { continuityId, db, ensureContinuityTables, handleApiError, legacyApiDisabled, methodNotAllowed, normalizeRows, readBody, requireAuth, send, type ApiRequest, type ApiResponse } from './_shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;

  try {
    const profile = requireAuth(req);
    const sql = db();
    const resource = typeof req.query.resource === 'string' ? req.query.resource : '';
    if (resource) {
      const continuitySql = await ensureContinuityTables();
      if (resource === 'applications' && req.method === 'GET') {
        const page = Math.max(Number(req.query.page ?? 1) || 1, 1);
        const pageSize = Math.min(Math.max(Number(req.query.page_size ?? 500) || 500, 1), 500);
        const values: unknown[] = [];
        const predicates = ['true'];
        if (typeof req.query.status === 'string') { values.push(req.query.status); predicates.push(`c.status = $${values.length}`); }
        if (profile.role === 'hr_executive') { values.push(profile.id); predicates.push(`c.assigned_to = $${values.length}`); }
        const where = predicates.join(' and ');
        const count = await sql.query(`select count(*)::int as total from public.candidate_submissions c where ${where}`, values);
        const rows = await sql.query(`select c.id, c.id as candidate_id, c.role_id, c.candidate_name, c.status, c.interview_date, c.interview_comments, c.assigned_to, r.job_title as role_title from public.candidate_submissions c left join public.roles r on r.id = c.role_id where ${where} order by c.date_shared desc limit $${values.length + 1} offset $${values.length + 2}`, [...values, pageSize, (page - 1) * pageSize]);
        return send(res, 200, { applications: rows, total: count[0]?.total ?? 0, page, page_size: pageSize });
      }
      if (resource === 'client-submissions') {
        const id = typeof req.query.id === 'string' ? req.query.id : null;
        if (req.method === 'GET') {
          const page = Math.max(Number(req.query.page ?? 1) || 1, 1);
          const pageSize = Math.min(Math.max(Number(req.query.page_size ?? 50) || 50, 1), 100);
          const values: unknown[] = profile.role === 'hr_executive' ? [profile.id] : [];
          const scope = profile.role === 'hr_executive' ? 'where s.submitted_by = $1' : '';
          const count = await continuitySql.query(`select count(*)::int as total from public.client_submissions s ${scope}`, values);
          const rows = await continuitySql.query(`select s.* from public.client_submissions s ${scope} order by s.submitted_at desc limit $${values.length + 1} offset $${values.length + 2}`, [...values, pageSize, (page - 1) * pageSize]);
          return send(res, 200, { submissions: rows, total: count[0]?.total ?? 0, page, page_size: pageSize });
        }
        if (req.method === 'POST') {
          const body = readBody<Record<string, unknown>>(req);
          if (!body.candidate_id || !body.role_id || !body.candidate_summary) return send(res, 400, { error: 'Candidate, role and summary are required.' });
          if (profile.role === 'hr_executive') {
            const visible = await sql.query('select id from public.candidate_submissions where id = $1 and assigned_to = $2 limit 1', [body.candidate_id, profile.id]);
            if (!visible.length) return send(res, 403, { error: 'You can only submit candidates assigned to you.' });
          }
          const duplicate = await continuitySql.query('select id from public.client_submissions where candidate_id = $1 and role_id = $2 limit 1', [body.candidate_id, body.role_id]);
          if (duplicate.length) return send(res, 409, { error: 'This candidate has already been submitted for this role.' });
          const rows = await continuitySql.query('insert into public.client_submissions (id,candidate_id,role_id,client_id,submitted_by,candidate_summary) values ($1,$2,$3,$4,$5,$6) returning *', [continuityId(), body.candidate_id, body.role_id, body.client_id ?? null, profile.id, String(body.candidate_summary).trim()]);
          return send(res, 201, rows[0]);
        }
        if (req.method === 'PATCH') {
          if (!id) return send(res, 400, { error: 'Submission id is required.' });
          if (!['admin', 'hr_lead'].includes(profile.role)) return send(res, 403, { error: 'HR Lead access required.' });
          const body = readBody<Record<string, unknown>>(req);
          const rows = await continuitySql.query('update public.client_submissions set client_response = coalesce($1, client_response), response_status = coalesce($2, response_status), response_at = now() where id = $3 returning *', [body.client_response ?? null, body.response_status ?? null, id]);
          if (!rows.length) return send(res, 404, { error: 'Submission not found.' });
          return send(res, 200, { submission: rows[0] });
        }
      }
      if (resource === 'communications') {
        if (req.method === 'GET') {
          const candidateId = typeof req.query.candidate_id === 'string' ? req.query.candidate_id : null;
          const clientId = typeof req.query.client_id === 'string' ? req.query.client_id : null;
          const limit = Math.min(Math.max(Number(req.query.limit ?? 100) || 100, 1), 500);
          const offset = Math.max(Number(req.query.offset ?? 0) || 0, 0);
          const rows = await continuitySql.query('select m.* from public.continuity_communications m where ($1::uuid is null or m.candidate_id = $1) and ($2::uuid is null or m.client_id = $2) and ($3 <> \'hr_executive\' or m.created_by = $4) order by m.contact_at desc nulls last, m.created_at desc limit $5 offset $6', [candidateId, clientId, profile.role, profile.id, limit, offset]);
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
          const rows = await continuitySql.query('insert into public.continuity_communications (id,candidate_id,client_id,channel,direction,summary,contact_at,external_reference,created_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *', [continuityId(), candidateId, clientId, String(body.channel), String(body.direction), String(body.summary).trim(), body.contact_at ?? null, body.external_reference ?? null, profile.id]);
          return send(res, 201, rows[0]);
        }
      }
      if (resource === 'placements') {
        const id = typeof req.query.id === 'string' ? req.query.id : null;
        if (req.method === 'GET') {
          const page = Math.max(Number(req.query.page ?? 1) || 1, 1);
          const pageSize = Math.min(Math.max(Number(req.query.page_size ?? 50) || 50, 1), 100);
          const values: unknown[] = profile.role === 'hr_executive' ? [profile.id] : [];
          const scope = profile.role === 'hr_executive' ? 'where p.candidate_id in (select id from public.candidate_submissions where assigned_to = $1)' : '';
          const count = await continuitySql.query(`select count(*)::int as total from public.continuity_placements p ${scope}`, values);
          const rows = await continuitySql.query(`select p.* from public.continuity_placements p ${scope} order by p.created_at desc limit $${values.length + 1} offset $${values.length + 2}`, [...values, pageSize, (page - 1) * pageSize]);
          return send(res, 200, { placements: rows, total: count[0]?.total ?? 0, page, page_size: pageSize });
        }
        if (req.method === 'POST') {
          if (profile.role === 'hr_executive') return send(res, 403, { error: 'HR Lead access required.' });
          const body = readBody<Record<string, unknown>>(req);
          if (!body.candidate_id || !body.role_id) return send(res, 400, { error: 'Candidate and role are required.' });
          const rows = await continuitySql.query('insert into public.continuity_placements (id,candidate_id,role_id,client_id,status,created_by) values ($1,$2,$3,$4,$5,$6) returning *', [continuityId(), body.candidate_id, body.role_id, body.client_id ?? null, body.status ?? 'Offer extended', profile.id]);
          return send(res, 201, { placement: rows[0] });
        }
        if (req.method === 'PATCH') {
          if (!id) return send(res, 400, { error: 'Placement id is required.' });
          const body = readBody<Record<string, unknown>>(req);
          const allowed = ['status','offer_date','joining_date','placement_date','replacement_until','salary','fee_amount','invoice_number','invoice_status','invoice_date','payment_due_date','payment_received_date','payment_amount','notes'];
          const entries = Object.entries(body).filter(([key, value]) => allowed.includes(key) && value !== undefined);
          if (!entries.length) return send(res, 400, { error: 'No placement changes supplied.' });
          const assignments = entries.map(([key], index) => `${key} = $${index + 1}`).join(', ');
          const rows = await continuitySql.query(`update public.continuity_placements set ${assignments} where id = $${entries.length + 1} returning *`, [...entries.map(([, value]) => value), id]);
          if (!rows.length) return send(res, 404, { error: 'Placement not found.' });
          return send(res, 200, { placement: rows[0] });
        }
      }
      return methodNotAllowed(res);
    }
    if (req.method !== 'GET') return methodNotAllowed(res);
    const [clients, roles, candidates] = await Promise.all([
      profile.role === 'hr_executive'
        ? sql.query('select c.* from public.clients c where c.id in (select r.client_id from public.roles r join public.candidate_submissions cs on cs.role_id = r.id where cs.assigned_to = $1) order by c.onboarding_date desc', [profile.id])
        : sql.query('select * from public.clients order by onboarding_date desc'),
      profile.role === 'hr_executive'
        ? sql.query('select r.* from public.roles r where r.id in (select cs.role_id from public.candidate_submissions cs where cs.assigned_to = $1) order by r.role_received_date desc', [profile.id])
        : sql.query('select * from public.roles order by role_received_date desc'),
      profile.role === 'hr_executive'
        ? sql.query('select c.*, p.full_name as assigned_name from public.candidate_submissions c left join public.profiles p on p.id = c.assigned_to where c.assigned_to = $1 order by c.date_shared desc', [profile.id])
        : sql.query('select c.*, p.full_name as assigned_name from public.candidate_submissions c left join public.profiles p on p.id = c.assigned_to order by c.date_shared desc'),
    ]);

    const normalizedClients = normalizeRows(clients);
    const normalizedRoles = normalizeRows(roles);
    if (profile.role === 'hr_executive') {
      for (const client of normalizedClients) {
        client.contact_person = null;
        client.contact_email = null;
        client.contact_phone = null;
        client.notes = null;
      }
      for (const role of normalizedRoles) role.internal_notes = null;
    }
    send(res, 200, { clients: normalizedClients, roles: normalizedRoles, candidates: normalizeRows(candidates) });
  } catch (reason) {
    handleApiError(res, reason);
  }
}
