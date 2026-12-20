import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RoleDashboardPage } from './RoleDashboardPage';

const api = vi.hoisted(() => ({
  fetchAttendance: vi.fn(),
  fetchCommandCentre: vi.fn(),
  fetchTeam: vi.fn(),
  fetchTeamCommandCentre: vi.fn(),
  updateOracleTask: vi.fn(),
}));

vi.mock('../lib/apiClient', () => api);

const baseProps = {
  clients: [],
  roles: [],
  candidates: [],
};

describe('RoleDashboardPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('shows an actionable error when the HR Lead team data cannot load', async () => {
    api.fetchTeam.mockRejectedValue(new Error('Team API unavailable'));
    api.fetchAttendance.mockResolvedValue({ attendance: [] });
    api.fetchTeamCommandCentre.mockResolvedValue({ tasks: [], workload: [], scope: 'team' });

    render(<RoleDashboardPage {...baseProps} profile={{ id: 'lead-1', username: 'lead', full_name: 'Lead', role: 'hr_lead' }} />);

    expect(await screen.findByText('Team API unavailable')).toBeInTheDocument();
  });

  it('shows an actionable error when the HR Executive command centre cannot load', async () => {
    api.fetchCommandCentre.mockRejectedValue(new Error('Command centre unavailable'));

    render(<RoleDashboardPage {...baseProps} profile={{ id: 'exec-1', username: 'exec', full_name: 'Executive', role: 'hr_executive' }} />);

    expect(await screen.findByText('Command centre unavailable')).toBeInTheDocument();
  });
});
