import { Database, Github, Rocket } from 'lucide-react';

export function SetupRequired({ provider = 'neon' }: { provider?: 'neon' | 'oracle' }) {
  const oracle = provider === 'oracle';
  return (
    <main id="main-content" className="grid min-h-screen place-items-center bg-canvas px-4" aria-labelledby="setup-required-heading">
      <a href="#setup-required-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg">Skip to setup instructions</a>
      <div id="setup-required-content" tabIndex={-1} className="max-w-3xl rounded-lg bg-white p-8 shadow-soft outline-none">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-600 text-white">
            <Database size={20} />
          </div>
          <div>
            <h1 id="setup-required-heading" className="text-xl font-semibold text-ink">Connect {oracle ? 'Oracle API' : 'database'} to continue</h1>
            <p className="text-sm text-slate-500">The tracker is built for live database-backed operations.</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-slate-100 p-4">
            <Database className="mb-3 text-brand-600" size={20} />
            <h2 className="font-semibold">Run migration</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{oracle ? 'Apply the SQL in backend/migrations to the Oracle PostgreSQL database and verify the migration ledger.' : 'Apply the local database migrations to create tables, triggers, indexes, and staff users.'}</p>
          </div>
          <div className="rounded-lg border border-slate-100 p-4">
            <Github className="mb-3 text-brand-600" size={20} />
            <h2 className="font-semibold">Push to Git</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Commit this app and push the repository to your Git provider.</p>
          </div>
          <div className="rounded-lg border border-slate-100 p-4">
            <Rocket className="mb-3 text-brand-600" size={20} />
            <h2 className="font-semibold">Set Vercel env</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{oracle ? 'Set VITE_API_BASE_URL to the HTTPS Oracle API origin in the hosted frontend.' : 'Set DATABASE_URL and JWT_SECRET for local development.'}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
