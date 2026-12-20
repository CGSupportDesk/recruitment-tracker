import { describe, expect, it, vi } from 'vitest';
import { handleApiError, type ApiResponse } from './_shared';

function response() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  } as unknown as ApiResponse & { status: ReturnType<typeof vi.fn>; json: ReturnType<typeof vi.fn> };
}

describe('legacy API error handling', () => {
  it('maps expired JWTs to a generic 401 response', () => {
    const res = response();
    const error = Object.assign(new Error('jwt expired'), { name: 'TokenExpiredError' });

    handleApiError(res, error);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required.' });
  });

  it('keeps admin authorization failures as 403 responses', () => {
    const res = response();

    handleApiError(res, new Error('Admin access required.'));

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ error: 'Admin access required.' });
  });
});
