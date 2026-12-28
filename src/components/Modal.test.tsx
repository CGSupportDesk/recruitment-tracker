import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

describe('Modal', () => {
  afterEach(cleanup);

  it('focuses the close control and closes on Escape', () => {
    const onClose = vi.fn();
    render(<Modal title="Edit client" open onClose={onClose}>Form content</Modal>);

    expect(screen.getByRole('dialog', { name: 'Edit client' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders nothing while closed', () => {
    render(<Modal title="Hidden" open={false} onClose={vi.fn()}>Hidden content</Modal>);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
