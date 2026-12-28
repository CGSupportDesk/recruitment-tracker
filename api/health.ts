import { isConfigured, legacyApiDisabled, send, type ApiRequest, type ApiResponse } from '../server/_shared.js';

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  send(res, 200, {
    configured: isConfigured,
    provider: 'legacy-neon',
    legacy: true,
    authoritative_provider: 'oracle',
    authoritative_api_origin: 'https://api.theclosinggap.net',
  });
}
