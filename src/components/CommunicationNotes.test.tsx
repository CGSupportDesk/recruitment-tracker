import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommunicationNotes } from './CommunicationNotes';

const api = vi.hoisted(() => ({ fetchOracleCommunications: vi.fn(), createOracleCommunication: vi.fn() }));
vi.mock('../lib/apiClient', () => api);

describe('CommunicationNotes', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks(); });

  it('keeps contact notes inside the selected record and saves a simple update', async () => {
    api.fetchOracleCommunications.mockResolvedValue([]);
    api.createOracleCommunication.mockResolvedValue({ id: 'note-1', channel: 'call', summary: 'Confirmed interview timing.', contact_at: null });
    render(<CommunicationNotes candidateId="candidate-1" title="Candidate notes" />);

    expect(await screen.findByText('No notes yet. Add the first contact update above.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Contact note'), { target: { value: 'Confirmed interview timing.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save contact note' }));

    await waitFor(() => expect(api.createOracleCommunication).toHaveBeenCalledWith(expect.objectContaining({ candidate_id: 'candidate-1', client_id: null, summary: 'Confirmed interview timing.', channel: 'call', direction: 'outbound' })));
    expect(await screen.findByText('Note saved.')).toBeInTheDocument();
  });
});
