import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from './LoginPage';

describe('LoginPage', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('submits username/password and returns the authenticated profile', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: 'token', profile: { id: '1', username: 'admin', full_name: 'Admin', role: 'admin' } }),
    }));
    const onLogin = vi.fn();
    render(<LoginPage onLogin={onLogin} />);

    expect(screen.getByRole('main', { name: 'truhyre' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to sign-in form' })).toHaveAttribute('href', '#login-form');
    expect(screen.getByRole('main', { name: 'truhyre' })).toHaveAttribute('id', 'main-content');
    expect(document.getElementById('login-form')).toBeInTheDocument();
    expect(screen.getByLabelText('Username')).toHaveAttribute('name', 'username');
    expect(screen.getByLabelText('Password')).toHaveAttribute('name', 'password');

    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'admin' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(onLogin).toHaveBeenCalledWith(expect.objectContaining({ username: 'admin', role: 'admin' })));
  });

  it('renders an API error without invoking the login callback', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ detail: 'Invalid username or password.' }) }));
    const onLogin = vi.fn();
    render(<LoginPage onLogin={onLogin} />);

    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'admin' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid username or password.');
    expect(onLogin).not.toHaveBeenCalled();
  });

  it('explains the retry window when login is throttled', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      headers: new Headers({ 'Retry-After': '120' }),
      json: async () => ({ detail: 'Too many failed login attempts for this account. Please try again later.' }),
    }));
    render(<LoginPage onLogin={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'admin' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Please retry in 120 seconds.');
    expect(screen.getByRole('button', { name: 'Try again in 120s' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Try again in 120s' }));
    expect(fetch).not.toHaveBeenCalledTimes(2);
  });
});
