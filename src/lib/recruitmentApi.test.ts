import { describe, expect, it } from 'vitest';
import { toOracleRolePayload } from './recruitmentApi';

describe('recruitment API role contract', () => {
  it('preserves skills and qualifications for explainable matching', () => {
    expect(toOracleRolePayload({
      job_title: 'Backend Engineer',
      required_skills: 'Python, FastAPI, PostgreSQL',
      qualifications: 'B.Tech Computer Science',
      experience_required: '5+ years',
    })).toMatchObject({
      title: 'Backend Engineer',
      required_skills: 'Python, FastAPI, PostgreSQL',
      qualifications: 'B.Tech Computer Science',
      min_experience_years: 5,
    });
  });
});
