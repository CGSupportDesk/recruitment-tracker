import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { useRecruitmentData } from './useRecruitmentData';
import type { Client } from '../types/recruitment';

const api = vi.hoisted(() => ({
  fetchRecruitmentData: vi.fn(),
  createClientRecord: vi.fn(),
  updateClientRecord: vi.fn(),
  deleteClientRecord: vi.fn(),
  createRoleRecord: vi.fn(),
  updateRoleRecord: vi.fn(),
  deleteRoleRecord: vi.fn(),
  createCandidateRecord: vi.fn(),
  updateCandidateRecord: vi.fn(),
  deleteCandidateRecord: vi.fn(),
}));

vi.mock('./recruitmentApi', () => api);

const client: Client = {
  id: 'client-1',
  client_name: 'Acme',
  onboarding_date: '2026-12-29',
  contact_person: null,
  contact_email: null,
  contact_phone: null,
  client_status: 'Active',
  notes: null,
  created_at: '2026-12-29T00:00:00Z',
  updated_at: '2026-12-29T00:00:00Z',
};

function Harness({ enabled = true }: { enabled?: boolean }) {
  const { clients, loading, error, actions } = useRecruitmentData(enabled);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const createClient = async () => {
    try {
      await actions.createClient({
        client_name: 'New client',
        onboarding_date: '2026-12-29',
        contact_person: null,
        contact_email: null,
        contact_phone: null,
        client_status: 'Active',
        notes: null,
      });
    } catch (reason) {
      setMutationError(reason instanceof Error ? reason.message : 'Mutation failed');
    }
  };
  return <div>
    <span data-testid="loading">{String(loading)}</span>
    <span data-testid="client-count">{clients.length}</span>
    {(error || mutationError) && <span role="alert">{error || mutationError}</span>}
    <button type="button" onClick={() => void createClient()}>Create client</button>
  </div>;
}

describe('useRecruitmentData mutation lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchRecruitmentData.mockResolvedValue({ clients: [client], roles: [], candidates: [] });
    api.createClientRecord.mockResolvedValue(client);
  });

  afterEach(cleanup);

  it('refreshes shared data after a successful client mutation', async () => {
    render(<Harness />);
    await waitFor(() => expect(screen.getByTestId('client-count')).toHaveTextContent('1'));
    fireEvent.click(screen.getByRole('button', { name: 'Create client' }));
    await waitFor(() => expect(api.fetchRecruitmentData).toHaveBeenCalledTimes(2));
    expect(api.createClientRecord).toHaveBeenCalledWith(expect.objectContaining({ client_name: 'New client' }));
  });

  it('propagates a rejected mutation without replacing the loaded data', async () => {
    api.createClientRecord.mockRejectedValue(new Error('Client already exists'));
    render(<Harness />);
    await waitFor(() => expect(screen.getByTestId('client-count')).toHaveTextContent('1'));
    fireEvent.click(screen.getByRole('button', { name: 'Create client' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Client already exists'));
    expect(screen.getByTestId('client-count')).toHaveTextContent('1');
    expect(api.fetchRecruitmentData).toHaveBeenCalledTimes(1);
  });

  it('does not fetch recruitment data when disabled', async () => {
    render(<Harness enabled={false} />);
    expect(api.fetchRecruitmentData).not.toHaveBeenCalled();
    expect(screen.getByTestId('loading')).toHaveTextContent('false');
  });
});
