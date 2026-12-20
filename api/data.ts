import { db, handleApiError, legacyApiDisabled, methodNotAllowed, normalizeRows, requireAuth, send, type ApiRequest, type ApiResponse } from './_shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  if (req.method !== 'GET') return methodNotAllowed(res);

  try {
    const profile = requireAuth(req);
    const sql = db();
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
