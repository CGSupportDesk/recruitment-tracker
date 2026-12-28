import type { AuthProfile } from '../lib/apiClient';

type NavigationItem = { label: string; to: string; roles: readonly AuthProfile['role'][] };

export const navItems: readonly NavigationItem[] = [
  { label: 'Dashboard', to: '/', roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'My Day', to: '/command-centre', roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Work Hub', to: '/briefcase', roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Candidates', to: '/candidates', roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Communications', to: '/communications', roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Resume DB', to: '/resume-database', roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Submissions', to: '/submissions', roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Roles', to: '/roles', roles: ['admin', 'hr_lead'] },
  { label: 'Clients', to: '/clients', roles: ['admin', 'hr_lead'] },
  { label: 'Placements', to: '/placements', roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Attendance', to: '/attendance', roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Reports', to: '/reports', roles: ['admin', 'hr_lead'] },
  { label: 'Settings', to: '/settings', roles: ['admin'] },
];

export function navigationForRole(role: AuthProfile['role'] | null) {
  return navItems.filter((item) => role && item.roles.includes(role));
}
