import { lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { checkApiHealth, getCurrentProfile, getStoredToken, usesOracleApi, type AuthProfile } from './lib/apiClient';
import { useRecruitmentData } from './lib/useRecruitmentData';
import { CareersPage } from './pages/CareersPage';
import { LoginPage } from './pages/LoginPage';
import { SetupRequired } from './pages/SetupRequired';
import { ErrorBoundary } from './components/ErrorBoundary';

const ClientsPage = lazy(() => import('./pages/ClientsPage').then(({ ClientsPage: page }) => ({ default: page })));
const CandidatesPage = lazy(() => import('./pages/CandidatesPage').then(({ CandidatesPage: page }) => ({ default: page })));
const AttendancePage = lazy(() => import('./pages/AttendancePage').then(({ AttendancePage: page }) => ({ default: page })));
const ResumeDatabasePage = lazy(() => import('./pages/ResumeDatabasePage').then(({ ResumeDatabasePage: page }) => ({ default: page })));
const CommandCentrePage = lazy(() => import('./pages/CommandCentrePage').then(({ CommandCentrePage: page }) => ({ default: page })));
const RoleDashboardPage = lazy(() => import('./pages/RoleDashboardPage').then(({ RoleDashboardPage: page }) => ({ default: page })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then(({ ReportsPage: page }) => ({ default: page })));
const PlacementsPage = lazy(() => import('./pages/PlacementsPage').then(({ PlacementsPage: page }) => ({ default: page })));
const RolesPage = lazy(() => import('./pages/RolesPage').then(({ RolesPage: page }) => ({ default: page })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(({ SettingsPage: page }) => ({ default: page })));
const SubmissionsPage = lazy(() => import('./pages/SubmissionsPage').then(({ SubmissionsPage: page }) => ({ default: page })));
const BriefcasePage = lazy(() => import('./pages/BriefcasePage').then(({ BriefcasePage: page }) => ({ default: page })));

function LoadingScreen() {
  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-4" aria-label="Loading truhyre">
      <div role="status" aria-live="polite" className="w-full max-w-sm rounded-2xl border border-white/80 bg-white/95 p-8 text-center shadow-soft">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-600 text-lg font-bold text-white shadow-lg shadow-brand-600/20 animate-pulse">t</div>
        <p className="mt-4 text-base font-semibold text-ink">Loading truhyre</p>
        <p className="mt-1 text-sm text-slate-500">Connecting securely to your recruitment workspace...</p>
        <div className="mx-auto mt-5 h-1.5 w-40 overflow-hidden rounded-full bg-brand-50" aria-hidden="true"><div className="h-full w-1/2 animate-pulse rounded-full bg-brand-500" /></div>
      </div>
    </main>
  );
}

export function ApiUnavailableScreen({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-4" aria-labelledby="api-unavailable-heading">
      <div className="max-w-md rounded-lg bg-white p-8 text-center shadow-soft" role="alert" aria-live="assertive">
        <h1 id="api-unavailable-heading" className="text-xl font-semibold text-ink">truhyre is temporarily unavailable</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">The recruitment API could not be reached. Please try again shortly or contact your administrator if the issue continues.</p>
        <button type="button" className="btn-primary mt-5" disabled={retrying} onClick={onRetry}>{retrying ? 'Retrying...' : 'Retry connection'}</button>
      </div>
    </main>
  );
}

function DataBoundary({ children, loading, error, onRetry }: { children: ReactNode; loading: boolean; error: string | null; onRetry?: () => void }) {
  if (loading) {
    return <div role="status" aria-live="polite" className="glass-panel p-8 text-center"><div className="mx-auto h-8 w-8 animate-pulse rounded-xl bg-brand-100" aria-hidden="true" /><p className="mt-3 text-sm font-semibold text-slate-500">Loading live recruitment data...</p></div>;
  }
  if (error) {
    return <div className="glass-panel p-8 text-center" role="alert" aria-live="assertive"><p className="text-sm font-semibold text-brand-700">{error}</p>{onRetry && <button type="button" className="btn-secondary mt-4" onClick={onRetry}>Retry loading data</button>}</div>;
  }
  return children;
}

function RouteLoading() {
  return <div role="status" aria-live="polite" className="glass-panel p-8 text-center"><div className="mx-auto h-8 w-8 animate-pulse rounded-xl bg-brand-100" aria-hidden="true" /><p className="mt-3 text-sm font-semibold text-slate-500">Opening workspace...</p></div>;
}

export default function App() {
  const isCareerPortal = window.location.hostname === 'careers.theclosinggap.net';
  const [isConfigured, setIsConfigured] = useState(false);
  const [provider, setProvider] = useState<'neon' | 'oracle'>(usesOracleApi ? 'oracle' : 'neon');
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(getStoredToken()));
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [booting, setBooting] = useState(true);
  const [startupError, setStartupError] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const data = useRecruitmentData(isAuthenticated);

  const bootstrap = useCallback(async () => {
    setRetrying(true);
    setStartupError(false);
    setBooting(true);
    const storedToken = getStoredToken();
    // The hosted Oracle origin is fixed at build time. Do not make an
    // unauthenticated visitor wait for a readiness round-trip before showing
    // the login form; readiness still refreshes configuration in the
    // background, while authentication reports any real API outage.
    if (usesOracleApi && !storedToken) {
      setIsConfigured(true);
      setProvider('oracle');
      setBooting(false);
      setRetrying(false);
      void checkApiHealth().then((health) => {
        setIsConfigured(health.configured);
        setProvider(health.provider);
      }).catch(() => undefined);
      return;
    }
    try {
      const health = await checkApiHealth();
        setIsConfigured(health.configured);
        setProvider(health.provider);
        if (health.configured && storedToken) {
          const { profile: currentProfile } = await getCurrentProfile();
          setProfile(currentProfile);
          setIsAuthenticated(true);
        }
    } catch {
      // The hosted Oracle origin is already fixed by hostname and does not
      // need the health response to discover its provider. If readiness is
      // briefly slow, let the user reach the login screen and let the actual
      // authentication request report the precise API error instead of
      // trapping the whole application behind a generic outage screen.
      if (usesOracleApi) {
        setIsConfigured(true);
        setProvider('oracle');
        setStartupError(false);
      } else {
        setStartupError(true);
      }
      setIsAuthenticated(false);
      setProfile(null);
    } finally {
      setBooting(false);
      setRetrying(false);
    }
  }, []);

  useEffect(() => { void bootstrap(); }, [bootstrap]);

  useEffect(() => {
    const handleSessionExpired = () => {
      setIsAuthenticated(false);
      setProfile(null);
    };
    window.addEventListener('truhyre-session-expired', handleSessionExpired);
    return () => window.removeEventListener('truhyre-session-expired', handleSessionExpired);
  }, []);

  if (isCareerPortal) return <CareersPage />;
  if (!booting && startupError) return <ApiUnavailableScreen onRetry={() => void bootstrap()} retrying={retrying} />;
  if (!booting && window.location.pathname === '/careers') return <Navigate to="/" replace />;
  if (!booting && !isConfigured) return <SetupRequired provider={provider} />;
  // Keep the requested deep link in place until the session profile is known.
  // Without this guard, admin-only routes could briefly see a null profile and
  // redirect to the dashboard during a cold load.
  if (booting || (isAuthenticated && !profile)) return <LoadingScreen />;
  if (!isAuthenticated) {
    return (
      <LoginPage
        onLogin={(nextProfile) => {
          setProfile(nextProfile);
          setIsAuthenticated(true);
        }}
      />
    );
  }

  return (
    <ErrorBoundary>
      <Suspense fallback={<RouteLoading />}>
        <Routes>
      <Route element={<AppShell profile={profile} />}>
        <Route
          index
          element={
            <DataBoundary loading={data.loading} error={data.error} onRetry={data.actions.refresh}>
              <RoleDashboardPage profile={profile!} clients={data.clients} roles={data.roles} candidates={data.candidates} />
            </DataBoundary>
          }
        />
        <Route
          path="/clients"
          element={
            profile?.role === 'admin' || profile?.role === 'hr_lead' ? (
              <DataBoundary loading={data.loading} error={data.error} onRetry={data.actions.refresh}>
                <ClientsPage clients={data.clients} roles={data.roles} candidates={data.candidates} clientStats={data.clientStats} actions={data.actions} />
              </DataBoundary>
            ) : <Navigate to="/" replace />
          }
        />
        <Route
          path="/roles"
          element={profile?.role === 'admin' || profile?.role === 'hr_lead' ? <DataBoundary loading={data.loading} error={data.error} onRetry={data.actions.refresh}><RolesPage clients={data.clients} roles={data.roles} candidates={data.candidates} actions={data.actions} /></DataBoundary> : <Navigate to="/" replace />}
        />
        <Route path="/candidates" element={<DataBoundary loading={data.loading} error={data.error} onRetry={data.actions.refresh}><CandidatesPage candidates={data.candidates} roles={data.roles} role={profile?.role ?? 'hr_executive'} updateCandidate={data.actions.updateCandidate} /></DataBoundary>} />
        <Route path="/communications" element={<Navigate to="/candidates" replace />} />
        <Route path="/briefcase" element={<BriefcasePage profile={profile!} clients={data.clients} candidates={data.candidates} />} />
        <Route path="/resume-database" element={<ResumeDatabasePage role={profile?.role} />} />
        <Route path="/command-centre" element={<CommandCentrePage />} />
        <Route path="/attendance" element={<AttendancePage role={profile?.role ?? 'hr_executive'} />} />
        <Route path="/placements" element={<PlacementsPage />} />
        <Route path="/submissions" element={<SubmissionsPage profile={profile!} clients={data.clients} roles={data.roles} candidates={data.candidates} />} />
        <Route
          path="/reports"
          element={profile?.role === 'admin' || profile?.role === 'hr_lead' ? <DataBoundary loading={data.loading} error={data.error} onRetry={data.actions.refresh}><ReportsPage clients={data.clients} roles={data.roles} candidates={data.candidates} /></DataBoundary> : <Navigate to="/" replace />}
        />
        <Route
          path="/settings"
          element={
            profile?.role === 'admin' ? <SettingsPage
              profile={profile}
              onLogout={() => {
                setIsAuthenticated(false);
                setProfile(null);
              }}
            /> : <Navigate to="/" replace />
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
