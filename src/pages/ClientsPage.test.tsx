import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClientsPage } from './ClientsPage';
import type { CandidateSubmission, Client, Role } from '../types/recruitment';

const notesApi = vi.hoisted(() => ({
  fetchOracleCommunications: vi.fn().mockResolvedValue([]),
  createOracleCommunication: vi.fn().mockResolvedValue({}),
}));

vi.mock('../lib/apiClient', () => notesApi);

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
  job_description: null,
  internal_notes: null,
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

function renderPage(overrides: Partial<Parameters<typeof ClientsPage>[0]['actions']> = {}) {
  const actions = {
    createClient: vi.fn().mockResolvedValue(undefined),
    updateClient: vi.fn().mockResolvedValue(undefined),
    deleteClient: vi.fn().mockResolvedValue(undefined),
    createRole: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  render(<ClientsPage clients={[client]} roles={[role]} candidates={[candidate]} actions={actions} />);
  return actions;
}

describe('ClientsPage', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('opens with the first client selected and shows role and candidate totals', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Clients' })).toBeInTheDocument();
    expect(screen.getAllByText('Acme Hiring')).toHaveLength(2);
    expect(screen.getByText('Senior Recruiter')).toBeInTheDocument();
    expect(screen.getByText('Candidates Shared')).toBeInTheDocument();
    expect(screen.getByText('Priya Shah')).toBeInTheDocument();
    expect(screen.getByRole('table').querySelector('caption')).toHaveTextContent('Client recruitment overview');
    expect(screen.getAllByRole('columnheader').every((header) => header.getAttribute('scope') === 'col')).toBe(true);
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument();
  });

  it('uses exact server rollups when the bounded bootstrap payload is sliced', () => {
    const actions = {
      createClient: vi.fn().mockResolvedValue(undefined),
      updateClient: vi.fn().mockResolvedValue(undefined),
      deleteClient: vi.fn().mockResolvedValue(undefined),
      createRole: vi.fn().mockResolvedValue(undefined),
    };
    render(<ClientsPage clients={[client]} roles={[]} candidates={[]} clientStats={{ 'client-1': { totalRoles: 12, activeRoles: 8, candidatesShared: 47 } }} actions={actions} />);

    const clientRow = screen.getByRole('row', { name: /Acme Hiring/ });
    expect(clientRow).toHaveTextContent('8');
    expect(clientRow).toHaveTextContent('12');
    expect(clientRow).toHaveTextContent('47');
  });

  it('filters clients and submits the add-client form', async () => {
    const actions = renderPage();
    fireEvent.change(screen.getByLabelText('Search clients'), { target: { value: 'missing' } });
    expect(screen.queryByRole('row', { name: /Acme Hiring/ })).not.toBeInTheDocument();
    expect(screen.getByText('Senior Recruiter')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Search clients'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Client' }));
    fireEvent.change(screen.getByLabelText('Client name'), { target: { value: 'New Client' } });
    fireEvent.change(screen.getByLabelText('Contact email'), { target: { value: 'new@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save client' }));

    await waitFor(() => expect(actions.createClient).toHaveBeenCalledWith(expect.objectContaining({
      client_name: 'New Client',
      contact_email: 'new@example.com',
      client_status: 'Active',
    })));
    expect(screen.queryByRole('heading', { name: 'Add Client' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Client New Client created.');
  });

  it('edits a client and closes the form after the update succeeds', async () => {
    const actions = renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Acme Hiring' }));
    fireEvent.change(screen.getByLabelText('Client name'), { target: { value: 'Acme Hiring India' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save client' }));

    await waitFor(() => expect(actions.updateClient).toHaveBeenCalledWith('client-1', expect.objectContaining({
      client_name: 'Acme Hiring India',
    })));
    expect(screen.queryByRole('heading', { name: 'Edit Client' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Client Acme Hiring India updated.');
  });

  it('selects a client row from the keyboard without activating its action controls', () => {
    const secondClient: Client = { ...client, id: 'client-2', client_name: 'Second Client', contact_person: 'Asha' };
    const actions = {
      createClient: vi.fn().mockResolvedValue(undefined),
      updateClient: vi.fn().mockResolvedValue(undefined),
      deleteClient: vi.fn().mockResolvedValue(undefined),
      createRole: vi.fn().mockResolvedValue(undefined),
    };
    render(<ClientsPage clients={[client, secondClient]} roles={[]} candidates={[]} actions={actions} />);

    const secondRow = screen.getByRole('row', { name: /Second Client/ });
    fireEvent.keyDown(secondRow, { key: 'Enter' });

    expect(screen.getByRole('heading', { name: 'Second Client' })).toBeInTheDocument();
    expect(actions.updateClient).not.toHaveBeenCalled();
  });

  it('confirms and delegates client deletion', async () => {
    const actions = renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Acme Hiring' }));
    expect(screen.getByRole('dialog', { name: 'Delete client?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/ }));

    await waitFor(() => expect(actions.deleteClient).toHaveBeenCalledWith('client-1'));
    expect(screen.getByRole('status')).toHaveTextContent('Client Acme Hiring deleted.');
  });

  it('confirms role creation from the selected client detail', async () => {
    const actions = renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Add Role' }));
    fireEvent.change(screen.getByLabelText('Job title'), { target: { value: 'Talent Partner' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save role' }));

    await waitFor(() => expect(actions.createRole).toHaveBeenCalledWith(expect.objectContaining({
      client_id: 'client-1',
      job_title: 'Talent Partner',
    })));
    expect(screen.queryByRole('heading', { name: 'Add Role' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Role Talent Partner created.');
  });

  it('keeps the role form open when role creation fails', async () => {
    const actions = renderPage({ createRole: vi.fn().mockRejectedValue(new Error('Role service unavailable')) });
    fireEvent.click(screen.getByRole('button', { name: 'Add Role' }));
    fireEvent.change(screen.getByLabelText('Job title'), { target: { value: 'Retry Recruiter' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save role' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Role service unavailable');
    expect(screen.getByRole('heading', { name: 'Add Role' })).toBeInTheDocument();
    expect(screen.getByLabelText('Job title')).toHaveValue('Retry Recruiter');
    expect(actions.createRole).toHaveBeenCalledTimes(1);
  });

  it('shows a recoverable error when client deletion is rejected', async () => {
    renderPage({ deleteClient: vi.fn().mockRejectedValue(new Error('Client has linked recruitment history')) });
    fireEvent.click(screen.getByRole('button', { name: 'Delete Acme Hiring' }));
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Client has linked recruitment history');
  });

  it('shows a recoverable error when client creation fails', async () => {
    const actions = renderPage({ createClient: vi.fn().mockRejectedValue(new Error('Client already exists')) });
    fireEvent.click(screen.getByRole('button', { name: 'Add Client' }));
    fireEvent.change(screen.getByLabelText('Client name'), { target: { value: 'Duplicate Client' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save client' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Client already exists');
    expect(actions.createClient).toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Add Client' })).toBeInTheDocument();
  });

  it('keeps client contact notes inside the selected client detail', async () => {
    notesApi.fetchOracleCommunications.mockResolvedValue([
      { id: 'note-1', channel: 'call', summary: 'Client confirmed the interview panel.', contact_at: null },
    ]);
    notesApi.createOracleCommunication.mockResolvedValue({
      id: 'note-2', channel: 'whatsapp', summary: 'Shared the updated shortlist.', contact_at: null,
    });

    renderPage();

    expect(await screen.findByText('Client confirmed the interview panel.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Contact note'), { target: { value: 'Shared the updated shortlist.' } });
    fireEvent.change(screen.getByLabelText('Note channel'), { target: { value: 'whatsapp' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save contact note' }));

    await waitFor(() => expect(notesApi.createOracleCommunication).toHaveBeenCalledWith(expect.objectContaining({
      client_id: 'client-1', candidate_id: null, channel: 'whatsapp', direction: 'outbound', summary: 'Shared the updated shortlist.',
    })));
    expect(await screen.findByText('Note saved.')).toBeInTheDocument();
    expect(screen.getByText('Shared the updated shortlist.')).toBeInTheDocument();
  });

  it('explains an empty client database and offers a first-client action', () => {
    const actions = {
      createClient: vi.fn().mockResolvedValue(undefined),
      updateClient: vi.fn().mockResolvedValue(undefined),
      deleteClient: vi.fn().mockResolvedValue(undefined),
      createRole: vi.fn().mockResolvedValue(undefined),
    };
    render(<ClientsPage clients={[]} roles={[]} candidates={[]} actions={actions} />);

    expect(screen.getByText('No clients yet')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add your first client' }));
    expect(screen.getByRole('heading', { name: 'Add Client' })).toBeInTheDocument();
  });
});
