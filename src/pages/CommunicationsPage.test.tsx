import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommunicationsPage } from './CommunicationsPage';

const api = vi.hoisted(() => ({
  fetchOracleCommunications: vi.fn(),
  createOracleCommunication: vi.fn(),
}));

vi.mock('../lib/apiClient', () => api);

const candidate = { id: 'application-1', candidate_entity_id: 'candidate-1', role_id: 'role-1', candidate_name: 'Candidate One', date_shared: '2026-10-01', status: 'New' as const, remarks: null, candidate_email: null, candidate_phone: null, interview_comments: null, interview_date: null, created_at: '2026-10-01', updated_at: '2026-10-01' };
const client = { id: 'client-1', client_name: 'Acme', onboarding_date: '2026-10-01', contact_person: null, contact_email: null, contact_phone: null, client_status: 'Active' as const, notes: null, created_at: '2026-10-01', updated_at: '2026-10-01' };

describe('CommunicationsPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('loads and labels communication history by candidate or client', async () => {
    api.fetchOracleCommunications.mockResolvedValue([{ id: 'communication-1', candidate_id: 'candidate-1', client_id: null, channel: 'call', direction: 'outbound', summary: 'Discussed interview availability.', contact_at: '2026-10-11T10:00:00Z', external_reference: null, created_by: 'lead-1', created_at: '2026-10-11T10:00:00Z' }]);
    render(<CommunicationsPage clients={[client]} candidates={[candidate]} />);

    expect(await screen.findByText('Discussed interview availability.')).toBeInTheDocument();
    expect(screen.getAllByText('Candidate One')).toHaveLength(2);
    expect(screen.getByText(/call · outbound/)).toBeInTheDocument();
  });

  it('requires a target and saves a candidate communication note', async () => {
    api.fetchOracleCommunications.mockResolvedValue([]);
    api.createOracleCommunication.mockResolvedValue({ id: 'communication-2', candidate_id: 'candidate-1', client_id: null, channel: 'whatsapp', direction: 'outbound', summary: 'Sent interview confirmation.', contact_at: null, external_reference: null, created_by: 'lead-1', created_at: '2026-10-11T10:00:00Z' });
    render(<CommunicationsPage clients={[client]} candidates={[candidate]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Save communication note' }));
    expect(await screen.findByText('Select a candidate or client first.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Communication candidate'), { target: { value: 'candidate-1' } });
    fireEvent.change(screen.getByLabelText('Communication channel'), { target: { value: 'whatsapp' } });
    fireEvent.change(screen.getByLabelText('Communication summary'), { target: { value: 'Sent interview confirmation.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save communication note' }));

    await waitFor(() => expect(api.createOracleCommunication).toHaveBeenCalledWith(expect.objectContaining({ candidate_id: 'candidate-1', channel: 'whatsapp', summary: 'Sent interview confirmation.' })));
    expect(await screen.findByText('Communication note saved.')).toBeInTheDocument();
  });

  it('loads the next history page without replacing the current timeline', async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => ({ id: `communication-${index}`, candidate_id: 'candidate-1', client_id: null, channel: 'note' as const, direction: 'outbound' as const, summary: `History note ${index}`, contact_at: null, external_reference: null, created_by: 'lead-1', created_at: '2026-10-11T10:00:00Z' }));
    api.fetchOracleCommunications.mockResolvedValueOnce(firstPage).mockResolvedValueOnce([]);
    render(<CommunicationsPage clients={[client]} candidates={[candidate]} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Load more communication history' }));
    await waitFor(() => expect(api.fetchOracleCommunications).toHaveBeenLastCalledWith({ limit: 100, offset: 100 }));
    expect(screen.getByText('History note 0')).toBeInTheDocument();
  });

  it('announces a communication save failure as an alert', async () => {
    api.fetchOracleCommunications.mockResolvedValue([]);
    api.createOracleCommunication.mockRejectedValue(new Error('Communication service unavailable'));
    render(<CommunicationsPage clients={[client]} candidates={[candidate]} />);

    fireEvent.change(screen.getByLabelText('Communication candidate'), { target: { value: 'candidate-1' } });
    fireEvent.change(screen.getByLabelText('Communication summary'), { target: { value: 'Follow-up note' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save communication note' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Communication service unavailable');
  });
});
