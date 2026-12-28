import { useEffect, useState, type FormEvent } from 'react';
import { Lock, LogIn } from 'lucide-react';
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
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-soft">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-600 text-white">
            <Lock size={20} />
          </div>
          <div>
            <h1 className="text-xl font-semibold lowercase text-ink">truhyre</h1>
            <p className="text-sm text-slate-500">Internal recruitment tracker</p>
          </div>
        </div>
        <form onSubmit={submit} className="grid gap-4">
          <label>
            <span className="label">Username</span>
            <input className="field mt-1" type="text" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
          </label>
          <label>
            <span className="label">Password</span>
            <input className="field mt-1" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </label>
          {error && <div role="alert" className="rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">{error}</div>}
          <button className="btn-primary mt-2" disabled={loading || retryAfter > 0}>
            <LogIn size={16} />
            {retryAfter > 0 ? `Try again in ${retryAfter}s` : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
