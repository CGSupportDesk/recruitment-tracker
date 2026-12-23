import crypto from 'node:crypto';
import { handleApiError, legacyApiDisabled, methodNotAllowed, readBody, send, type ApiRequest, type ApiResponse } from '../../server/_shared.js';

const MAX_INLINE_RESUME_BYTES = 2 * 1024 * 1024;

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  try {
    if (req.method !== 'POST') return methodNotAllowed(res);
    const body = readBody<Record<string, unknown>>(req);
    const data = typeof body.data === 'string' ? body.data : '';
    const filename = typeof body.filename === 'string' ? body.filename : 'resume';
    if (!data.startsWith('data:') || Buffer.byteLength(data, 'utf8') > MAX_INLINE_RESUME_BYTES) {
      return send(res, 413, { error: 'Resume must be a valid inline file smaller than 2 MB in continuity mode.' });
    }
    return send(res, 201, { url: data, application_token: crypto.randomBytes(16).toString('hex'), filename });
  } catch (reason) {
    handleApiError(res, reason);
  }
}
