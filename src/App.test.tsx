import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { describe, expect, it, vi } from 'vitest';
import { ApiUnavailableScreen } from './App';

describe('ApiUnavailableScreen', () => {
  it('explains an unavailable API and provides a retry action', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });

    render(<ApiUnavailableScreen />);

    expect(screen.getByRole('heading', { name: 'truhyre is temporarily unavailable' })).toBeInTheDocument();
    expect(screen.getByText(/recruitment API could not be reached/i)).toBeInTheDocument();
    screen.getByRole('button', { name: 'Retry connection' }).click();
    expect(reload).toHaveBeenCalled();

    vi.unstubAllGlobals();
  });
});
