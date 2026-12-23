import { deleteRow, handleApiError, insertRow, legacyApiDisabled, methodNotAllowed, readBody, requireAuth, send, updateRow, type ApiRequest, type ApiResponse } from '../../server/_shared.js';

const fields = ['client_name', 'onboarding_date', 'contact_person', 'contact_email', 'contact_phone', 'client_status', 'notes'];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  try {
    const profile = requireAuth(req);
    if (req.method !== 'GET' && !['admin', 'hr_lead'].includes(profile.role)) return send(res, 403, { error: 'HR Lead access required.' });
    const id = String(req.query.id ?? '');
    if (req.method === 'POST') return send(res, 201, { client: await insertRow('clients', readBody(req), fields) });
    if (!id) return send(res, 400, { error: 'Client id is required.' });
    if (req.method === 'PATCH') return send(res, 200, { client: await updateRow('clients', id, readBody(req), fields) });
    if (req.method === 'DELETE') { await deleteRow('clients', id); return send(res, 200, { ok: true }); }
    return methodNotAllowed(res);
  } catch (reason) {
    handleApiError(res, reason);
  }
}
