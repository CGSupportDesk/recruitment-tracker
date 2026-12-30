import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RoleDashboardPage } from './RoleDashboardPage';

const api = vi.hoisted(() => ({
  createOracleTask: vi.fn(),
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

  it('retries the HR Executive command centre in place', async () => {
    api.fetchCommandCentre
      .mockRejectedValueOnce(new Error('Temporary command centre failure'))
      .mockResolvedValueOnce({
        date: '2026-10-11',
        tasks: [],
        overdue_tasks: [],
        scheduled_interviews: [],
        pending_calls: [],
        performance: { open_tasks: 0, overdue_tasks: 0, assigned_candidates: 0, completed_tasks_today: 0, submissions_today: 0 },
        scope: 'personal',
      });

    render(<RoleDashboardPage {...baseProps} profile={{ id: 'exec-1', username: 'exec', full_name: 'Executive', role: 'hr_executive' }} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Retry loading your command centre' }));
    expect(await screen.findByText('Good morning, Executive')).toBeInTheDocument();
    expect(api.fetchCommandCentre).toHaveBeenCalledTimes(2);
  });

  it('retries the HR Lead team command centre in place', async () => {
    api.fetchTeam
      .mockRejectedValueOnce(new Error('Team API unavailable'))
      .mockResolvedValueOnce({ users: [] });
    api.fetchAttendance
      .mockRejectedValueOnce(new Error('Attendance API unavailable'))
      .mockResolvedValueOnce({ attendance: [] });
    api.fetchTeamCommandCentre
      .mockRejectedValueOnce(new Error('Task API unavailable'))
      .mockResolvedValueOnce({ tasks: [], workload: [], scope: 'team' });

    render(<RoleDashboardPage {...baseProps} profile={{ id: 'lead-1', username: 'lead', full_name: 'Lead', role: 'hr_lead' }} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Retry loading team command centre' }));
    expect(await screen.findByText('Lead today’s recruitment operation')).toBeInTheDocument();
    expect(api.fetchTeam).toHaveBeenCalledTimes(2);
    expect(api.fetchAttendance).toHaveBeenCalledTimes(2);
    expect(api.fetchTeamCommandCentre).toHaveBeenCalledTimes(2);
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
    expect(screen.getByRole('status')).toHaveTextContent('Task marked complete.');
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
    expect(screen.getByRole('status')).toHaveTextContent('Task assignment saved.');
  });

  it('lets an HR Lead create an assigned team task', async () => {
    api.fetchTeam.mockResolvedValue({ users: [{ id: 'exec-1', username: 'exec', full_name: 'Executive', role: 'hr_executive' }] });
    api.fetchAttendance.mockResolvedValue({ attendance: [] });
    api.fetchTeamCommandCentre.mockResolvedValue({ tasks: [], workload: [], scope: 'team' });
    api.createOracleTask.mockResolvedValue({ id: 'task-4', title: 'Confirm interview', task_type: 'follow_up', assignee_id: 'exec-1', assignee_name: 'Executive', due_at: null, status: 'Open', notes: null });

    render(<RoleDashboardPage {...baseProps} profile={{ id: 'lead-1', username: 'lead', full_name: 'Lead', role: 'hr_lead' }} />);

    await screen.findByText('No open team tasks.');
    fireEvent.change(screen.getByLabelText('New task title'), { target: { value: '  Confirm interview  ' } });
    fireEvent.change(screen.getByLabelText('New task assignee'), { target: { value: 'exec-1' } });
    fireEvent.change(screen.getByLabelText('New task due date'), { target: { value: '2026-12-30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create team task' }));

    await waitFor(() => expect(api.createOracleTask).toHaveBeenCalledWith({
      title: 'Confirm interview',
      task_type: 'follow_up',
      assignee_id: 'exec-1',
      due_at: new Date('2026-12-30T17:00:00').toISOString(),
    }));
    expect(await screen.findByText('Confirm interview')).toBeInTheDocument();
    expect(screen.getByLabelText('New task title')).toHaveValue('');
    expect(screen.getByRole('status')).toHaveTextContent('Team task created.');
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
