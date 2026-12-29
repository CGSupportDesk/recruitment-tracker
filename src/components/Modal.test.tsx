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

  it('keeps Tab navigation inside the dialog', () => {
    render(<Modal title="Edit client" open onClose={vi.fn()}><button type="button">Save client</button></Modal>);

    const close = screen.getByRole('button', { name: 'Close' });
    const save = screen.getByRole('button', { name: 'Save client' });
    expect(close).toHaveFocus();
    save.focus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(close).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(save).toHaveFocus();
  });

  it('returns focus to the control that opened it after closing', () => {
    const onClose = vi.fn();
    const { rerender } = render(<><button type="button">Open editor</button><Modal title="Edit client" open={false} onClose={onClose}>Form content</Modal></>);
    const trigger = screen.getByRole('button', { name: 'Open editor' });
    trigger.focus();
    rerender(<><button type="button">Open editor</button><Modal title="Edit client" open onClose={onClose}>Form content</Modal></>);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    rerender(<><button type="button">Open editor</button><Modal title="Edit client" open={false} onClose={onClose}>Form content</Modal></>);
    expect(trigger).toHaveFocus();
  });

  it('does not steal focus when an open dialog rerenders', () => {
    const { rerender } = render(<Modal title="Edit client" open onClose={() => undefined}><label>Client name<input aria-label="Client name" /></label></Modal>);
    const input = screen.getByRole('textbox', { name: 'Client name' });
    input.focus();

    rerender(<Modal title="Edit client" open onClose={() => undefined}><label>Client name<input aria-label="Client name" /></label></Modal>);

    expect(input).toHaveFocus();
  });

  it('renders nothing while closed', () => {
    render(<Modal title="Hidden" open={false} onClose={vi.fn()}>Hidden content</Modal>);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
