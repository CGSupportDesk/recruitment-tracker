import { db, handleApiError, methodNotAllowed, normalizeRows, requireAuth, send, type ApiRequest, type ApiResponse } from './_shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res);

  try {
    const profile = requireAuth(req);
    const sql = db();
    const [clients, roles, candidates] = await Promise.all([
      sql.query('select * from public.clients order by onboarding_date desc'),
      sql.query('select * from public.roles order by role_received_date desc'),
      profile.role === 'hr_executive'
        ? sql.query('select c.*, p.full_name as assigned_name from public.candidate_submissions c left join public.profiles p on p.id = c.assigned_to where c.assigned_to = $1 order by c.date_shared desc', [profile.id])
        : sql.query('select c.*, p.full_name as assigned_name from public.candidate_submissions c left join public.profiles p on p.id = c.assigned_to order by c.date_shared desc'),
    ]);

    send(res, 200, { clients: normalizeRows(clients), roles: normalizeRows(roles), candidates: normalizeRows(candidates) });
  } catch (reason) {
    handleApiError(res, reason);
  }
}
