import { handleApiError, legacyApiDisabled, methodNotAllowed, requireAuth, send, type ApiRequest, type ApiResponse } from '../../server/_shared.js';

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  if (req.method !== 'GET') return methodNotAllowed(res);

  try {
    const profile = requireAuth(req);
    send(res, 200, { profile });
  } catch (reason) {
    handleApiError(res, reason);
  }
}
