import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminPresencePanel } from './AdminPresencePanel';

const mocks = vi.hoisted(() => ({ fetchPresence: vi.fn(), updatePresenceStatus: vi.fn() }));

vi.mock('../lib/apiClient', () => ({
  fetchPresence: mocks.fetchPresence,
  updatePresenceStatus: mocks.updatePresenceStatus,
}));

const user = {
  id: 'user-1',
  username: 'recruiter',
  full_name: 'Recruiter User',
  role: 'hr_executive' as const,
  status: 'available' as const,
  effective_status: 'available' as const,
  last_seen_at: '2026-12-23T10:00:00Z',
  platform_minutes_today: 42,
  laptop_minutes_today: null,
  laptop_tracking_available: false,
};

describe('AdminPresencePanel', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('shows effective availability, platform minutes and the laptop limitation', async () => {
    mocks.fetchPresence.mockResolvedValue({ users: [user] });
    render(<AdminPresencePanel />);

    expect(await screen.findByText('Recruiter User')).toBeInTheDocument();
    expect(screen.getByText('42 min')).toBeInTheDocument();
    expect(screen.getByText('Not available from browser')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Set status for Recruiter User' })).toHaveValue('available');
  });

  it('shows automatic Away without converting it into an admin override', async () => {
    mocks.fetchPresence.mockResolvedValue({ users: [{ ...user, effective_status: 'away' }] });
    render(<AdminPresencePanel />);

    expect(await screen.findByRole('cell', { name: 'Away' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Set status for Recruiter User' })).toHaveValue('available');
  });

  it('provides an accessible table name, caption and column scopes', async () => {
    mocks.fetchPresence.mockResolvedValue({ users: [user] });
    render(<AdminPresencePanel />);

    const table = await screen.findByRole('table', { name: 'Team availability details' });
    expect(table).toHaveAccessibleName('Team availability details');
    expect(screen.getByText('Team availability, platform activity and administrator status controls')).toHaveClass('sr-only');
    expect(screen.getAllByRole('columnheader')).toHaveLength(6);
    expect(screen.getAllByRole('columnheader').every((header) => header.getAttribute('scope') === 'col')).toBe(true);
    expect(table.parentElement).toHaveClass('responsive-table-container');
    expect(screen.getByRole('cell', { name: /Recruiter User/ })).toHaveAttribute('data-label', 'Team member');
  });

  it('renders laptop minutes when a trusted tracking source reports them', async () => {
    mocks.fetchPresence.mockResolvedValue({ users: [{ ...user, laptop_tracking_available: true, laptop_minutes_today: 18 }] });
    render(<AdminPresencePanel />);

    expect(await screen.findByText('18 min')).toBeInTheDocument();
    expect(screen.queryByText('Not available from browser')).not.toBeInTheDocument();
  });

  it('lets an admin set OOO and refreshes the table', async () => {
    mocks.fetchPresence.mockResolvedValue({ users: [user] });
    mocks.updatePresenceStatus.mockResolvedValue({ presence: { ...user, status: 'ooo', effective_status: 'ooo' } });
    render(<AdminPresencePanel />);

    const select = await screen.findByRole('combobox', { name: 'Set status for Recruiter User' });
    fireEvent.change(select, { target: { value: 'ooo' } });

    await waitFor(() => expect(mocks.updatePresenceStatus).toHaveBeenCalledWith('user-1', 'ooo'));
    await waitFor(() => expect(mocks.fetchPresence).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('status')).toHaveTextContent('Recruiter User status updated.');
  });
});
