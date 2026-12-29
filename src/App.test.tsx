import { cleanup, fireEvent, waitFor, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

const api = vi.hoisted(() => ({
  checkApiHealth: vi.fn(),
  getCurrentProfile: vi.fn(),
  getStoredToken: vi.fn(),
  usesOracleApi: true,
}));

const recruitment = vi.hoisted(() => ({
  useRecruitmentData: vi.fn(),
}));

vi.mock('./lib/apiClient', () => api);
vi.mock('./lib/useRecruitmentData', () => recruitment);
vi.mock('./components/AppShell', async () => {
  const { Outlet } = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { AppShell: () => <Outlet /> };
});
vi.mock('./pages/ClientsPage', () => ({ ClientsPage: () => <div>Clients route</div> }));
vi.mock('./pages/CandidatesPage', () => ({ CandidatesPage: () => <div>Candidates route</div> }));
vi.mock('./pages/RoleDashboardPage', () => ({ RoleDashboardPage: () => <div>Dashboard route</div> }));
vi.mock('./pages/SettingsPage', () => ({ SettingsPage: () => <div>Settings route</div> }));

function profile(role: 'admin' | 'hr_lead' | 'hr_executive') {
  return { id: `${role}-1`, username: role, full_name: role, role };
}

function renderAt(role: 'admin' | 'hr_lead' | 'hr_executive') {
  api.getStoredToken.mockReturnValue('session-token');
  api.checkApiHealth.mockResolvedValue({ configured: true, provider: 'oracle' });
  api.getCurrentProfile.mockResolvedValue({ profile: profile(role) });
  recruitment.useRecruitmentData.mockReturnValue({ clients: [], roles: [], candidates: [], loading: false, error: null, actions: {} });
  return render(<MemoryRouter initialEntries={['/clients']}><App /></MemoryRouter>);
}

describe('App route authorization', () => {
  beforeEach(() => {
    api.usesOracleApi = true;
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it.each(['admin', 'hr_lead'] as const)('allows %s to open Clients', async (role) => {
    renderAt(role);
    expect(await screen.findByText('Clients route')).toBeInTheDocument();
  });

  it('redirects HR Executive away from Clients to the dashboard', async () => {
    renderAt('hr_executive');
    await waitFor(() => expect(screen.getByText('Dashboard route')).toBeInTheDocument());
    expect(screen.queryByText('Clients route')).not.toBeInTheDocument();
  });

  it('redirects the retired standalone Communications route into Candidates', async () => {
    api.getStoredToken.mockReturnValue('session-token');
    api.checkApiHealth.mockResolvedValue({ configured: true, provider: 'oracle' });
    api.getCurrentProfile.mockResolvedValue({ profile: profile('admin') });
    recruitment.useRecruitmentData.mockReturnValue({ clients: [], roles: [], candidates: [], loading: false, error: null, actions: {} });

    render(<MemoryRouter initialEntries={['/communications']}><App /></MemoryRouter>);

    expect(await screen.findByText('Candidates route')).toBeInTheDocument();
    expect(screen.queryByText('Communications route')).not.toBeInTheDocument();
  });

  it('keeps an admin deep link while the session profile is bootstrapping', async () => {
    api.getStoredToken.mockReturnValue('session-token');
    api.checkApiHealth.mockResolvedValue({ configured: true, provider: 'oracle' });
    let resolveProfile!: (value: { profile: ReturnType<typeof profile> }) => void;
    api.getCurrentProfile.mockReturnValue(new Promise((resolve) => { resolveProfile = resolve; }));
    recruitment.useRecruitmentData.mockReturnValue({ clients: [], roles: [], candidates: [], loading: false, error: null, actions: {} });

    render(<MemoryRouter initialEntries={['/settings']}><App /></MemoryRouter>);
    expect(screen.getByText('Loading truhyre')).toBeInTheDocument();
    expect(screen.getByRole('main', { name: 'Loading truhyre' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Connecting securely to your recruitment workspace');

    resolveProfile({ profile: profile('admin') });
    expect(await screen.findByText('Settings route')).toBeInTheDocument();
  });

  it('retries API bootstrap in place after a temporary outage', async () => {
    api.usesOracleApi = false;
    api.getStoredToken.mockReturnValue(undefined);
    api.checkApiHealth
      .mockRejectedValueOnce(new Error('API unavailable'))
      .mockResolvedValueOnce({ configured: true, provider: 'oracle' });
    recruitment.useRecruitmentData.mockReturnValue({ clients: [], roles: [], candidates: [], loading: false, error: null, actions: {} });

    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toHaveTextContent('truhyre is temporarily unavailable');
    expect(screen.getByRole('main', { name: 'truhyre is temporarily unavailable' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry connection' }));
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(api.checkApiHealth).toHaveBeenCalledTimes(2);
  });

  it('fails open to login for a temporary Oracle readiness timeout', async () => {
    api.getStoredToken.mockReturnValue(undefined);
    api.checkApiHealth.mockRejectedValue(new Error('Readiness timeout'));
    recruitment.useRecruitmentData.mockReturnValue({ clients: [], roles: [], candidates: [], loading: false, error: null, actions: {} });

    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByText('truhyre is temporarily unavailable')).not.toBeInTheDocument();
  });

  it('renders the Oracle login without waiting for readiness', async () => {
    api.getStoredToken.mockReturnValue(undefined);
    api.checkApiHealth.mockReturnValue(new Promise(() => undefined));
    recruitment.useRecruitmentData.mockReturnValue({ clients: [], roles: [], candidates: [], loading: false, error: null, actions: {} });

    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByText('Loading truhyre')).not.toBeInTheDocument();
  });

  it('keeps a data error recoverable with a scoped retry action', async () => {
    api.getStoredToken.mockReturnValue('session-token');
    api.checkApiHealth.mockResolvedValue({ configured: true, provider: 'oracle' });
    api.getCurrentProfile.mockResolvedValue({ profile: profile('admin') });
    const refresh = vi.fn();
    recruitment.useRecruitmentData.mockReturnValue({ clients: [], roles: [], candidates: [], loading: false, error: 'Recruitment data unavailable', actions: { refresh } });

    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Recruitment data unavailable');
    fireEvent.click(screen.getByRole('button', { name: 'Retry loading data' }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
