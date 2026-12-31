import { afterEach, describe, expect, it, vi } from 'vitest';
import { legacyApiDisabled } from './_shared';

const originalEnv = { ...process.env };

function response() {
  return { status: vi.fn().mockReturnThis(), json: vi.fn() };
}

afterEach(() => {
  vi.restoreAllMocks();
  process.env = { ...originalEnv };
});

describe('legacy Vercel API guard', () => {
  it('allows local development without a Vercel marker', () => {
    delete process.env.VERCEL;
    delete process.env.VERCEL_ENV;
    const res = response();

    expect(legacyApiDisabled({ headers: {}, query: {} }, res)).toBe(false);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('blocks Vercel preview deployments by default', () => {
    process.env.VERCEL_ENV = 'preview';
    const res = response();

    expect(legacyApiDisabled({ headers: {}, query: {} }, res)).toBe(true);
    expect(res.status).toHaveBeenCalledWith(410);
  });

  it('allows an explicit exception for a controlled preview migration', () => {
    process.env.VERCEL_ENV = 'preview';
    process.env.ALLOW_LEGACY_VERCEL_API = '1';
    const res = response();

    expect(legacyApiDisabled({ headers: {}, query: {} }, res)).toBe(false);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('never allows the legacy data plane on production, even with the exception flag', () => {
    process.env.VERCEL_ENV = 'production';
    process.env.ALLOW_LEGACY_VERCEL_API = '1';
    const res = response();

    expect(legacyApiDisabled({ headers: {}, query: {} }, res)).toBe(true);
    expect(res.status).toHaveBeenCalledWith(410);
  });

  it('fails closed when Vercel is detected without an environment name', () => {
    process.env.VERCEL = '1';
    process.env.ALLOW_LEGACY_VERCEL_API = '1';
    delete process.env.VERCEL_ENV;
    const res = response();

    expect(legacyApiDisabled({ headers: {}, query: {} }, res)).toBe(true);
    expect(res.status).toHaveBeenCalledWith(410);
  });
});
