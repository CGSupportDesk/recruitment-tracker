import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('loads messages, marks them read and distinguishes the current user', async () => {
    mocks.fetchChat.mockResolvedValue({ messages, unread_count: 1 });
    mocks.markChatRead.mockResolvedValue({ ok: true });

    render(<TeamChat profile={profile} />);

    expect(await screen.findByText('Please review the interview feedback.')).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Team chat' })).toBeInTheDocument();
    expect(screen.getByRole('log', { name: 'Team chat messages' })).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByRole('log', { name: 'Team chat messages' })).toHaveClass('flex-1', 'min-w-0');
    expect(screen.getByText('HR Lead')).toBeInTheDocument();
    expect(screen.getByText('You')).toBeInTheDocument();
    await waitFor(() => expect(mocks.markChatRead).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('button', { name: 'Close team chat' })).not.toBeInTheDocument();
  });

  it('stays visible without a close control', async () => {
    mocks.fetchChat.mockResolvedValue({ messages: [], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });

    render(<TeamChat profile={profile} />);

    expect(await screen.findByRole('complementary', { name: 'Team chat' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close team chat' })).not.toBeInTheDocument();
  });

  it('refreshes visible messages on its own polling interval', async () => {
    vi.useFakeTimers();
    mocks.fetchChat
      .mockResolvedValueOnce({ messages: [], unread_count: 0 })
      .mockResolvedValueOnce({ messages: [{ ...messages[0], body: 'New message from the team' }], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });

    render(<TeamChat profile={profile} />);
    await act(async () => { await Promise.resolve(); });
    act(() => { vi.advanceTimersByTime(15_000); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });

    expect(mocks.fetchChat).toHaveBeenCalledTimes(2);
    expect(screen.getByText('New message from the team')).toBeInTheDocument();
  });

  it('pauses hidden-tab polling and refreshes immediately when the tab becomes visible', async () => {
    vi.useFakeTimers();
    mocks.fetchChat
      .mockResolvedValueOnce({ messages: [], unread_count: 0 })
      .mockResolvedValueOnce({ messages: [{ ...messages[0], body: 'Returned while visible' }], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });

    render(<TeamChat profile={profile} />);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    const initialCalls = mocks.fetchChat.mock.calls.length;

    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    act(() => { vi.advanceTimersByTime(15_000); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(mocks.fetchChat).toHaveBeenCalledTimes(initialCalls);

    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });

    expect(mocks.fetchChat).toHaveBeenCalledTimes(initialCalls + 1);
    expect(screen.getByText('Returned while visible')).toBeInTheDocument();
  });

  it('does not let an older refresh overwrite a newer conversation', async () => {
    let resolveOlder!: (value: { messages: typeof messages; unread_count: number }) => void;
    const olderRefresh = new Promise<{ messages: typeof messages; unread_count: number }>((resolve) => { resolveOlder = resolve; });
    mocks.fetchChat.mockReturnValueOnce(olderRefresh).mockResolvedValueOnce({ messages: [{ ...messages[0], body: 'Newest conversation' }], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });

    render(<TeamChat profile={profile} />);
    expect(mocks.fetchChat).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });

    expect(mocks.fetchChat).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Newest conversation')).toBeInTheDocument();
    resolveOlder({ messages, unread_count: 0 });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });

    expect(screen.getByText('Newest conversation')).toBeInTheDocument();
    expect(screen.queryByText('Please review the interview feedback.')).not.toBeInTheDocument();
  });

  it('keeps the conversation at the latest message when the user is already at the bottom', async () => {
    mocks.fetchChat
      .mockResolvedValueOnce({ messages, unread_count: 0 })
      .mockResolvedValueOnce({ messages: [...messages, { ...messages[0], id: 'message-3', body: 'Latest update' }], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });
    mocks.sendChatMessage.mockResolvedValue({ message: { ...messages[1], body: 'Reply' } });

    render(<TeamChat profile={profile} />);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    const log = screen.getByRole('log', { name: 'Team chat messages' });
    Object.defineProperties(log, { scrollHeight: { configurable: true, value: 500 }, clientHeight: { configurable: true, value: 200 } });
    log.scrollTop = 300;
    fireEvent.scroll(log);
    const input = screen.getByRole('textbox', { name: 'Chat message' });
    fireEvent.change(input, { target: { value: 'Reply' } });
    fireEvent.submit(input.closest('form')!);
    expect(await screen.findByText('Latest update')).toBeInTheDocument();
    expect(log.scrollTop).toBe(log.scrollHeight);
  });

  it('does not interrupt a user reading older messages during refresh', async () => {
    vi.useFakeTimers();
    mocks.fetchChat
      .mockResolvedValueOnce({ messages, unread_count: 0 })
      .mockResolvedValueOnce({ messages: [...messages, { ...messages[0], id: 'message-3', body: 'Latest update' }], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });

    render(<TeamChat profile={profile} />);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    const log = screen.getByRole('log', { name: 'Team chat messages' });
    Object.defineProperties(log, { scrollHeight: { configurable: true, value: 500 }, clientHeight: { configurable: true, value: 200 } });
    log.scrollTop = 100;
    fireEvent.scroll(log);

    act(() => { vi.advanceTimersByTime(15_000); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });

    expect(screen.getByText('Latest update')).toBeInTheDocument();
    expect(log.scrollTop).toBe(100);
  });

  it('sends a trimmed message and refreshes the conversation', async () => {
    mocks.fetchChat
      .mockResolvedValueOnce({ messages: [], unread_count: 0 })
      .mockResolvedValueOnce({ messages: [{ ...messages[1], body: 'Hello team' }], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });
    mocks.sendChatMessage.mockResolvedValue({ message: { ...messages[1], body: 'Hello team' } });

    render(<TeamChat profile={profile} />);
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

    render(<TeamChat profile={profile} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('chat unavailable');
  });

  it('recovers from a chat load failure with Retry', async () => {
    mocks.fetchChat
      .mockRejectedValueOnce(new Error('chat unavailable'))
      .mockResolvedValueOnce({ messages: [{ ...messages[1], body: 'Recovered chat' }], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });

    render(<TeamChat profile={profile} />);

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

    render(<TeamChat profile={profile} />);
    const input = await screen.findByRole('textbox', { name: 'Chat message' });
    fireEvent.change(input, { target: { value: 'Keep this draft' } });
    fireEvent.submit(input.closest('form')!);

    expect(await screen.findByRole('alert')).toHaveTextContent('message rejected');
    expect(input).toHaveValue('Keep this draft');
  });
});
