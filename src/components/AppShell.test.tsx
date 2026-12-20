import { describe, expect, it } from 'vitest';
import { navigationForRole } from './navigation';

describe('role-specific navigation', () => {
  it('gives Admin the complete operating menu', () => {
    expect(navigationForRole('admin').map((item) => item.label)).toEqual([
      'Dashboard', 'My Day', 'Candidates', 'Resume DB', 'Submissions', 'Roles', 'Clients',
      'Placements', 'Attendance', 'Reports', 'Settings',
    ]);
  });

  it('gives HR Leads operational management without admin settings', () => {
    const labels = navigationForRole('hr_lead').map((item) => item.label);

    expect(labels).toContain('Attendance');
    expect(labels).toContain('Reports');
    expect(labels).not.toContain('Settings');
  });

  it('keeps HR Executives on assigned-work surfaces', () => {
    const labels = navigationForRole('hr_executive').map((item) => item.label);

    expect(labels).toEqual(['Dashboard', 'My Day', 'Candidates', 'Resume DB', 'Submissions', 'Placements']);
    expect(labels).not.toContain('Clients');
    expect(labels).not.toContain('Roles');
    expect(labels).not.toContain('Attendance');
    expect(labels).not.toContain('Reports');
    expect(labels).not.toContain('Settings');
  });

  it('keeps the navigation policy pure for unauthenticated shells', () => {
    expect(navigationForRole(null)).toEqual([]);
  });
});
