import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CandidatesPage } from './CandidatesPage';

const api = vi.hoisted(() => ({
  fetchTeam: vi.fn().mockResolvedValue({ users: [] }),
  fetchOracleApplications: vi.fn(),
  fetchOracleCandidateHistory: vi.fn(),
  fetchResumePreview: vi.fn().mockResolvedValue(new Blob(['pdf'])),
  usesOracleApi: false,
}));

vi.mock('../lib/apiClient', () => api);

function ChangeSearchButton() {
  const navigate = useNavigate();
  return <button onClick={() => navigate('/candidates?search=Updated')}>Change search</button>;
}

describe('CandidatesPage search query', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    api.usesOracleApi = false;
  });

  it('hydrates and refreshes its filter from router search parameters', async () => {
    render(
      <MemoryRouter initialEntries={['/candidates?search=Initial']}>
        <ChangeSearchButton />
        <CandidatesPage candidates={[]} roles={[]} role="admin" updateCandidate={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByPlaceholderText('Search name, email, or owner')).toHaveValue('Initial');
    expect(screen.getByRole('table').querySelector('caption')).toHaveTextContent('Candidate application queue');
    expect(screen.getByRole('table').parentElement).toHaveClass('responsive-table-container');
    fireEvent.click(screen.getByRole('button', { name: 'Change search' }));
    await waitFor(() => expect(screen.getByPlaceholderText('Search name, email, or owner')).toHaveValue('Updated'));
  });

  it('updates assignment, status, interview date, and comments for an HR Lead', async () => {
    const updateCandidate = vi.fn().mockResolvedValue(undefined);
    api.fetchTeam.mockResolvedValue({ users: [{ id: 'exec-1', full_name: 'Executive', role: 'hr_executive' }] });
    const candidate = {
      id: 'application-1', candidate_entity_id: 'candidate-1', role_id: 'role-1', candidate_name: 'Candidate One',
      date_shared: '2026-10-01', status: 'New' as const, remarks: null, candidate_email: 'candidate@example.test',
      candidate_phone: null, interview_comments: null, interview_date: null, created_at: '2026-10-01', updated_at: '2026-10-01',
    };
    const role = {
      id: 'role-1', client_id: 'client-1', job_title: 'Recruiter', role_received_date: '2026-10-01', budget: null,
      openings: 1, experience_required: null, required_skills: null, job_location: null, qualifications: null,
      priority: 'High' as const, role_status: 'Open' as const, job_description: null, internal_notes: null,
      completion_date: null, created_at: '2026-10-01', updated_at: '2026-10-01',
    };

    render(<MemoryRouter><CandidatesPage candidates={[candidate]} roles={[role]} role="hr_lead" updateCandidate={updateCandidate} /></MemoryRouter>);

    expect(screen.getAllByRole('columnheader').every((header) => header.getAttribute('scope') === 'col')).toBe(true);

    fireEvent.change(await screen.findByLabelText('Assign Candidate One'), { target: { value: 'exec-1' } });
    fireEvent.change(screen.getByLabelText('Update Candidate One status'), { target: { value: 'Interviewed' } });
    fireEvent.change(screen.getByLabelText('Interview date for Candidate One'), { target: { value: '2026-10-15' } });
    const comments = screen.getByLabelText('Interview comments for Candidate One');
    fireEvent.change(comments, { target: { value: 'Strong interview.' } });
    fireEvent.blur(comments);

    await waitFor(() => {
      expect(updateCandidate).toHaveBeenCalledWith('application-1', { assigned_to: 'exec-1', status: 'Assigned' });
      expect(updateCandidate).toHaveBeenCalledWith('application-1', { status: 'Interviewed' });
      expect(updateCandidate).toHaveBeenCalledWith('application-1', { interview_date: '2026-10-15' });
      expect(updateCandidate).toHaveBeenCalledWith('application-1', { interview_comments: 'Strong interview.' });
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Candidate update saved.');
  });

  it('sends the availability-based auto-assignment choice from the HR Lead queue', async () => {
    const updateCandidate = vi.fn().mockResolvedValue(undefined);
    const candidate = {
      id: 'application-auto', candidate_entity_id: 'candidate-auto', role_id: 'role-1', candidate_name: 'Auto Candidate',
      date_shared: '2026-10-01', status: 'New' as const, remarks: null, candidate_email: 'auto@example.test',
      candidate_phone: null, interview_comments: null, interview_date: null, created_at: '2026-10-01', updated_at: '2026-10-01',
    };

    render(<MemoryRouter><CandidatesPage candidates={[candidate]} roles={[]} role="hr_lead" updateCandidate={updateCandidate} /></MemoryRouter>);

    fireEvent.change(await screen.findByLabelText('Assign Auto Candidate'), { target: { value: 'auto' } });

    await waitFor(() => expect(updateCandidate).toHaveBeenCalledWith('application-auto', { assigned_to: 'auto', status: 'Assigned' }));
  });

  it('keeps candidates visible and explains when the HR team cannot be loaded', async () => {
    api.fetchTeam.mockRejectedValueOnce(new Error('team service unavailable'));
    const candidate = {
      id: 'application-1', candidate_entity_id: 'candidate-1', role_id: 'role-1', candidate_name: 'Candidate One',
      date_shared: '2026-10-01', status: 'New' as const, remarks: null, candidate_email: 'candidate@example.test',
      candidate_phone: null, interview_comments: null, interview_date: null, created_at: '2026-10-01', updated_at: '2026-10-01',
    };

    render(<MemoryRouter><CandidatesPage candidates={[candidate]} roles={[]} role="hr_lead" updateCandidate={vi.fn()} /></MemoryRouter>);

    expect(await screen.findByText('Unable to load HR team assignments. You can continue reviewing candidates, but assignment controls may be incomplete.')).toBeInTheDocument();
    expect(screen.getByText('Candidate One')).toBeInTheDocument();
  });

  it('shows a recoverable error when an inline candidate update is rejected', async () => {
    const updateCandidate = vi.fn().mockRejectedValue(new Error('Candidate is assigned to another recruiter'));
    const candidate = {
      id: 'application-1', candidate_entity_id: 'candidate-1', role_id: 'role-1', candidate_name: 'Candidate One',
      date_shared: '2026-10-01', status: 'New' as const, remarks: null, candidate_email: 'candidate@example.test',
      candidate_phone: null, interview_comments: null, interview_date: null, created_at: '2026-10-01', updated_at: '2026-10-01',
    };

    render(<MemoryRouter><CandidatesPage candidates={[candidate]} roles={[]} role="admin" updateCandidate={updateCandidate} /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Update Candidate One status'), { target: { value: 'Interviewed' } });

    expect(await screen.findByRole('alert')).toHaveTextContent('Candidate is assigned to another recruiter');
  });

  it('keeps an interview comment available when its save fails', async () => {
    const updateCandidate = vi.fn().mockRejectedValue(new Error('Candidate update unavailable'));
    const candidate = {
      id: 'application-comments', candidate_entity_id: 'candidate-comments', role_id: 'role-1', candidate_name: 'Comment Candidate',
      date_shared: '2026-10-01', status: 'New' as const, remarks: null, candidate_email: 'comments@example.test',
      candidate_phone: null, interview_comments: null, interview_date: null, created_at: '2026-10-01', updated_at: '2026-10-01',
    };

    render(<MemoryRouter><CandidatesPage candidates={[candidate]} roles={[]} role="admin" updateCandidate={updateCandidate} /></MemoryRouter>);
    const comments = screen.getByLabelText('Interview comments for Comment Candidate');
    fireEvent.change(comments, { target: { value: 'Retry this interview note.' } });
    fireEvent.blur(comments);

    expect(await screen.findByRole('alert')).toHaveTextContent('Candidate update unavailable');
    expect(screen.getByDisplayValue('Retry this interview note.')).toBeInTheDocument();
  });

  it('loads and navigates the paginated Oracle application queue', async () => {
    api.usesOracleApi = true;
    api.fetchOracleApplications.mockImplementation((_status: string | undefined, pagination: { page: number }) => Promise.resolve({
      applications: [{
        id: `application-${pagination.page}`,
        candidate_id: `candidate-${pagination.page}`,
        candidate_name: `Candidate page ${pagination.page}`,
        role_id: 'role-1',
        status: 'New',
        source: 'career_portal',
        date_shared: '2026-10-01',
        created_at: '2026-10-01',
        updated_at: '2026-10-01',
      }],
      total: 51,
      page: pagination.page,
      page_size: 50,
    }));

    render(<MemoryRouter><CandidatesPage candidates={[]} roles={[]} role="admin" updateCandidate={vi.fn()} /></MemoryRouter>);

    expect(await screen.findByText('Candidate page 1')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next candidate page' }));
    await waitFor(() => expect(screen.getByText('Candidate page 2')).toBeInTheDocument());
    expect(api.fetchOracleApplications).toHaveBeenCalledWith(undefined, { page: 2, page_size: 50 });
  });

  it('retries a failed Oracle candidate page without leaving the queue', async () => {
    api.usesOracleApi = true;
    api.fetchOracleApplications
      .mockRejectedValueOnce(new Error('Candidate API unavailable'))
      .mockResolvedValueOnce({
        applications: [{ id: 'application-recovered', candidate_id: 'candidate-recovered', candidate_name: 'Recovered Candidate', role_id: 'role-1', status: 'New', date_shared: '2026-10-01', created_at: '2026-10-01', updated_at: '2026-10-01' }],
        total: 1,
        page: 1,
        page_size: 50,
      });

    render(<MemoryRouter><CandidatesPage candidates={[]} roles={[]} role="admin" updateCandidate={vi.fn()} /></MemoryRouter>);

    fireEvent.click(await screen.findByRole('button', { name: 'Retry loading candidates' }));
    expect(await screen.findByText('Recovered Candidate')).toBeInTheDocument();
    expect(api.fetchOracleApplications).toHaveBeenCalledTimes(2);
  });

  it('sends the candidate search term to the paginated Oracle queue', async () => {
    api.usesOracleApi = true;
    api.fetchOracleApplications.mockResolvedValue({
      applications: [{ id: 'application-1', candidate_id: 'candidate-1', candidate_name: 'Senior Recruiter', role_id: 'role-1', status: 'New', date_shared: '2026-10-01', created_at: '2026-10-01', updated_at: '2026-10-01' }],
      total: 1,
      page: 1,
      page_size: 50,
    });

    render(<MemoryRouter initialEntries={['/candidates?search=Senior%20Recruiter']}><CandidatesPage candidates={[]} roles={[]} role="admin" updateCandidate={vi.fn()} /></MemoryRouter>);

    expect(await screen.findByText('Senior Recruiter')).toBeInTheDocument();
    await waitFor(() => expect(api.fetchOracleApplications).toHaveBeenCalledWith(undefined, { page: 1, page_size: 50 }, 'Senior Recruiter'));
  });

  it('downloads a protected Oracle resume from the candidate queue', async () => {
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:resume') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    api.usesOracleApi = true;
    api.fetchOracleApplications.mockResolvedValue({
      applications: [{
        id: 'application-1', candidate_id: 'candidate-1', candidate_name: 'Resume Candidate',
        role_id: 'role-1', status: 'New', date_shared: '2026-10-01', created_at: '2026-10-01', updated_at: '2026-10-01',
        resume_id: 'resume-1', resume_filename: 'resume-candidate.pdf', resume_mime_type: 'application/pdf',
      }], total: 1, page: 1, page_size: 50,
    });

    render(<MemoryRouter><CandidatesPage candidates={[]} roles={[]} role="admin" updateCandidate={vi.fn()} /></MemoryRouter>);

    fireEvent.click(await screen.findByRole('button', { name: 'Download resume for Resume Candidate' }));
    await waitFor(() => expect(api.fetchResumePreview).toHaveBeenCalledWith('resume-1'));
    expect(anchorClick).toHaveBeenCalled();
  });
});
