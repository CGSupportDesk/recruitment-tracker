import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ClientForm } from './Forms';

describe('recruitment forms', () => {
  it('keeps the client form usable and shows the API error when saving fails', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('Client already exists.'));
    const onDone = vi.fn();

    render(<ClientForm onSubmit={onSubmit} onDone={onDone} />);
    fireEvent.change(screen.getByLabelText('Client name'), { target: { value: 'Acme' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save client' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Client already exists.');
    expect((screen.getByRole('button', { name: 'Save client' }) as HTMLButtonElement).disabled).toBe(false);
    expect(onDone).not.toHaveBeenCalled();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });
});
