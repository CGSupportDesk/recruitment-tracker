import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';
import { navigationForRole } from './navigation';
import { fetchNotifications } from '../lib/apiClient';

vi.mock('../lib/apiClient', async () => {
  const actual = await vi.importActual<typeof import('../lib/apiClient')>('../lib/apiClient');
  return { ...actual, fetchNotifications: vi.fn().mockResolvedValue({ notifications: [] }) };
});

function LocationProbe({ onChange }: { onChange: (value: string) => void }) {
  const location = useLocation();
  onChange(`${location.pathname}${location.search}`);
  return null;
}

describe('role-specific navigation', () => {
  afterEach(() => cleanup());

  it('gives Admin the complete operating menu', () => {
    expect(navigationForRole('admin').map((item) => item.label)).toEqual([
      'Dashboard', 'My Day', 'Briefcase', 'Candidates', 'Communications', 'Resume DB', 'Submissions', 'Roles', 'Clients',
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

    expect(labels).toEqual(['Dashboard', 'My Day', 'Briefcase', 'Candidates', 'Communications', 'Resume DB', 'Submissions', 'Placements']);
    expect(labels).not.toContain('Clients');
    expect(labels).not.toContain('Roles');
    expect(labels).not.toContain('Attendance');
    expect(labels).not.toContain('Reports');
    expect(labels).not.toContain('Settings');
  });

  it('keeps the navigation policy pure for unauthenticated shells', () => {
    expect(navigationForRole(null)).toEqual([]);
  });

  it('submits the header search to the filtered candidate route', () => {
    const locations: string[] = [];
    render(
      <MemoryRouter initialEntries={['/']}>
        <LocationProbe onChange={(value) => locations.push(value)} />
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    const input = screen.getByRole('textbox', { name: 'Search candidates' });
    fireEvent.change(input, { target: { value: 'Jane Doe' } });
    fireEvent.submit(input.closest('form')!);

    expect(locations).toContain('/candidates?search=Jane%20Doe');
  });

  it('explains when the notification service is unavailable', async () => {
    vi.mocked(fetchNotifications).mockRejectedValueOnce(new Error('notification service unavailable'));

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load notifications. Try again shortly.');
  });
});
