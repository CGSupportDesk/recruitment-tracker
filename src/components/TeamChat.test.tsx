import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeamChat } from './TeamChat';

const mocks = vi.hoisted(() => ({
  fetchChat: vi.fn(),
  markChatRead: vi.fn(),
  sendChatMessage: vi.fn(),
}));

vi.mock('../lib/apiClient', () => ({
  fetchChat: mocks.fetchChat,
  markChatRead: mocks.markChatRead,
  sendChatMessage: mocks.sendChatMessage,
}));

const profile = { id: 'user-1', username: 'admin', full_name: 'Admin User', role: 'admin' as const };

const messages = [
  {
    id: 'message-1',
    sender_id: 'user-2',
    sender_name: 'HR Lead',
    body: 'Please review the interview feedback.',
    created_at: '2026-12-24T09:00:00Z',
  },
  {
    id: 'message-2',
    sender_id: 'user-1',
    sender_name: 'Admin User',
    body: 'I will take care of it.',
    created_at: '2026-12-24T09:01:00Z',
  },
];

describe('TeamChat', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('does not render while closed', () => {
    const { container } = render(<TeamChat profile={profile} open={false} onClose={vi.fn()} onRead={vi.fn()} />);

    expect(container).toBeEmptyDOMElement();
    expect(mocks.fetchChat).not.toHaveBeenCalled();
  });

  it('loads messages, marks them read and distinguishes the current user', async () => {
    const onRead = vi.fn();
    mocks.fetchChat.mockResolvedValue({ messages, unread_count: 1 });
    mocks.markChatRead.mockResolvedValue({ ok: true });

    render(<TeamChat profile={profile} open onClose={vi.fn()} onRead={onRead} />);

    expect(await screen.findByText('Please review the interview feedback.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Team chat' })).toBeInTheDocument();
    expect(screen.getByRole('log', { name: 'Team chat messages' })).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('HR Lead')).toBeInTheDocument();
    expect(screen.getByText('You')).toBeInTheDocument();
    await waitFor(() => expect(mocks.markChatRead).toHaveBeenCalledTimes(1));
    expect(onRead).toHaveBeenCalledTimes(1);
  });

  it('focuses the close control and closes on Escape', async () => {
    const onClose = vi.fn();
    mocks.fetchChat.mockResolvedValue({ messages: [], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });

    render(<TeamChat profile={profile} open onClose={onClose} onRead={vi.fn()} />);

    expect(await screen.findByRole('button', { name: 'Close team chat' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('sends a trimmed message and refreshes the conversation', async () => {
    mocks.fetchChat
      .mockResolvedValueOnce({ messages: [], unread_count: 0 })
      .mockResolvedValueOnce({ messages: [{ ...messages[1], body: 'Hello team' }], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });
    mocks.sendChatMessage.mockResolvedValue({ message: { ...messages[1], body: 'Hello team' } });

    render(<TeamChat profile={profile} open onClose={vi.fn()} onRead={vi.fn()} />);
    const input = await screen.findByRole('textbox', { name: 'Chat message' });
    fireEvent.change(input, { target: { value: '  Hello team  ' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => expect(mocks.sendChatMessage).toHaveBeenCalledWith('Hello team'));
    await waitFor(() => expect(mocks.fetchChat).toHaveBeenCalledTimes(2));
    expect(input).toHaveValue('');
    expect(await screen.findByText('Hello team')).toBeInTheDocument();
  });

  it('shows a readable error when chat loading fails', async () => {
    mocks.fetchChat.mockRejectedValue(new Error('chat unavailable'));

    render(<TeamChat profile={profile} open onClose={vi.fn()} onRead={vi.fn()} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('chat unavailable');
  });

  it('recovers from a chat load failure with Retry', async () => {
    mocks.fetchChat
      .mockRejectedValueOnce(new Error('chat unavailable'))
      .mockResolvedValueOnce({ messages: [{ ...messages[1], body: 'Recovered chat' }], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });

    render(<TeamChat profile={profile} open onClose={vi.fn()} onRead={vi.fn()} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('chat unavailable');
    fireEvent.click(screen.getByRole('button', { name: 'Retry loading team chat' }));

    await waitFor(() => expect(mocks.fetchChat).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('Recovered chat')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps the draft and shows a readable error when sending fails', async () => {
    mocks.fetchChat.mockResolvedValue({ messages: [], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });
    mocks.sendChatMessage.mockRejectedValue(new Error('message rejected'));

    render(<TeamChat profile={profile} open onClose={vi.fn()} onRead={vi.fn()} />);
    const input = await screen.findByRole('textbox', { name: 'Chat message' });
    fireEvent.change(input, { target: { value: 'Keep this draft' } });
    fireEvent.submit(input.closest('form')!);

    expect(await screen.findByRole('alert')).toHaveTextContent('message rejected');
    expect(input).toHaveValue('Keep this draft');
  });
});
