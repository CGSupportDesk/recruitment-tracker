import { deleteRow, handleApiError, insertRow, legacyApiDisabled, methodNotAllowed, readBody, requireAuth, send, updateRow, type ApiRequest, type ApiResponse } from '../../server/_shared.js';

const fields = [
  'client_id',
  'job_title',
  'role_received_date',
  'budget',
  'openings',
  'experience_required',
  'required_skills',
  'job_location',
  'qualifications',
  'priority',
  'role_status',
  'job_description',
  'internal_notes',
];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  try {
    const profile = requireAuth(req);
    if (req.method !== 'GET' && !['admin', 'hr_lead'].includes(profile.role)) return send(res, 403, { error: 'HR Lead access required.' });
    const id = String(req.query.id ?? '');
    if (req.method === 'POST') return send(res, 201, { role: await insertRow('roles', readBody(req), fields) });
    if (!id) return send(res, 400, { error: 'Role id is required.' });
    if (req.method === 'PATCH') return send(res, 200, { role: await updateRow('roles', id, readBody(req), fields) });
    if (req.method === 'DELETE') { await deleteRow('roles', id); return send(res, 200, { ok: true }); }
    return methodNotAllowed(res);
  } catch (reason) {
    handleApiError(res, reason);
  }
}
