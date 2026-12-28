import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { createOracleCommunication, fetchOracleCommunications, type OracleCommunication } from '../lib/apiClient';
import type { CandidateSubmission, Client } from '../types/recruitment';

type Props = { clients: Client[]; candidates: CandidateSubmission[] };
const channels: OracleCommunication['channel'][] = ['call', 'whatsapp', 'email', 'meeting', 'note'];
const directions: OracleCommunication['direction'][] = ['inbound', 'outbound', 'internal'];
const historyPageSize = 100;

export function CommunicationsPage({ clients, candidates }: Props) {
  const [items, setItems] = useState<OracleCommunication[]>([]);
  const [candidateId, setCandidateId] = useState('');
  const [clientId, setClientId] = useState('');
  const [channel, setChannel] = useState<OracleCommunication['channel']>('call');
  const [direction, setDirection] = useState<OracleCommunication['direction']>('outbound');
  const [summary, setSummary] = useState('');
  const [contactAt, setContactAt] = useState('');
  const [externalReference, setExternalReference] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadMore = useCallback(async (reset = false) => {
    if (reset) setLoading(true); else setLoadingMore(true);
    setError(null);
    try {
      const next = await fetchOracleCommunications({ limit: historyPageSize, offset: reset ? 0 : items.length });
      setItems((current) => reset ? next : [...current, ...next]);
      setHasMore(next.length === historyPageSize);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load communication history.'); }
    finally { if (reset) setLoading(false); else setLoadingMore(false); }
  }, [items.length]);
  useEffect(() => { if (!items.length) void loadMore(true); }, [items.length, loadMore]);

  const candidateNames = useMemo(() => new Map(candidates.map((candidate) => [candidate.candidate_entity_id, candidate.candidate_name])), [candidates]);
  const clientNames = useMemo(() => new Map(clients.map((client) => [client.id, client.client_name])), [clients]);
  const filtered = items.filter((item) => {
    const target = item.candidate_id ? candidateNames.get(item.candidate_id) || item.candidate_id : item.client_id ? clientNames.get(item.client_id) || item.client_id : '';
    return `${target} ${item.channel} ${item.summary}`.toLowerCase().includes(query.toLowerCase());
  });

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!candidateId && !clientId) { setError('Select a candidate or client first.'); return; }
    if (!summary.trim()) { setError('Add a communication summary first.'); return; }
    setBusy(true); setError(null); setMessage(null);
    try {
      const created = await createOracleCommunication({ candidate_id: candidateId || null, client_id: clientId || null, channel, direction, summary: summary.trim(), contact_at: contactAt ? new Date(contactAt).toISOString() : null, external_reference: externalReference.trim() || null });
      setItems((current) => [created, ...current]); setSummary(''); setContactAt(''); setExternalReference(''); setMessage('Communication note saved.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to save communication note.'); } finally { setBusy(false); }
  }

  return <div className="grid gap-6"><section className="glass-panel p-5"><div className="flex items-center gap-3"><MessageSquare className="text-brand-600" size={20} /><div><h2 className="text-lg font-semibold">Communication history</h2><p className="mt-1 text-sm text-slate-500">Keep candidate and client calls, WhatsApp notes, emails and follow-ups in one timeline.</p></div></div><form onSubmit={(event) => void save(event)} className="mt-5 grid gap-3 lg:grid-cols-[1fr_1fr_150px_150px]"><select aria-label="Communication candidate" className="field" value={candidateId} onChange={(event) => { setCandidateId(event.target.value); if (event.target.value) setClientId(''); }}><option value="">Candidate (optional)</option>{candidates.map((candidate) => <option key={candidate.candidate_entity_id} value={candidate.candidate_entity_id}>{candidate.candidate_name}</option>)}</select><select aria-label="Communication client" className="field" value={clientId} onChange={(event) => { setClientId(event.target.value); if (event.target.value) setCandidateId(''); }}><option value="">Client (optional)</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.client_name}</option>)}</select><select aria-label="Communication channel" className="field" value={channel} onChange={(event) => setChannel(event.target.value as OracleCommunication['channel'])}>{channels.map((item) => <option key={item}>{item}</option>)}</select><select aria-label="Communication direction" className="field" value={direction} onChange={(event) => setDirection(event.target.value as OracleCommunication['direction'])}>{directions.map((item) => <option key={item}>{item}</option>)}</select><textarea aria-label="Communication summary" className="field min-h-20 lg:col-span-3" placeholder="Call notes or conversation summary" value={summary} onChange={(event) => setSummary(event.target.value)} /><input aria-label="Communication date and time" className="field" type="datetime-local" value={contactAt} onChange={(event) => setContactAt(event.target.value)} /><input aria-label="External communication reference" className="field" placeholder="WhatsApp/email reference (optional)" value={externalReference} onChange={(event) => setExternalReference(event.target.value)} /><button aria-label="Save communication note" className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save note'}<Send size={15} /></button></form>{(error || message) && <div className={`mt-4 rounded-md px-3 py-2 text-sm ${error ? 'bg-brand-50 text-brand-700' : 'bg-brand-50 text-brand-700'}`} role={error ? 'alert' : 'status'}>{error || message}</div>}</section><section className="glass-panel overflow-hidden"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between"><div className="font-semibold">Timeline ({filtered.length})</div><input aria-label="Search communication history" className="field md:w-80" placeholder="Search notes, people or channel" value={query} onChange={(event) => setQuery(event.target.value)} /></div>{loading ? <div className="p-8 text-center text-sm text-slate-500">Loading communication history...</div> : filtered.length ? <div className="divide-y divide-slate-100">{filtered.map((item) => { const target = item.candidate_id ? candidateNames.get(item.candidate_id) || 'Candidate' : item.client_id ? clientNames.get(item.client_id) || 'Client' : 'General'; return <article key={item.id} className="grid gap-3 p-5 md:grid-cols-[180px_1fr_auto]"><div><div className="font-semibold">{target}</div><div className="mt-1 text-xs capitalize text-slate-500">{item.channel} · {item.direction}</div></div><p className="text-sm leading-6 text-slate-700">{item.summary}</p><time className="text-xs text-slate-500">{item.contact_at ? new Date(item.contact_at).toLocaleString() : 'No date recorded'}</time></article>; })}</div> : <div className="p-10 text-center text-sm text-slate-500">No communication notes found.</div>}{!loading && hasMore && <div className="border-t border-slate-100 p-4 text-center"><button aria-label="Load more communication history" className="btn-secondary" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? 'Loading...' : 'Load more history'}</button></div>}</section></div>;
}
