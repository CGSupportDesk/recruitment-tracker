import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeamChat } from './TeamChat';

const mocks = vi.hoisted(() => ({ fetchChat: vi.fn(), markChatRead: vi.fn(), sendChatMessage: vi.fn() }));
vi.mock('../lib/apiClient', () => ({ fetchChat: mocks.fetchChat, markChatRead: mocks.markChatRead, sendChatMessage: mocks.sendChatMessage }));

const profile = { id: 'user-1', username: 'admin', full_name: 'Admin User', role: 'admin' as const };
const message = { id: 'message-1', sender_id: 'user-2', sender_name: 'HR Lead', body: 'Please review the interview feedback.', created_at: '2026-12-24T09:00:00Z' };

describe('TeamChat', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks(); vi.useRealTimers(); });

  it('stays out of page layout, shows unread count, and opens from the bubble', async () => {
    mocks.fetchChat.mockResolvedValue({ messages: [message], unread_count: 2 });
    mocks.markChatRead.mockResolvedValue({ ok: true });
    const onOpenChange = vi.fn();
    render(<TeamChat profile={profile} onOpenChange={onOpenChange} />);
    const bubble = await screen.findByRole('button', { name: /Open team chat/ });
    await waitFor(() => expect(bubble).toHaveAccessibleName('Open team chat, 2 unread messages'));
    expect(screen.queryByRole('dialog', { name: 'Team chat' })).not.toBeInTheDocument();
    fireEvent.click(bubble);
    expect(await screen.findByText(message.body)).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Team chat' })).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Chat message' })).toHaveFocus());
    expect(mocks.markChatRead).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Close team chat' })).not.toBeInTheDocument();
  });

  it('surfaces existing unread messages as alerts after a cold page load', async () => {
    const onIncomingMessage = vi.fn();
    const unreadMessage = { ...message, is_unread: true };
    mocks.fetchChat.mockResolvedValue({ messages: [unreadMessage], unread_count: 1 });
    render(<TeamChat profile={profile} onIncomingMessage={onIncomingMessage} />);
    await waitFor(() => expect(onIncomingMessage).toHaveBeenCalledWith(unreadMessage));
    expect(screen.getByRole('button', { name: 'Open team chat, 1 unread message' })).toBeInTheDocument();
  });

  it('closes with Escape and returns focus to the floating bubble', async () => {
    mocks.fetchChat.mockResolvedValue({ messages: [], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });
    const onOpenChange = vi.fn();
    render(<TeamChat profile={profile} onOpenChange={onOpenChange} />);
    const bubble = await screen.findByRole('button', { name: 'Open team chat' });
    fireEvent.click(bubble);
    expect(await screen.findByRole('dialog', { name: 'Team chat' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Team chat' })).not.toBeInTheDocument();
    expect(bubble).toHaveFocus();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('brings a stacked chat panel into view when it opens below the current viewport', async () => {
    mocks.fetchChat.mockResolvedValue({ messages: [], unread_count: 0 });
    const originalRect = HTMLElement.prototype.getBoundingClientRect;
    const originalScroll = HTMLElement.prototype.scrollIntoView;
    const scrollIntoView = vi.fn();
    HTMLElement.prototype.getBoundingClientRect = function getBoundingClientRect() {
      if (this.id === 'team-chat-dialog') return { top: window.innerHeight + 100, bottom: window.innerHeight + 700, left: 0, right: 380, width: 380, height: 600, x: 0, y: window.innerHeight + 100, toJSON: () => ({}) };
      return originalRect.call(this);
    };
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    try {
      render(<TeamChat profile={profile} />);
      fireEvent.click(await screen.findByRole('button', { name: 'Open team chat' }));
      await screen.findByRole('dialog', { name: 'Team chat' });
      await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', behavior: 'smooth' }));
    } finally {
      HTMLElement.prototype.getBoundingClientRect = originalRect;
      HTMLElement.prototype.scrollIntoView = originalScroll;
    }
  });

  it('notifies the host when a new incoming message arrives during polling', async () => {
    vi.useFakeTimers();
    const onIncomingMessage = vi.fn();
    mocks.fetchChat.mockResolvedValueOnce({ messages: [], unread_count: 0 }).mockResolvedValueOnce({ messages: [message], unread_count: 1 });
    render(<TeamChat profile={profile} onIncomingMessage={onIncomingMessage} />);
    await act(async () => { await Promise.resolve(); });
    act(() => { vi.advanceTimersByTime(15_000); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(onIncomingMessage).toHaveBeenCalledWith(message);
    expect(screen.getByRole('button', { name: /1 unread message/ })).toBeInTheDocument();
  });

  it('does not notify the host for a message that arrives while the popup is open', async () => {
    vi.useFakeTimers();
    const onIncomingMessage = vi.fn();
    mocks.fetchChat.mockResolvedValueOnce({ messages: [], unread_count: 0 }).mockResolvedValueOnce({ messages: [message], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });
    render(<TeamChat profile={profile} onIncomingMessage={onIncomingMessage} />);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    fireEvent.click(screen.getByRole('button', { name: 'Open team chat' }));
    act(() => { vi.advanceTimersByTime(15_000); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(onIncomingMessage).not.toHaveBeenCalled();
  });

  it('does not notify twice when a later poll repeats the same message', async () => {
    vi.useFakeTimers();
    const onIncomingMessage = vi.fn();
    mocks.fetchChat
      .mockResolvedValueOnce({ messages: [], unread_count: 0 })
      .mockResolvedValueOnce({ messages: [message], unread_count: 1 })
      .mockResolvedValueOnce({ messages: [message], unread_count: 1 });
    render(<TeamChat profile={profile} onIncomingMessage={onIncomingMessage} />);
    await act(async () => { await Promise.resolve(); });
    act(() => { vi.advanceTimersByTime(15_000); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    act(() => { vi.advanceTimersByTime(15_000); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(onIncomingMessage).toHaveBeenCalledTimes(1);
    expect(onIncomingMessage).toHaveBeenCalledWith(message);
  });

  it('sends a trimmed message from the popup', async () => {
    mocks.fetchChat.mockResolvedValue({ messages: [], unread_count: 0 });
    mocks.markChatRead.mockResolvedValue({ ok: true });
    mocks.sendChatMessage.mockResolvedValue({ message: { ...message, sender_id: profile.id, body: 'Hello team' } });
    render(<TeamChat profile={profile} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Open team chat' }));
    const input = await screen.findByRole('textbox', { name: 'Chat message' });
    fireEvent.change(input, { target: { value: '  Hello team  ' } });
    fireEvent.submit(input.closest('form')!);
    await waitFor(() => expect(mocks.sendChatMessage).toHaveBeenCalledWith('Hello team'));
    expect(input).toHaveValue('');
  });

  it('shows a load error and supports retry after the popup opens', async () => {
    mocks.fetchChat.mockRejectedValueOnce(new Error('chat unavailable')).mockResolvedValueOnce({ messages: [], unread_count: 0 });
    render(<TeamChat profile={profile} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Open team chat' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('chat unavailable');
    fireEvent.click(screen.getByRole('button', { name: 'Retry loading team chat' }));
    await waitFor(() => expect(mocks.fetchChat).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
