import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Clock3, MessageSquarePlus, Send } from 'lucide-react';
import { createOracleCommunication, fetchOracleCommunications, type OracleCommunication } from '../lib/apiClient';

type Props = { candidateId?: string | null; clientId?: string | null; title?: string; compact?: boolean };
const channels: OracleCommunication['channel'][] = ['call', 'whatsapp', 'email', 'meeting', 'note'];

export function CommunicationNotes({ candidateId, clientId, title = 'Notes & contact updates', compact = false }: Props) {
  const [items, setItems] = useState<OracleCommunication[]>([]);
  const [channel, setChannel] = useState<OracleCommunication['channel']>('call');
  const [summary, setSummary] = useState('');
  const [contactAt, setContactAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!candidateId && !clientId) { setLoading(false); return; }
    setLoading(true);
    try { setError(null); setItems(await fetchOracleCommunications({ candidate_id: candidateId || undefined, client_id: clientId || undefined, limit: 20 })); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load notes.'); }
    finally { setLoading(false); }
  }, [candidateId, clientId]);
  useEffect(() => { void load(); }, [load]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!summary.trim()) { setError('Add a short note first.'); return; }
    setBusy(true); setError(null); setMessage(null);
    try {
      const created = await createOracleCommunication({ candidate_id: candidateId || null, client_id: clientId || null, channel, direction: 'outbound', summary: summary.trim(), contact_at: contactAt ? new Date(contactAt).toISOString() : null });
      setItems((current) => [created, ...current]); setSummary(''); setContactAt(''); setMessage('Note saved.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to save note.'); }
    finally { setBusy(false); }
  }

  return <section className={`rounded-2xl border border-slate-200 bg-slate-50/70 ${compact ? 'p-4' : 'p-5'}`} aria-label={title}>
    <div className="flex items-start gap-3"><span className="brand-icon-tile h-9 w-9 shrink-0"><MessageSquarePlus size={16} /></span><div><h3 className="text-sm font-semibold text-ink">{title}</h3><p className="mt-1 text-xs text-slate-500">Keep the latest call, WhatsApp, email or meeting update with this record.</p></div></div>
    <form onSubmit={(event) => void save(event)} className="mt-4 grid gap-2 sm:grid-cols-[130px_1fr_auto]"><label><span className="sr-only">Note channel</span><select aria-label="Note channel" className="field" value={channel} onChange={(event) => setChannel(event.target.value as OracleCommunication['channel'])}>{channels.map((item) => <option key={item}>{item}</option>)}</select></label><label><span className="sr-only">Contact note</span><input aria-label="Contact note" className="field" placeholder="Add a short note" value={summary} onChange={(event) => setSummary(event.target.value)} /></label><button type="submit" className="btn-primary px-3" disabled={busy} aria-label="Save contact note">{busy ? 'Saving...' : 'Save'}<Send size={14} /></button><label className="sm:col-span-2"><span className="sr-only">Contact date and time</span><input aria-label="Contact date and time" className="field" type="datetime-local" value={contactAt} onChange={(event) => setContactAt(event.target.value)} /></label></form>
    {(error || message) && <p role={error ? 'alert' : 'status'} className={`mt-2 rounded-xl px-3 py-2 text-xs ${error ? 'bg-brand-50 text-brand-800' : 'bg-white text-brand-700'}`}>{error || message}</p>}
    <div className="mt-4 space-y-2">{loading && <p className="text-xs text-slate-500">Loading notes...</p>}{!loading && !items.length && <p className="rounded-xl border border-dashed border-slate-200 bg-white p-3 text-xs text-slate-500">No notes yet. Add the first contact update above.</p>}{!loading && items.slice(0, 5).map((item) => <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-3"><div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-700"><Clock3 size={12} />{item.channel}</span><time className="text-[10px] text-slate-400">{item.contact_at ? new Date(item.contact_at).toLocaleString() : 'No date'}</time></div><p className="mt-1.5 text-xs leading-5 text-slate-700">{item.summary}</p></article>)}</div>
  </section>;
}
