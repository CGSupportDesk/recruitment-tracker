import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { SetupRequired } from './SetupRequired';

describe('SetupRequired', () => {
  it('shows Oracle-specific setup instructions for the hosted API', () => {
    render(<SetupRequired provider="oracle" />);

    expect(screen.getByRole('heading', { name: 'Connect Oracle API to continue' })).toBeInTheDocument();
    expect(screen.getByText(/backend\/migrations/)).toBeInTheDocument();
    expect(screen.getByText(/Set VITE_API_BASE_URL to the HTTPS Oracle API origin/)).toBeInTheDocument();
    expect(screen.queryByText(/Connect Neon/)).not.toBeInTheDocument();
  });
});
