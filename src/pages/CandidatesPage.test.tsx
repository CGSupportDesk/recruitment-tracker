import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CandidatesPage } from './CandidatesPage';

vi.mock('../lib/apiClient', () => ({
  fetchTeam: vi.fn().mockResolvedValue({ users: [] }),
  fetchOracleCandidateHistory: vi.fn(),
  usesOracleApi: false,
}));

function ChangeSearchButton() {
  const navigate = useNavigate();
  return <button onClick={() => navigate('/candidates?search=Updated')}>Change search</button>;
}

describe('CandidatesPage search query', () => {
  afterEach(() => cleanup());

  it('hydrates and refreshes its filter from router search parameters', async () => {
    render(
      <MemoryRouter initialEntries={['/candidates?search=Initial']}>
        <ChangeSearchButton />
        <CandidatesPage candidates={[]} roles={[]} role="admin" updateCandidate={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByPlaceholderText('Search name, email, or owner')).toHaveValue('Initial');
    fireEvent.click(screen.getByRole('button', { name: 'Change search' }));
    await waitFor(() => expect(screen.getByPlaceholderText('Search name, email, or owner')).toHaveValue('Updated'));
  });
});
