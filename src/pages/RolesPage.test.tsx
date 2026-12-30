import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RolesPage } from './RolesPage';
import type { CandidateSubmission, Client, Role } from '../types/recruitment';

const client: Client = {
  id: 'client-1',
  client_name: 'Acme Hiring',
  onboarding_date: '2026-01-10',
  contact_person: 'Priya Shah',
  contact_email: 'priya@acme.example',
  contact_phone: '+91 90000 00000',
  client_status: 'Active',
  notes: null,
  created_at: '2026-01-10T00:00:00Z',
  updated_at: '2026-01-10T00:00:00Z',
};

const role: Role = {
  id: 'role-1',
  client_id: 'client-1',
  job_title: 'Senior Recruiter',
  role_received_date: '2026-01-12',
  budget: '12 LPA',
  openings: 2,
  experience_required: '5 years',
  required_skills: 'Recruitment, ATS',
  job_location: 'Mumbai',
  qualifications: 'MBA HR',
  priority: 'High',
  role_status: 'Open',
  job_description: 'Lead the recruitment team.',
  internal_notes: 'Priority client.',
  completion_date: null,
  created_at: '2026-01-12T00:00:00Z',
  updated_at: '2026-01-12T00:00:00Z',
};

const candidate: CandidateSubmission = {
  id: 'submission-1',
  role_id: 'role-1',
  candidate_name: 'Candidate One',
  date_shared: '2026-01-13',
  status: 'Pending',
  remarks: null,
  created_at: '2026-01-13T00:00:00Z',
  updated_at: '2026-01-13T00:00:00Z',
};

vi.mock('../lib/apiClient', () => ({
  fetchOracleRoleMatches: vi.fn().mockResolvedValue([
    {
      candidate_id: 'candidate-1',
      candidate_name: 'Matched Candidate',
      score: 88,
      availability: 'Immediate',
      components: { skills: 90, experience: 85 },
      matched_skills: ['Recruitment'],
      missing_skills: ['ATS'],
      reasons: ['Strong skills alignment.'],
    },
  ]),
  searchOracleCandidates: vi.fn().mockResolvedValue({
    items: [{ id: 'candidate-2', full_name: 'Database Candidate', email: 'database@example.com', phone: null, location: 'Mumbai', skills: 'Recruitment', experience_years: 4, job_titles: 'Recruiter', previous_companies: null, education: null, certifications: null, keywords: null, extraction_status: 'complete', extraction_review_required: false, extraction_warnings: null, resume_id: 'resume-2', resume_filename: 'database-candidate.pdf', resume_mime_type: 'application/pdf', created_at: '2026-01-13T00:00:00Z' }],
    total: 1,
    page: 1,
    page_size: 12,
  }),
}));

function renderPage(overrides: Partial<Parameters<typeof RolesPage>[0]['actions']> = {}) {
  const actions = {
    createRole: vi.fn().mockResolvedValue(undefined),
    updateRole: vi.fn().mockResolvedValue(undefined),
    deleteRole: vi.fn().mockResolvedValue(undefined),
    createCandidate: vi.fn().mockResolvedValue(undefined),
    updateCandidate: vi.fn().mockResolvedValue(undefined),
    deleteCandidate: vi.fn().mockResolvedValue(undefined),
    createCandidateWithResume: vi.fn().mockResolvedValue(undefined),
    createCandidateFromProfile: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  render(<RolesPage clients={[client]} roles={[role]} candidates={[candidate]} actions={actions} />);
  return actions;
}

describe('RolesPage', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows the selected role, filters it, and delegates status updates', () => {
    const actions = renderPage();

    expect(screen.getByRole('heading', { name: 'Roles' })).toBeInTheDocument();
    expect(screen.getAllByText('Senior Recruiter').length).toBeGreaterThan(0);
    expect(screen.getByText('Candidates for this role')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Candidate One')).toBeInTheDocument();
    expect(screen.getByRole('table').querySelector('caption')).toHaveTextContent('Recruitment roles overview');
    expect(screen.getAllByRole('columnheader').every((header) => header.getAttribute('scope') === 'col')).toBe(true);
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Search roles'), { target: { value: 'missing' } });
    expect(screen.getByText('No roles match these filters')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Search roles'), { target: { value: '' } });
    fireEvent.change(screen.getAllByLabelText('Update Senior Recruiter status')[0], { target: { value: 'Closed' } });
    expect(actions.updateRole).toHaveBeenCalledWith('role-1', { role_status: 'Closed' });
  });

  it('adds a candidate and loads explainable matches for the selected role', async () => {
    const actions = renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Add candidate' }));
    fireEvent.change(screen.getByLabelText('Candidate name'), { target: { value: 'New Candidate' } });
    fireEvent.change(screen.getByLabelText('Resume file'), { target: { files: [new File(['resume'], 'candidate.pdf', { type: 'application/pdf' })] } });
    fireEvent.submit(screen.getByLabelText('Resume file').closest('form')!);

    await waitFor(() => expect(actions.createCandidateWithResume).toHaveBeenCalledWith(expect.objectContaining({
      role_id: 'role-1',
      candidate_name: 'New Candidate',
      status: 'Pending',
      file: expect.any(File),
    })));
    expect(screen.getByRole('status')).toHaveTextContent('Candidate New Candidate added to Senior Recruiter.');

    fireEvent.click(screen.getByRole('button', { name: /Find matches/ }));
    expect(await screen.findByText('Matched Candidate')).toBeInTheDocument();
    expect(screen.getByText('Missing: ATS')).toBeInTheDocument();
  });

  it('confirms role creation from the roles workspace', async () => {
    const actions = renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Add Role' }));
    fireEvent.change(screen.getByLabelText('Job title'), { target: { value: 'Talent Partner' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save role' }));

    await waitFor(() => expect(actions.createRole).toHaveBeenCalledWith(expect.objectContaining({ job_title: 'Talent Partner' })));
    expect(screen.getByRole('status')).toHaveTextContent('Role Talent Partner created.');
  });

  it('adds an existing resume profile to the selected role without an upload', async () => {
    const actions = renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Use existing profile' }));
    expect(await screen.findByText('Database Candidate')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add to role' }));

    await waitFor(() => expect(actions.createCandidateFromProfile).toHaveBeenCalledWith({ role_id: 'role-1', candidate_id: 'candidate-2', status: 'New' }));
    expect(screen.getByRole('status')).toHaveTextContent('The existing resume was reused.');
  });

  it('explains unsupported resume files before submitting role intake', () => {
    const actions = renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Add candidate' }));
    fireEvent.change(screen.getByLabelText('Resume file'), { target: { files: [new File(['notes'], 'candidate.txt', { type: 'text/plain' })] } });

    expect(screen.getByRole('alert')).toHaveTextContent('Please choose a PDF or DOCX resume.');
    expect(actions.createCandidateWithResume).not.toHaveBeenCalled();
  });

  it('requires a resume before creating a role candidate profile', () => {
    const actions = renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Add candidate' }));
    fireEvent.change(screen.getByLabelText('Candidate name'), { target: { value: 'Resume Required Candidate' } });
    fireEvent.submit(screen.getByLabelText('Resume file').closest('form')!);

    expect(screen.getByRole('alert')).toHaveTextContent('Upload a PDF or DOCX resume to create the candidate profile.');
    expect(actions.createCandidateWithResume).not.toHaveBeenCalled();
  });

  it('keeps role intake open and preserves the resume when the upload API rejects it', async () => {
    const actions = renderPage({ createCandidateWithResume: vi.fn().mockRejectedValue(new Error('Resume service unavailable')) });

    fireEvent.click(screen.getByRole('button', { name: 'Add candidate' }));
    fireEvent.change(screen.getByLabelText('Candidate name'), { target: { value: 'Upload Retry Candidate' } });
    const file = new File(['resume'], 'retry-candidate.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText('Resume file'), { target: { files: [file] } });
    fireEvent.submit(screen.getByLabelText('Resume file').closest('form')!);

    expect(await screen.findByRole('alert')).toHaveTextContent('Resume service unavailable');
    expect(actions.createCandidateWithResume).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Add Candidate' })).toBeInTheDocument();
    expect(screen.getByLabelText('Candidate name')).toHaveValue('Upload Retry Candidate');
    expect(screen.getByLabelText('Resume file')).toBeInTheDocument();
  });

  it('confirms role deletion and surfaces recoverable action errors', async () => {
    const actions = renderPage({ deleteRole: vi.fn().mockRejectedValue(new Error('Role has linked history')) });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Senior Recruiter' }));
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Role has linked history');
    expect(actions.deleteRole).toHaveBeenCalledWith('role-1');
  });

  it('updates a shared candidate and preserves the row when deletion is rejected', async () => {
    const actions = renderPage({ deleteCandidate: vi.fn().mockRejectedValue(new Error('Candidate has linked history')) });

    fireEvent.change(screen.getByLabelText('Update Candidate One status'), { target: { value: 'Selected' } });
    expect(actions.updateCandidate).toHaveBeenCalledWith('submission-1', { status: 'Selected' });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Candidate One' }));
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Candidate has linked history');
    expect(actions.deleteCandidate).toHaveBeenCalledWith('submission-1');
    expect(screen.getByDisplayValue('Candidate One')).toBeInTheDocument();
  });
});
