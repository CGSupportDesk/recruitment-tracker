import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommandCentrePage } from './CommandCentrePage';

const api = vi.hoisted(() => ({
  fetchCommandCentre: vi.fn(),
  updateOracleTask: vi.fn(),
}));

vi.mock('../lib/apiClient', () => api);

const centre = {
  date: '2026-10-11',
  tasks: [{ id: 'task-1', title: 'Call Candidate One', task_type: 'candidate_call', due_at: '2026-10-11T10:00:00Z', status: 'Open', notes: 'Confirm interview' }],
  overdue_tasks: [],
  scheduled_interviews: [{ application_id: 'application-1', candidate_id: 'candidate-1', candidate_name: 'Candidate One', status: 'Scheduled', interview_date: '11:30' }],
  pending_calls: [],
  performance: { open_tasks: 1, overdue_tasks: 0, assigned_candidates: 2, completed_tasks_today: 3, submissions_today: 1 },
  scope: 'personal',
};

describe('CommandCentrePage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders daily metrics, tasks and scheduled interviews', async () => {
    api.fetchCommandCentre.mockResolvedValue(centre);
    render(<CommandCentrePage />);

    expect(await screen.findByText('Daily HR Command Centre')).toBeInTheDocument();
    expect(screen.getByText('Call Candidate One')).toBeInTheDocument();
    expect(screen.getByText('Candidate One')).toBeInTheDocument();
    expect(screen.getByText('Assigned candidates')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Complete task: Call Candidate One' })).toBeInTheDocument();
  });

  it('completes a task and updates the local metrics', async () => {
    api.fetchCommandCentre.mockResolvedValue(centre);
    api.updateOracleTask.mockResolvedValue({});
    render(<CommandCentrePage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Complete task: Call Candidate One' }));
    await waitFor(() => expect(api.updateOracleTask).toHaveBeenCalledWith('task-1', { status: 'Completed' }));
    expect(screen.queryByText('Call Candidate One')).not.toBeInTheDocument();
    expect(screen.getByText('No open tasks for today.')).toBeInTheDocument();
    expect(screen.getByText('Completed today')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Task marked complete.');
  });

  it('shows a recoverable loading error', async () => {
    api.fetchCommandCentre.mockRejectedValue(new Error('Command centre unavailable'));
    render(<CommandCentrePage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Command centre unavailable');
  });

  it('retries the command centre without leaving the page', async () => {
    api.fetchCommandCentre
      .mockRejectedValueOnce(new Error('Temporary command centre failure'))
      .mockResolvedValueOnce(centre);
    render(<CommandCentrePage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Retry loading command centre' }));
    expect(await screen.findByText('Daily HR Command Centre')).toBeInTheDocument();
    expect(api.fetchCommandCentre).toHaveBeenCalledTimes(2);
  });
});
