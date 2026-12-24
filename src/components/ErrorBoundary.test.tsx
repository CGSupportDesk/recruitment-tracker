import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

function BrokenSection(): never {
  throw new Error('section failed');
}

describe('ErrorBoundary', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows a recoverable fallback instead of a blank workspace', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<ErrorBoundary><BrokenSection /></ErrorBoundary>);

    expect(screen.getByRole('alert')).toHaveTextContent('This section could not be displayed');
    expect(screen.getByRole('button', { name: 'Retry section' })).toBeInTheDocument();
  });

  it('retries the section after the fallback action', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldFail = true;
    function FlakySection() {
      if (shouldFail) throw new Error('temporary section failure');
      return <div>Healthy section</div>;
    }

    render(<ErrorBoundary><FlakySection /></ErrorBoundary>);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry section' }));
    expect(screen.getByText('Healthy section')).toBeInTheDocument();
  });
});
