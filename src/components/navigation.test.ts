import { describe, expect, it } from 'vitest';
import { navigationForRole } from './navigation';

describe('navigationForRole', () => {
  it('returns no navigation for a signed-out profile', () => {
    expect(navigationForRole(null)).toEqual([]);
  });

  it('gives Admin the full navigation including administration', () => {
    const labels = navigationForRole('admin').map((item) => item.label);

    expect(labels).toContain('Settings');
    expect(labels).toContain('Clients');
    expect(labels).toContain('Reports');
    expect(labels).toHaveLength(12);
  });

  it('keeps HR Executive away from lead-only and admin-only areas', () => {
    const labels = navigationForRole('hr_executive').map((item) => item.label);

    expect(labels).toEqual(['Dashboard', 'My Day', 'Work Hub', 'Candidates', 'Resume DB', 'Submissions', 'Placements', 'Attendance']);
    expect(labels).not.toContain('Clients');
    expect(labels).not.toContain('Roles');
    expect(labels).not.toContain('Settings');
    expect(labels).not.toContain('Reports');
  });
});
