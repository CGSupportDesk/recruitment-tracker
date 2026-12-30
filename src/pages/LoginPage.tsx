import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Lock, LogIn, ShieldCheck } from 'lucide-react';
import { login, type AuthProfile } from '../lib/apiClient';

export function LoginPage({ onLogin }: { onLogin: (profile: AuthProfile) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [retryAfter, setRetryAfter] = useState(0);

  useEffect(() => {
    if (retryAfter <= 0) return undefined;
    const timer = window.setInterval(() => setRetryAfter((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [retryAfter]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (retryAfter > 0) return;
    setError(null);
    setLoading(true);
    try {
      const session = await login(username, password);
      setRetryAfter(0);
      onLogin(session.profile);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Unable to sign in.';
      const retryMatch = message.match(/retry (?:again )?in (\d+) seconds/i);
      if (retryMatch) setRetryAfter(Number(retryMatch[1]));
      setError(message);
    }
    setLoading(false);
  }

  return (
    <main id="main-content" className="relative min-h-screen overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 px-4 py-6 sm:px-8 lg:px-12" aria-labelledby="login-heading">
      <a href="#login-form" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg">Skip to sign-in form</a>
      <div className="pointer-events-none absolute -right-28 -top-32 h-[28rem] w-[28rem] rounded-full bg-brand-200/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-[30rem] w-[30rem] rounded-full bg-brand-100/10 blur-3xl" />
      <div className="relative mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-[1440px] items-center gap-8 lg:grid-cols-[1.08fr_.92fr] lg:gap-16">
        <section className="hidden text-white lg:block" aria-labelledby="welcome-heading">
          <div className="mb-8 flex items-center gap-3 text-sm font-bold uppercase tracking-[0.2em] text-white/70">
            <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/20 bg-white/10 shadow-lg backdrop-blur"><ShieldCheck size={21} /></span>
            truhyre workspace
          </div>
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.24em] text-white/60">Recruitment operations, simplified</p>
          <h2 id="welcome-heading" className="max-w-xl text-5xl font-semibold leading-[1.05] tracking-[-0.04em] xl:text-6xl">Move every hire forward with clarity.</h2>
          <p className="mt-6 max-w-lg text-base leading-7 text-white/75">One focused workspace for candidates, roles, interviews and the daily work that keeps your team moving.</p>
          <div className="mt-10 flex flex-wrap gap-2 text-xs font-semibold text-white/80">
            {['Admin control', 'HR Lead review', 'Executive command centre'].map((item) => <span key={item} className="rounded-full border border-white/15 bg-white/10 px-3 py-2 backdrop-blur">{item}</span>)}
          </div>
        </section>

        <section className="w-full rounded-[2rem] border border-white/70 bg-white p-6 shadow-[0_28px_80px_rgba(54,5,10,.28)] sm:p-10" aria-labelledby="login-heading">
          <div className="mb-8 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-700 to-brand-500 text-white shadow-lg shadow-brand-700/25"><Lock size={21} /></div>
              <div>
                <h1 id="login-heading" className="text-2xl font-bold lowercase tracking-tight text-ink">truhyre</h1>
                <p className="mt-0.5 text-sm text-slate-500">Internal recruitment tracker</p>
              </div>
            </div>
            <span className="hidden rounded-full bg-brand-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-700 sm:inline-flex">Secure access</span>
          </div>
          <div className="mb-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Welcome back</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">Sign in to pick up where your recruitment work left off.</p>
          </div>
          <form id="login-form" onSubmit={submit} className="grid gap-5">
            <label>
              <span className="label">Username</span>
              <input className="field mt-1.5" name="username" type="text" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
            </label>
            <label>
              <span className="label">Password</span>
              <input className="field mt-1.5" name="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </label>
            {error && <div role="alert" className="rounded-xl border border-brand-100 bg-brand-50 px-3.5 py-3 text-sm leading-5 text-brand-700">{error}</div>}
            <button type="submit" className="btn-primary mt-1 w-full justify-between rounded-xl px-5" disabled={loading || retryAfter > 0}>
              <span className="inline-flex items-center gap-2"><LogIn size={16} />{retryAfter > 0 ? `Try again in ${retryAfter}s` : 'Sign in'}</span>
              <ArrowRight size={16} />
            </button>
          </form>
          <div className="mt-8 flex items-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-600"><ShieldCheck size={14} className="text-brand-600" /> Access is managed by your administrator.</div>
        </section>
      </div>
    </main>
  );
}
