import { describe, expect, it } from 'vitest';
import { buildResumeProfile } from '../server/resumeExtraction.js';

describe('resume extraction profile builder', () => {
  it('extracts labeled fields without inventing missing values', () => {
    const profile = buildResumeProfile(`
      Priya Sharma
      priya@example.com
      +91 98765 43210
      Location: Bengaluru
      Skills: Python, PostgreSQL, Recruitment
      Experience: 5 years
      Education: MBA HR
    `);

    expect(profile.full_name).toBe('Priya Sharma');
    expect(profile.email).toBe('priya@example.com');
    expect(profile.location).toBe('Bengaluru');
    expect(profile.skills).toContain('Python');
    expect(profile.experience_years).toBe(5);
    expect(profile.certifications).toBeNull();
    expect(profile.warnings).toEqual([]);
  });
});
