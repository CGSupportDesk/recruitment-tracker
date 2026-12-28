import { useCallback, useEffect, useState } from 'react';
import { Clock3, Laptop, RefreshCw } from 'lucide-react';
import { fetchPresence, updatePresenceStatus, type PresenceRecord } from '../lib/apiClient';

const roleLabels = { admin: 'Admin', hr_lead: 'HR Lead', hr_executive: 'HR Executive' } as const;

function laptopUsageLabel(user: PresenceRecord) {
  return user.laptop_tracking_available && user.laptop_minutes_today !== null
    ? `${user.laptop_minutes_today} min`
    : 'Not available from browser';
}

export function AdminPresencePanel() {
  const [users, setUsers] = useState<PresenceRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => { setRefreshing(true); setError(null); try { setUsers((await fetchPresence()).users); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load presence.'); } finally { setRefreshing(false); } }, []);
  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 30_000); return () => window.clearInterval(timer); }, [load]);
  async function setStatus(user: PresenceRecord, status: PresenceRecord['status']) { try { await updatePresenceStatus(user.id, status); await load(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to update status.'); } }
  return <section className="glass-panel min-w-0 p-6 xl:col-span-2" aria-labelledby="presence-heading"><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><h2 id="presence-heading" className="font-semibold">Team availability</h2><p className="mt-1 text-sm text-slate-500">Platform activity only. Away is automatic after 5 minutes without a heartbeat.</p></div><button className="btn-secondary px-3 py-2" onClick={() => void load()} disabled={refreshing}><RefreshCw size={15} />{refreshing ? 'Refreshing...' : 'Refresh'}</button></div>{error && <p role="alert" className="mt-4 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">{error}</p>}<div className="mt-5 overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><th className="px-3 py-3">Team member</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Last seen</th><th className="px-3 py-3">Platform active today</th><th className="px-3 py-3">Laptop usage</th><th className="px-3 py-3">Admin override</th></tr></thead><tbody>{users.map((user) => <tr key={user.id} className="border-b border-slate-50"><td className="px-3 py-3 font-semibold">{user.full_name}<div className="text-xs font-normal text-slate-400">{roleLabels[user.role]} · @{user.username}</div></td><td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.effective_status === 'available' ? 'bg-brand-50 text-brand-700' : user.effective_status === 'ooo' ? 'bg-brand-50 text-brand-700' : 'bg-brand-100 text-brand-800'}`}>{user.effective_status === 'ooo' ? 'OOO' : user.effective_status === 'available' ? 'Available' : 'Away'}</span></td><td className="px-3 py-3 text-slate-600">{user.last_seen_at ? new Date(user.last_seen_at).toLocaleString() : 'Not seen yet'}</td><td className="px-3 py-3"><span className="inline-flex items-center gap-1"><Clock3 size={14} />{user.platform_minutes_today} min</span></td><td className="px-3 py-3 text-slate-500"><span className="inline-flex items-center gap-1"><Laptop size={14} />{laptopUsageLabel(user)}</span></td><td className="px-3 py-3"><select className="field w-36" aria-label={`Set status for ${user.full_name}`} value={user.status} onChange={(event) => void setStatus(user, event.target.value as PresenceRecord['status'])}><option value="available">Available</option><option value="away">Away</option><option value="ooo">OOO</option></select></td></tr>)}</tbody></table>{!users.length && !error && <p className="p-8 text-center text-sm text-slate-500">No team presence data yet.</p>}</div></section>;
}
