import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlacementsPage } from './PlacementsPage';

vi.mock('../lib/apiClient', () => ({
  createOraclePlacement: vi.fn(),
  fetchOracleApplications: vi.fn().mockResolvedValue({ applications: [] }),
  fetchOraclePlacements: vi.fn().mockResolvedValue({ placements: [] }),
  updateOraclePlacement: vi.fn(),
}));

describe('PlacementsPage', () => {
  afterEach(() => cleanup());

  it('exposes labeled creation controls and a clear empty state', async () => {
    render(<PlacementsPage />);

    expect(await screen.findByLabelText('Application for new placement')).toBeInTheDocument();
    expect(screen.getByLabelText('Status for new placement')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create placement record' })).toBeDisabled();
    expect(screen.getByText('No placement records yet.')).toBeInTheDocument();
  });
});
