import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

    expect(await screen.findByRole('alert')).toHaveTextContent('Team API unavailable');
  });

  it('shows an actionable error when the HR Executive command centre cannot load', async () => {
    api.fetchCommandCentre.mockRejectedValue(new Error('Command centre unavailable'));

    render(<RoleDashboardPage {...baseProps} profile={{ id: 'exec-1', username: 'exec', full_name: 'Executive', role: 'hr_executive' }} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Command centre unavailable');
  });

  it('lets an HR Executive complete a command-centre task', async () => {
    api.fetchCommandCentre.mockResolvedValue({
      date: '2026-10-11',
      tasks: [{ id: 'task-1', title: 'Call candidate', task_type: 'candidate_call', due_at: null, status: 'Open', notes: null }],
      overdue_tasks: [],
      scheduled_interviews: [],
      pending_calls: [],
      performance: { open_tasks: 1, overdue_tasks: 0, assigned_candidates: 0, completed_tasks_today: 0, submissions_today: 0 },
      scope: 'personal',
    });
    api.updateOracleTask.mockResolvedValue({});

    render(<RoleDashboardPage {...baseProps} profile={{ id: 'exec-1', username: 'exec', full_name: 'Executive', role: 'hr_executive' }} />);

    expect(await screen.findByText('Call candidate')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Complete task: Call candidate' }));
    await waitFor(() => expect(api.updateOracleTask).toHaveBeenCalledWith('task-1', { status: 'Completed' }));
    await waitFor(() => expect(screen.queryByText('Call candidate')).not.toBeInTheDocument());
  });

  it('labels HR Lead task reassignment by task title', async () => {
    api.fetchTeam.mockResolvedValue({ users: [{ id: 'exec-1', username: 'exec', full_name: 'Executive', role: 'hr_executive' }] });
    api.fetchAttendance.mockResolvedValue({ attendance: [] });
    api.fetchTeamCommandCentre.mockResolvedValue({
      tasks: [{ id: 'task-2', title: 'Review resume', task_type: 'candidate_call', assignee_id: null, assignee_name: null, due_at: null, status: 'Open', notes: null }],
      workload: [], scope: 'team',
    });
    api.updateOracleTask.mockResolvedValue({});

    render(<RoleDashboardPage {...baseProps} profile={{ id: 'lead-1', username: 'lead', full_name: 'Lead', role: 'hr_lead' }} />);

    const assignment = await screen.findByLabelText('Assign task: Review resume');
    fireEvent.change(assignment, { target: { value: 'exec-1' } });
    await waitFor(() => expect(api.updateOracleTask).toHaveBeenCalledWith('task-2', { assignee_id: 'exec-1' }));
  });

  it('keeps the team command centre usable when attendance is unavailable', async () => {
    api.fetchTeam.mockResolvedValue({ users: [{ id: 'exec-1', username: 'exec', full_name: 'Executive', role: 'hr_executive' }] });
    api.fetchAttendance.mockRejectedValue(new Error('Attendance API unavailable'));
    api.fetchTeamCommandCentre.mockResolvedValue({
      tasks: [{ id: 'task-3', title: 'Collect feedback', task_type: 'feedback_collection', assignee_id: 'exec-1', assignee_name: 'Executive', due_at: null, status: 'Open', notes: null }],
      workload: [], scope: 'team',
    });

    render(<RoleDashboardPage {...baseProps} profile={{ id: 'lead-1', username: 'lead', full_name: 'Lead', role: 'hr_lead' }} />);

    expect(await screen.findByText('Collect feedback')).toBeInTheDocument();
    expect(screen.getByText('Attendance API unavailable')).toBeInTheDocument();
  });
});
