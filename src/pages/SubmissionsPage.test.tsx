import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SubmissionsPage } from './SubmissionsPage';
import type { CandidateSubmission, Client, Role } from '../types/recruitment';

const api = vi.hoisted(() => ({
  createOracleClientSubmission: vi.fn(),
  fetchOracleClientSubmissions: vi.fn(),
  updateOracleClientSubmission: vi.fn(),
  usesOracleApi: true,
}));

vi.mock('../lib/apiClient', () => api);

const client: Client = {
  id: 'client-1', client_name: 'Acme', onboarding_date: '2026-10-01', contact_person: null,
  contact_email: null, contact_phone: null, client_status: 'Active', notes: null,
  created_at: '2026-10-01', updated_at: '2026-10-01',
};
const role: Role = {
  id: 'role-1', client_id: 'client-1', job_title: 'Recruiter', role_received_date: '2026-10-01', budget: null,
  openings: 1, experience_required: '2 years', required_skills: 'Sourcing', job_location: 'Remote', qualifications: null,
  priority: 'High', role_status: 'Open', job_description: null, internal_notes: null, completion_date: null,
  created_at: '2026-10-01', updated_at: '2026-10-01',
};
const candidate: CandidateSubmission = {
  id: 'application-1', candidate_entity_id: 'candidate-1', role_id: 'role-1', candidate_name: 'Candidate One',
  date_shared: '2026-10-01', status: 'Pending', remarks: null, created_at: '2026-10-01', updated_at: '2026-10-01',
};
const props = { profile: { id: 'lead-1', username: 'lead', full_name: 'Lead', role: 'hr_lead' as const }, clients: [client], roles: [role], candidates: [candidate] };

describe('SubmissionsPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('creates a client submission with the role-linked client', async () => {
    api.fetchOracleClientSubmissions.mockResolvedValue([]);
    api.createOracleClientSubmission.mockResolvedValue({ id: 'submission-1', status: 'Awaiting response' });
    render(<SubmissionsPage {...props} />);

    await screen.findByText('Client submissions');
    fireEvent.change(screen.getByLabelText('Candidate to submit'), { target: { value: 'candidate-1' } });
    fireEvent.change(screen.getByLabelText('Role for client submission'), { target: { value: 'role-1' } });
    fireEvent.change(screen.getByLabelText('Candidate summary'), { target: { value: 'Strong sourcing background.' } });
    fireEvent.click(screen.getByLabelText('JD shared with client'));
    fireEvent.click(screen.getByLabelText('Interview tips shared with client'));
    fireEvent.submit(screen.getByRole('button', { name: 'Submit candidate to client' }).closest('form')!);

    await waitFor(() => expect(api.createOracleClientSubmission).toHaveBeenCalledWith({
      candidate_id: 'candidate-1', role_id: 'role-1', client_id: 'client-1', candidate_summary: 'Strong sourcing background.', jd_shared: true, interview_tips_shared: true,
    }));
    expect(await screen.findByText('Candidate submitted to the client.')).toBeInTheDocument();
  });

  it('does not allow submission until both sharing confirmations are checked', async () => {
    api.fetchOracleClientSubmissions.mockResolvedValue([]);
    render(<SubmissionsPage {...props} />);

    fireEvent.change(screen.getByLabelText('Candidate to submit'), { target: { value: 'candidate-1' } });
    fireEvent.change(screen.getByLabelText('Role for client submission'), { target: { value: 'role-1' } });
    fireEvent.change(screen.getByLabelText('Candidate summary'), { target: { value: 'Prepared candidate.' } });

    expect(screen.getByRole('button', { name: 'Submit candidate to client' })).toBeDisabled();
    fireEvent.submit(screen.getByRole('button', { name: 'Submit candidate to client' }).closest('form')!);

    expect(await screen.findByRole('alert')).toHaveTextContent('Confirm that the JD and interview tips were shared');
    expect(api.createOracleClientSubmission).not.toHaveBeenCalled();
  });

  it('blocks a duplicate candidate and role before calling the API', async () => {
    api.fetchOracleClientSubmissions.mockResolvedValue([{ id: 'submission-1', candidate_id: 'candidate-1', role_id: 'role-1', client_id: 'client-1', submitted_by: 'lead-1', submitted_at: '2026-10-01', candidate_summary: 'Existing', client_response: null, response_status: 'Awaiting response' }]);
    render(<SubmissionsPage {...props} />);

    await screen.findByText('Candidate One');
    fireEvent.change(screen.getByLabelText('Candidate to submit'), { target: { value: 'candidate-1' } });
    fireEvent.change(screen.getByLabelText('Role for client submission'), { target: { value: 'role-1' } });
    fireEvent.change(screen.getByLabelText('Candidate summary'), { target: { value: 'Duplicate attempt' } });
    fireEvent.click(screen.getByLabelText('JD shared with client'));
    fireEvent.click(screen.getByLabelText('Interview tips shared with client'));
    fireEvent.submit(screen.getByRole('button', { name: 'Submit candidate to client' }).closest('form')!);

    expect(await screen.findByText('This candidate has already been submitted for this role.')).toBeInTheDocument();
    expect(api.createOracleClientSubmission).not.toHaveBeenCalled();
  });

  it('allows an HR Lead to save a client response and status', async () => {
    api.fetchOracleClientSubmissions.mockResolvedValue([{ id: 'submission-1', candidate_id: 'candidate-1', role_id: 'role-1', client_id: 'client-1', submitted_by: 'lead-1', submitted_at: '2026-10-01', candidate_summary: 'Existing', client_response: null, response_status: 'Awaiting response' }]);
    api.updateOracleClientSubmission.mockResolvedValue({ id: 'submission-1', response_status: 'Selected' });
    render(<SubmissionsPage {...props} />);

    const response = await screen.findByLabelText('Client response for Candidate One');
    fireEvent.change(response, { target: { value: 'Client wants to proceed.' } });
    fireEvent.change(screen.getByLabelText('Response status for Candidate One'), { target: { value: 'Selected' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save response for Candidate One' }));

    await waitFor(() => expect(api.updateOracleClientSubmission).toHaveBeenCalledWith('submission-1', {
      response_status: 'Selected', client_response: 'Client wants to proceed.',
    }));
    expect(await screen.findByText('Client response saved.')).toBeInTheDocument();
  });

  it('keeps the response editor available when the client-response update is rejected', async () => {
    api.fetchOracleClientSubmissions.mockResolvedValue([{ id: 'submission-1', candidate_id: 'candidate-1', role_id: 'role-1', client_id: 'client-1', submitted_by: 'lead-1', submitted_at: '2026-10-01', candidate_summary: 'Existing', client_response: null, response_status: 'Awaiting response' }]);
    api.updateOracleClientSubmission.mockRejectedValue(new Error('Client response service unavailable'));
    render(<SubmissionsPage {...props} />);

    const response = await screen.findByLabelText('Client response for Candidate One');
    fireEvent.change(response, { target: { value: 'Please follow up next week.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save response for Candidate One' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Client response service unavailable');
    expect(screen.getByDisplayValue('Please follow up next week.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save response for Candidate One' })).toBeEnabled();
  });

  it('navigates paginated client submissions', async () => {
    api.fetchOracleClientSubmissions.mockImplementation((_pagination: { page: number }) => Promise.resolve({
      submissions: [{ id: `submission-${_pagination.page}`, candidate_id: 'candidate-1', role_id: 'role-1', client_id: 'client-1', submitted_by: 'lead-1', submitted_at: '2026-10-01', candidate_summary: 'Existing', client_response: null, response_status: 'Awaiting response' }],
      total: 51,
      page: _pagination.page,
      page_size: 50,
    }));
    render(<SubmissionsPage {...props} />);

    expect(await screen.findByText('Submission history (51)')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next submission page' }));
    await waitFor(() => expect(api.fetchOracleClientSubmissions).toHaveBeenCalledWith({ page: 2, page_size: 50 }));
  });

  it('announces a client submission failure as an alert', async () => {
    api.fetchOracleClientSubmissions.mockResolvedValue([]);
    api.createOracleClientSubmission.mockRejectedValue(new Error('Submission service unavailable'));
    render(<SubmissionsPage {...props} />);

    fireEvent.change(screen.getByLabelText('Candidate to submit'), { target: { value: 'candidate-1' } });
    fireEvent.change(screen.getByLabelText('Role for client submission'), { target: { value: 'role-1' } });
    fireEvent.change(screen.getByLabelText('Candidate summary'), { target: { value: 'Strong candidate.' } });
    fireEvent.click(screen.getByLabelText('JD shared with client'));
    fireEvent.click(screen.getByLabelText('Interview tips shared with client'));
    fireEvent.submit(screen.getByRole('button', { name: 'Submit candidate to client' }).closest('form')!);

    expect(await screen.findByRole('alert')).toHaveTextContent('Submission service unavailable');
  });

  it('recovers from a submission-history load failure with Retry', async () => {
    api.fetchOracleClientSubmissions
      .mockRejectedValueOnce(new Error('Submission history unavailable'))
      .mockResolvedValueOnce([]);
    render(<SubmissionsPage {...props} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Submission history unavailable');
    fireEvent.click(screen.getByRole('button', { name: 'Retry loading submissions' }));

    await waitFor(() => expect(api.fetchOracleClientSubmissions).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('No client submissions yet.')).toBeInTheDocument();
  });
});
