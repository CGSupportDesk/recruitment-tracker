import { describe, expect, it, vi } from 'vitest';
import { handleApiError, isMissingColumnError, legacyApiDisabled, type ApiRequest, type ApiResponse } from '../server/_shared.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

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

  it('recognizes PostgreSQL undefined-column errors for compatibility fallbacks', () => {
    expect(isMissingColumnError(Object.assign(new Error('undefined column'), { code: '42703' }))).toBe(true);
    expect(isMissingColumnError(Object.assign(new Error('other database error'), { code: '23505' }))).toBe(false);
  });
});

describe('legacy production guard', () => {
  it('fails closed when compatibility mode is explicitly disabled', () => {
    const res = response();
    const req = { headers: {}, query: {} } as ApiRequest;
    vi.stubEnv('DISABLE_LEGACY_VERCEL_API', '1');

    expect(legacyApiDisabled(req, res)).toBe(true);
    expect(res.status).toHaveBeenCalledWith(410);
    expect(res.json).toHaveBeenCalledWith({ error: 'Legacy Vercel API is disabled; use the Oracle API.' });
    vi.unstubAllEnvs();
  });

  it('fails closed by default in Vercel production', () => {
    const req = { headers: {}, query: {} } as ApiRequest;
    const res = response();
    vi.stubEnv('VERCEL_ENV', 'production');

    expect(legacyApiDisabled(req, res)).toBe(true);
    expect(res.status).toHaveBeenCalledWith(410);
    vi.unstubAllEnvs();
  });

  it('does not allow a production compatibility exception', () => {
    const req = { headers: {}, query: {} } as ApiRequest;
    const res = response();
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('ALLOW_LEGACY_VERCEL_API', '1');

    expect(legacyApiDisabled(req, res)).toBe(true);
    expect(res.status).toHaveBeenCalledWith(410);
    vi.unstubAllEnvs();
  });

  it('fails closed when Vercel is present without VERCEL_ENV', () => {
    const req = { headers: {}, query: {} } as ApiRequest;
    const res = response();
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('ALLOW_LEGACY_VERCEL_API', '1');
    vi.stubEnv('VERCEL_ENV', '');

    expect(legacyApiDisabled(req, res)).toBe(true);
    expect(res.status).toHaveBeenCalledWith(410);
    vi.unstubAllEnvs();
  });

  it('keeps compatibility mode available during local development', () => {
    const req = { headers: {}, query: {} } as ApiRequest;
    const res = response();
    vi.unstubAllEnvs();
    expect(legacyApiDisabled(req, res)).toBe(false);
  });

  it('labels the compatibility health surface as legacy Neon', () => {
    const source = readFileSync(resolve(process.cwd(), 'api/health.ts'), 'utf8');

    expect(source).toContain("provider: 'legacy-neon'");
    expect(source).toContain('authoritative_provider: \'oracle\'');
  });
});

describe('legacy schema compatibility', () => {
  it('adds the role fields required by explainable matching', () => {
    const migration = readFileSync(resolve(process.cwd(), 'neon/migrations/202610120005_role_matching_fields.sql'), 'utf8');

    expect(migration).toContain('add column if not exists required_skills text');
    expect(migration).toContain('add column if not exists qualifications text');
  });

  it('scopes aggregate dashboard clients and roles for HR Executives', () => {
    const source = readFileSync(resolve(process.cwd(), 'api/data.ts'), 'utf8');

    expect(source).toContain("where c.id in (select r.client_id from public.roles r join public.candidate_submissions cs on cs.role_id = r.id where cs.assigned_to = $1)");
    expect(source).toContain("where r.id in (select cs.role_id from public.candidate_submissions cs where cs.assigned_to = $1)");
    expect(source).toContain('client.contact_email = null');
    expect(source).toContain('role.internal_notes = null');
  });

  it('keeps public careers role details useful without exposing client identity', () => {
    const source = readFileSync(resolve(process.cwd(), 'api/careers.ts'), 'utf8');

    expect(source).toContain("'Confidential client' as client_name");
    expect(source).toContain('r.required_skills');
    expect(source).toContain('r.qualifications');
    expect(source).not.toContain('c.client_name from public.roles');
  });

  it('selects matching inputs before calculating continuity match scores', () => {
    const source = readFileSync(resolve(process.cwd(), 'api/data.ts'), 'utf8');

    expect(source).toContain('select job_title,job_location,experience_required,required_skills,qualifications from public.roles');
  });

  it('returns call and follow-up tasks in the continuity command centre', () => {
    const source = readFileSync(resolve(process.cwd(), 'api/data.ts'), 'utf8');

    expect(source).toContain('const pendingCalls = tasks.filter');
    expect(source).toContain('pending_calls: pendingCalls');
  });

  it('links career submissions to the resume extraction pipeline', () => {
    const source = readFileSync(resolve(process.cwd(), 'api/careers.ts'), 'utf8');

    expect(source).toContain('extractResumeProfile(resumeUrl, mimeType)');
    expect(source).toContain('application_id');
    expect(source).toContain('continuity_resume_intake');
  });

  it('keeps continuity resume retry on the same extraction path', () => {
    const source = readFileSync(resolve(process.cwd(), 'api/data.ts'), 'utf8');

    expect(source).toContain("resource === 'resume-retry'");
    expect(source).toContain('extractResumeProfile(existing[0].data_url, existing[0].mime_type)');
  });

  it('includes extracted resume profiles in continuity matching with explainable components', () => {
    const source = readFileSync(resolve(process.cwd(), 'api/data.ts'), 'utf8');

    expect(source).toContain('from public.continuity_resume_intake');
    expect(source).toContain('requiredExperience');
    expect(source).toContain('matchedQualifications');
    expect(source).toContain('source: candidate.source');
  });
});
