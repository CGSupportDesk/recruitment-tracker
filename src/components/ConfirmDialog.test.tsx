import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

describe('ConfirmDialog', () => {
  afterEach(cleanup);

  it('renders an accessible confirmation and delegates the destructive action', () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(<ConfirmDialog open title="Delete client?" message="This cannot be undone." onClose={onClose} onConfirm={onConfirm} />);

    expect(screen.getByRole('dialog', { name: 'Delete client?' })).toHaveTextContent('This cannot be undone.');
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/ }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('disables destructive controls while busy', () => {
    render(<ConfirmDialog open title="Delete user?" message="Wait." busy onClose={vi.fn()} onConfirm={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Deleting...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});
