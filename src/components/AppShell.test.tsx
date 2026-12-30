import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';
import { navigationForRole } from './navigation';
import { fetchChat, fetchNotifications, sendPresenceHeartbeat } from '../lib/apiClient';

vi.mock('../lib/apiClient', async () => {
  const actual = await vi.importActual<typeof import('../lib/apiClient')>('../lib/apiClient');
  return {
    ...actual,
    fetchChat: vi.fn().mockResolvedValue({ messages: [], unread_count: 0 }),
    fetchNotifications: vi.fn().mockResolvedValue({ notifications: [] }),
    sendPresenceHeartbeat: vi.fn().mockResolvedValue({ ok: true }),
  };
});

function LocationProbe({ onChange }: { onChange: (value: string) => void }) {
  const location = useLocation();
  onChange(`${location.pathname}${location.search}`);
  return null;
}

describe('role-specific navigation', () => {
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('gives Admin the complete operating menu', () => {
    expect(navigationForRole('admin').map((item) => item.label)).toEqual([
      'Dashboard', 'My Day', 'Work Hub', 'Candidates', 'Resume DB', 'Submissions', 'Roles', 'Clients',
      'Placements', 'Attendance', 'Reports', 'Settings',
    ]);
  });

  it('gives HR Leads operational management without admin settings', () => {
    const labels = navigationForRole('hr_lead').map((item) => item.label);

    expect(labels).toContain('Attendance');
    expect(labels).toContain('Reports');
    expect(labels).not.toContain('Settings');
  });

  it('keeps HR Executives on assigned-work surfaces', () => {
    const labels = navigationForRole('hr_executive').map((item) => item.label);

    expect(labels).toEqual(['Dashboard', 'My Day', 'Work Hub', 'Candidates', 'Resume DB', 'Submissions', 'Placements', 'Attendance']);
    expect(labels).not.toContain('Clients');
    expect(labels).not.toContain('Roles');
    expect(labels).not.toContain('Reports');
    expect(labels).not.toContain('Settings');
  });

  it('keeps the navigation policy pure for unauthenticated shells', () => {
    expect(navigationForRole(null)).toEqual([]);
  });

  it('submits the header search to the filtered candidate route', () => {
    const locations: string[] = [];
    render(
      <MemoryRouter initialEntries={['/']}>
        <LocationProbe onChange={(value) => locations.push(value)} />
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    const input = screen.getByRole('textbox', { name: 'Search candidates' });
    fireEvent.change(input, { target: { value: 'Jane Doe' } });
    fireEvent.submit(input.closest('form')!);

    expect(locations).toContain('/candidates?search=Jane%20Doe');
  });

  it('provides a keyboard skip link to the primary content region', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('main', { name: 'Main content' })).toHaveAttribute('id', 'main-content');
    expect(document.getElementById('main-content')).toHaveAttribute('tabindex', '-1');
    expect(document.getElementById('main-content')).not.toHaveClass('focus:ring-4');
  });

  it('provides one route-aware page heading inside the main landmark', () => {
    render(
      <MemoryRouter initialEntries={['/reports']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Reports' })).toBeInTheDocument();
    expect(screen.getByRole('main', { name: 'Main content' })).toContainElement(screen.getByRole('heading', { level: 1, name: 'Reports' }));
  });

  it('moves focus to the main landmark after an in-app route change', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getAllByRole('link', { name: 'Clients' })[0]);

    expect(document.getElementById('main-content')).toHaveFocus();
  });

  it('keeps inactive desktop and mobile navigation on brand tokens', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    const candidatesLinks = screen.getAllByRole('link', { name: 'Candidates' });
    expect(candidatesLinks[0]).toHaveClass('text-brand-500');
    expect(candidatesLinks[1]).toHaveClass('text-brand-600');
    expect(candidatesLinks.every((link) => !link.className.includes('text-slate'))).toBe(true);
  });

  it('keeps mouse search focus subtle while preserving keyboard focus feedback', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    const search = screen.getByRole('textbox', { name: 'Search candidates' });
    expect(search).toHaveClass('focus:ring-0', 'focus-visible:ring-2');
    expect(search).not.toHaveClass('focus:ring-2');
  });

  it('explains when the notification service is unavailable', async () => {
    vi.mocked(fetchNotifications).mockRejectedValueOnce(new Error('notification service unavailable'));

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load notifications. Try again shortly.');
  });

  it('recovers from a notification failure with the in-panel Retry action', async () => {
    vi.mocked(fetchNotifications)
      .mockRejectedValueOnce(new Error('notification service unavailable'))
      .mockResolvedValueOnce({ notifications: [{ id: 'notification-1', kind: 'task', title: 'Follow up due', detail: 'Call Candidate One', severity: 'normal', link: '/command-centre', due_at: null }], count: 1 });

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load notifications. Try again shortly.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry loading notifications' }));

    expect(await screen.findByText('Follow up due')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('associates notification and chat triggers with their overlays and closes notifications on Escape', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: 'Notifications' })).toHaveAttribute('aria-controls', 'notifications-panel');
    expect(screen.getByRole('button', { name: 'Open team chat' })).toHaveAttribute('aria-controls', 'team-chat-dialog');
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).not.toBeInTheDocument();
  });

  it('announces the visible notification count to assistive technology', async () => {
    vi.mocked(fetchNotifications).mockResolvedValueOnce({
      notifications: [{ id: 'notification-1', kind: 'task', title: 'Follow up due', detail: 'Call Candidate One', severity: 'normal', link: '/command-centre', due_at: null }],
      count: 1,
    });
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('button', { name: 'Notifications, 1 notification' })).toBeInTheDocument();
  });

  it('keeps chat out of the page layout until the floating bubble is opened', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    const main = screen.getByRole('main', { name: 'Main content' });
    expect(main.closest('div.relative')).toHaveClass('w-full');
    expect(main.closest('div.relative')).toHaveClass('lg:flex-nowrap');
    expect(main.parentElement).toHaveAttribute('data-layout', 'workspace-with-chat');
    expect(screen.queryByRole('dialog', { name: 'Team chat' })).not.toBeInTheDocument();
  });

  it('opens Team Chat in a reserved column so it never covers route content', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );

    const main = screen.getByRole('main', { name: 'Main content' });
    fireEvent.click(await screen.findByRole('button', { name: 'Open team chat' }));
    const dialog = await screen.findByRole('dialog', { name: 'Team chat' });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveClass('relative', 'min-h-0', 'w-full');
    expect(dialog).not.toHaveClass('fixed');
    expect(main.parentElement).toHaveClass('lg:grid', 'lg:grid-cols-[minmax(0,1fr)_380px]');
  });

  it('shows an in-app toast when Team Chat receives a new incoming message', async () => {
    vi.mocked(fetchChat)
      .mockResolvedValueOnce({ messages: [], unread_count: 0 })
      .mockResolvedValueOnce({
        messages: [{ id: 'chat-1', sender_id: 'lead-1', sender_name: 'HR Lead', body: 'Please review the shortlist.', created_at: '2026-12-31T09:00:00Z' }],
        unread_count: 1,
      });
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(await screen.findByRole('status')).toHaveTextContent('Please review the shortlist.');
    expect(screen.getByText('HR Lead')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open team chat for message from HR Lead' }));
    expect(screen.getByRole('dialog', { name: 'Team chat' })).toBeInTheDocument();
  });

  it('keeps separate in-app alerts when multiple team messages arrive together', async () => {
    vi.mocked(fetchChat)
      .mockResolvedValueOnce({ messages: [], unread_count: 0 })
      .mockResolvedValueOnce({
        messages: [
          { id: 'chat-1', sender_id: 'lead-1', sender_name: 'HR Lead', body: 'Review the shortlist.', created_at: '2026-12-31T09:00:00Z' },
          { id: 'chat-2', sender_id: 'exec-1', sender_name: 'HR Executive', body: 'Interview confirmed.', created_at: '2026-12-31T09:01:00Z' },
        ],
        unread_count: 2,
      });
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(screen.getByText('Review the shortlist.')).toBeInTheDocument();
    expect(screen.getByText('Interview confirmed.')).toBeInTheDocument();
    expect(screen.getAllByRole('status')).toHaveLength(2);
  });

  it('does not restart Team Chat polling when an incoming alert updates the shell', async () => {
    vi.mocked(fetchChat)
      .mockResolvedValueOnce({ messages: [], unread_count: 0 })
      .mockResolvedValueOnce({
        messages: [{ id: 'chat-stable-callback', sender_id: 'lead-1', sender_name: 'HR Lead', body: 'Keep the polling cadence.', created_at: '2026-12-31T09:00:00Z' }],
        unread_count: 1,
      });
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    const callsAfterInitialLoad = vi.mocked(fetchChat).mock.calls.length;
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });

    expect(vi.mocked(fetchChat).mock.calls.length).toBe(callsAfterInitialLoad + 1);
    expect(screen.getByText('Keep the polling cadence.')).toBeInTheDocument();
  });

  it('summarizes older alerts instead of silently dropping them', async () => {
    const messages = Array.from({ length: 5 }, (_, index) => ({ id: `chat-${index}`, sender_id: `user-${index}`, sender_name: `Team member ${index}`, body: `Message ${index}`, created_at: `2026-12-31T09:0${index}:00Z` }));
    vi.mocked(fetchChat).mockResolvedValueOnce({ messages: [], unread_count: 0 }).mockResolvedValueOnce({ messages, unread_count: 5 });
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(screen.getByText('2 more new messages')).toBeInTheDocument();
    expect(screen.getByText('Message 2')).toBeInTheDocument();
    expect(screen.getByText('Message 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open team chat for more messages' }));
    expect(screen.getByRole('dialog', { name: 'Team chat' })).toBeInTheDocument();
  });

  it('keeps an incoming message alert visible until it is opened or dismissed', async () => {
    vi.useFakeTimers();
    vi.mocked(fetchChat)
      .mockResolvedValueOnce({ messages: [], unread_count: 0 })
      .mockResolvedValueOnce({ messages: [{ id: 'chat-persistent', sender_id: 'lead-1', sender_name: 'HR Lead', body: 'Do not miss this update.', created_at: '2026-12-31T09:00:00Z' }], unread_count: 1 });
    render(<MemoryRouter initialEntries={['/']}><AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} /></MemoryRouter>);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    act(() => { vi.advanceTimersByTime(30_000); });
    expect(screen.getByText('Do not miss this update.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open team chat for message from HR Lead' }));
    expect(screen.queryByRole('button', { name: 'Open team chat for message from HR Lead' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Team chat' })).toHaveTextContent('Do not miss this update.');
  });

  it('pauses chat and notification polling in hidden tabs and refreshes on return', async () => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell profile={{ id: 'admin-1', username: 'admin', full_name: 'Admin', role: 'admin' }} />
      </MemoryRouter>,
    );
    await act(async () => { await Promise.resolve(); });
    const initialNotifications = vi.mocked(fetchNotifications).mock.calls.length;
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(fetchNotifications).toHaveBeenCalledTimes(initialNotifications);

    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    const presenceCallsBeforeReturn = vi.mocked(sendPresenceHeartbeat).mock.calls.length;
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(fetchNotifications).toHaveBeenCalledTimes(initialNotifications + 1);
    expect(sendPresenceHeartbeat).toHaveBeenCalledTimes(presenceCallsBeforeReturn + 1);
    expect(sendPresenceHeartbeat).toHaveBeenLastCalledWith(true);
  });
});
