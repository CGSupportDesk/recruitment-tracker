import { db, handleApiError, methodNotAllowed, send, type ApiRequest, type ApiResponse } from './_shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    if (req.method === 'POST') return send(res, 410, { error: 'Career applications have moved to the private Oracle career API.' });
    if (req.method === 'GET') {
      const sql = db();
      const rows = await sql.query("select r.id, r.job_title, r.job_location, r.experience_required, r.job_description, r.openings, c.client_name from public.roles r join public.clients c on c.id = r.client_id where r.role_status in ('Open', 'In Progress') order by r.role_received_date desc");
      return send(res, 200, { roles: rows });
    }
    return methodNotAllowed(res);
  } catch (reason) {
    handleApiError(res, reason);
  }
}
