import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClientsPage } from './ClientsPage';
import { RolesPage } from './RolesPage';
import type { CandidateSubmission, Client, Role } from '../types/recruitment';

vi.mock('../lib/apiClient', () => ({
  fetchOracleRoleMatches: vi.fn(),
  usesOracleApi: true,
}));

import { fetchOracleRoleMatches } from '../lib/apiClient';

const clients: Client[] = [
  {
    id: 'client-1', client_name: 'Acme', onboarding_date: '2026-10-01', contact_person: 'A One',
    contact_email: 'a@example.test', contact_phone: null, client_status: 'Active', notes: null,
    created_at: '2026-10-01', updated_at: '2026-10-01',
  },
  {
    id: 'client-2', client_name: 'Beta', onboarding_date: '2026-10-02', contact_person: 'B Two',
    contact_email: 'b@example.test', contact_phone: null, client_status: 'On Hold', notes: null,
    created_at: '2026-10-02', updated_at: '2026-10-02',
  },
];

const roles: Role[] = [
  {
    id: 'role-1', client_id: 'client-1', job_title: 'Recruiter', role_received_date: '2026-10-01', budget: null,
    openings: 1, experience_required: '2 years', required_skills: 'Sourcing', job_location: 'Remote',
    qualifications: null, priority: 'High', role_status: 'Open', job_description: null, internal_notes: null,
    completion_date: null, created_at: '2026-10-01', updated_at: '2026-10-01',
  },
  {
    id: 'role-2', client_id: 'client-2', job_title: 'Account Manager', role_received_date: '2026-10-02', budget: null,
    openings: 2, experience_required: '3 years', required_skills: 'Accounts', job_location: 'Hybrid',
    qualifications: null, priority: 'Medium', role_status: 'In Progress', job_description: null, internal_notes: null,
    completion_date: null, created_at: '2026-10-02', updated_at: '2026-10-02',
  },
];

const candidates: CandidateSubmission[] = [{
  id: 'candidate-1', role_id: 'role-2', candidate_name: 'Candidate One', date_shared: '2026-10-03',
  status: 'Pending', remarks: 'Follow up', created_at: '2026-10-03', updated_at: '2026-10-03',
}];

const clientActions = {
  createClient: vi.fn().mockResolvedValue(undefined),
  updateClient: vi.fn().mockResolvedValue(undefined),
  deleteClient: vi.fn().mockResolvedValue(undefined),
  createRole: vi.fn().mockResolvedValue(undefined),
};

const roleActions = {
  createRole: vi.fn().mockResolvedValue(undefined),
  updateRole: vi.fn().mockResolvedValue(undefined),
  deleteRole: vi.fn().mockResolvedValue(undefined),
  createCandidate: vi.fn().mockResolvedValue(undefined),
  createCandidateWithResume: vi.fn().mockResolvedValue(undefined),
  createCandidateFromProfile: vi.fn().mockResolvedValue(undefined),
  updateCandidate: vi.fn().mockResolvedValue(undefined),
  deleteCandidate: vi.fn().mockResolvedValue(undefined),
};

describe('client and role table keyboard interactions', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('selects a client row with Enter and keeps record-specific actions labeled', () => {
    render(<ClientsPage clients={clients} roles={roles} candidates={candidates} actions={clientActions} />);

    expect(screen.getByRole('table').parentElement).toHaveClass('responsive-table-container');
    const betaRow = screen.getByRole('row', { name: /Beta/ });
    fireEvent.keyDown(betaRow, { key: 'Enter' });

    expect(screen.getByRole('heading', { name: 'Beta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Beta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete Beta' })).toBeInTheDocument();
  });

  it('selects the first client when async data arrives after the page mounts', async () => {
    const { rerender } = render(<ClientsPage clients={[]} roles={roles} candidates={candidates} actions={clientActions} />);

    rerender(<ClientsPage clients={clients} roles={roles} candidates={candidates} actions={clientActions} />);

    expect(await screen.findByRole('heading', { name: 'Acme' })).toBeInTheDocument();
  });

  it('selects a role row with Space and keeps record-specific actions labeled', () => {
    render(<RolesPage clients={clients} roles={roles} candidates={candidates} actions={roleActions} />);

    const betaRoleRow = screen.getByRole('row', { name: /Account Manager/ });
    fireEvent.keyDown(betaRoleRow, { key: ' ' });

    expect(screen.getByRole('heading', { name: 'Account Manager' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Account Manager' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete Account Manager' })).toBeInTheDocument();
    expect(screen.getByLabelText('Candidate name for Candidate One')).toBeInTheDocument();
    expect(screen.getByLabelText('Date shared for Candidate One')).toBeInTheDocument();
    expect(screen.getByLabelText('Update Candidate One status')).toBeInTheDocument();
    expect(screen.getByLabelText('Remarks for Candidate One')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete Candidate One' })).toBeInTheDocument();
  });

  it('selects the first role when async data arrives after the page mounts', async () => {
    const { rerender } = render(<RolesPage clients={clients} roles={[]} candidates={candidates} actions={roleActions} />);

    rerender(<RolesPage clients={clients} roles={roles} candidates={candidates} actions={roleActions} />);

    expect(await screen.findByRole('heading', { name: 'Recruiter' })).toBeInTheDocument();
  });

  it('explains an empty role database and offers a first-role action', () => {
    render(<RolesPage clients={clients} roles={[]} candidates={[]} actions={roleActions} />);

    expect(screen.getByText('No roles yet')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add your first role' }));
    expect(screen.getByRole('heading', { name: 'Add Role' })).toBeInTheDocument();
  });

  it('updates role status and renders explainable match results', async () => {
    vi.mocked(fetchOracleRoleMatches).mockResolvedValue([{
      candidate_id: 'candidate-1',
      candidate_name: 'Candidate One',
      score: 82,
      components: { skills: 90, experience: 70 },
      matched_skills: ['Sourcing'],
      missing_skills: ['ATS'],
      reasons: ['Strong sourcing experience.'],
      availability: 'Available now',
    }]);
    render(<RolesPage clients={clients} roles={roles} candidates={candidates} actions={roleActions} />);

    fireEvent.change(screen.getAllByLabelText('Update Recruiter status')[0], { target: { value: 'Filled' } });
    expect(roleActions.updateRole).toHaveBeenCalledWith('role-1', { role_status: 'Filled' });
    fireEvent.click(screen.getByRole('button', { name: 'Find matches' }));

    await waitFor(() => expect(fetchOracleRoleMatches).toHaveBeenCalledWith('role-1'));
    expect(await screen.findByText('82% match')).toBeInTheDocument();
    expect(screen.getByText('Matches: Sourcing')).toBeInTheDocument();
    expect(screen.getByText('Missing: ATS')).toBeInTheDocument();
    expect(screen.getByText('Strong sourcing experience.')).toBeInTheDocument();
  });

  it('shows a recoverable error when role deletion is rejected', async () => {
    const actions = { ...roleActions, deleteRole: vi.fn().mockRejectedValue(new Error('Role has linked applications')) };
    render(<RolesPage clients={clients} roles={roles} candidates={candidates} actions={actions} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete Recruiter' }));
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Role has linked applications');
  });

  it('shows a recoverable error when an inline role update is rejected', async () => {
    const actions = { ...roleActions, updateRole: vi.fn().mockRejectedValue(new Error('Role update rejected')) };
    render(<RolesPage clients={clients} roles={roles} candidates={candidates} actions={actions} />);
    fireEvent.change(screen.getAllByLabelText('Update Recruiter status')[0], { target: { value: 'Filled' } });

    expect(await screen.findByRole('alert')).toHaveTextContent('Role update rejected');
  });

  it('creates a role and adds a candidate to the selected role', async () => {
    render(<RolesPage clients={clients} roles={roles} candidates={candidates} actions={roleActions} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add Role' }));
    fireEvent.change(screen.getByLabelText('Job title'), { target: { value: 'Talent Partner' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save role' }));
    await waitFor(() => expect(roleActions.createRole).toHaveBeenCalledWith(expect.objectContaining({ job_title: 'Talent Partner', client_id: 'client-1' })));

    fireEvent.click(screen.getByRole('row', { name: /Account Manager/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add candidate' }));
    fireEvent.change(screen.getByLabelText('Candidate name'), { target: { value: 'Candidate Two' } });
    fireEvent.change(screen.getByLabelText('Resume file'), { target: { files: [new File(['resume'], 'candidate-two.pdf', { type: 'application/pdf' })] } });
    fireEvent.submit(screen.getByLabelText('Resume file').closest('form')!);
    await waitFor(() => expect(roleActions.createCandidateWithResume).toHaveBeenCalledWith(expect.objectContaining({ role_id: 'role-2', candidate_name: 'Candidate Two', status: 'Pending', file: expect.any(File) })));
  });
});
