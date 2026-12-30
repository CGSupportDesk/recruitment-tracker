import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it } from 'vitest';
import { SetupRequired } from './SetupRequired';

describe('SetupRequired', () => {
  afterEach(cleanup);

  it('shows Oracle-specific setup instructions for the hosted API', () => {
    render(<SetupRequired provider="oracle" />);

    expect(screen.getByRole('heading', { name: 'Connect Oracle API to continue' })).toBeInTheDocument();
    expect(screen.getByRole('main', { name: 'Connect Oracle API to continue' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to setup instructions' })).toHaveAttribute('href', '#setup-required-content');
    expect(document.getElementById('main-content')).toBeInTheDocument();
    expect(document.getElementById('setup-required-content')).toHaveAttribute('tabindex', '-1');
    expect(screen.getByText(/backend\/migrations/)).toBeInTheDocument();
    expect(screen.getByText(/Set VITE_API_BASE_URL to the HTTPS Oracle API origin/)).toBeInTheDocument();
    expect(screen.queryByText(/Connect Neon/)).not.toBeInTheDocument();
  });

  it('keeps local compatibility setup provider-neutral', () => {
    render(<SetupRequired />);

    expect(screen.getByRole('heading', { name: 'Connect database to continue' })).toBeInTheDocument();
    expect(screen.getByRole('main', { name: 'Connect database to continue' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to setup instructions' })).toHaveAttribute('href', '#setup-required-content');
    expect(screen.getByText(/local database migrations/)).toBeInTheDocument();
    expect(screen.queryByText(/Neon|neon/)).not.toBeInTheDocument();
  });
});
