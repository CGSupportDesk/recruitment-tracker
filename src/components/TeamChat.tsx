import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { fetchChat, markChatRead, sendChatMessage, type AuthProfile, type ChatMessage } from '../lib/apiClient';

export function TeamChat({ profile }: { profile: AuthProfile }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const loadRequestRef = useRef(0);
  const load = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setLoading(true); setError(null); setLoadError(null);
    try {
      const result = await fetchChat();
      if (requestId !== loadRequestRef.current) return;
      setMessages(result.messages);
      await markChatRead().catch(() => undefined);
    } catch (reason) {
      if (requestId === loadRequestRef.current) setLoadError(reason instanceof Error ? reason.message : 'Unable to load team chat.');
    } finally {
      if (requestId === loadRequestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!stickToBottomRef.current || !logRef.current) return;
    logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    void load();
    const refreshOnVisibility = () => { if (document.visibilityState === 'visible') void load(); };
    const interval = window.setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 15_000);
    document.addEventListener('visibilitychange', refreshOnVisibility);
    return () => { document.removeEventListener('visibilitychange', refreshOnVisibility); window.clearInterval(interval); };
  }, [load]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    setSending(true); setError(null);
    try { await sendChatMessage(draft.trim()); setDraft(''); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to send message.'); }
    finally { setSending(false); }
  }

  return <aside id="team-chat-dialog" className="min-w-0 basis-full xl:sticky xl:top-6 xl:flex xl:h-[calc(100vh-3rem)] xl:max-h-[720px] xl:min-h-[520px] xl:w-[340px] xl:basis-auto xl:shrink-0" aria-labelledby="team-chat-heading">
    <div className="flex min-h-[420px] w-full flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft xl:min-h-0"><header className="flex items-center bg-brand-700 px-4 py-3 text-white"><div className="flex items-center gap-2"><MessageSquare size={17} /><div><h2 id="team-chat-heading" className="text-sm font-semibold">Team chat</h2><p className="text-[11px] text-white/70">Always open · all internal users</p></div></div></header>
    <div ref={logRef} onScroll={(event) => { const element = event.currentTarget; stickToBottomRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 64; }} className="max-h-[420px] min-h-[220px] space-y-3 overflow-y-auto bg-slate-50 p-4" role="log" aria-live="polite" aria-relevant="additions text" aria-label="Team chat messages">{loading && !messages.length && <p className="text-center text-sm text-slate-500">Loading messages...</p>}{!loading && !messages.length && <p className="py-12 text-center text-sm text-slate-500">No messages yet. Start the conversation.</p>}{messages.map((message) => <article key={message.id} className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${message.sender_id === profile.id ? 'ml-auto bg-brand-600 text-white' : 'bg-white text-ink shadow-sm'}`}><div className={`mb-1 text-[11px] font-semibold ${message.sender_id === profile.id ? 'text-white/70' : 'text-slate-500'}`}>{message.sender_id === profile.id ? 'You' : message.sender_name || 'Team member'}</div><p className="whitespace-pre-wrap break-words">{message.body}</p><time className={`mt-1 block text-[10px] ${message.sender_id === profile.id ? 'text-white/60' : 'text-slate-400'}`}>{new Date(message.created_at).toLocaleString()}</time></article>)}</div>
    {(error || loadError) && <p role="alert" className="flex items-center justify-between gap-3 bg-brand-50 px-4 py-2 text-xs text-brand-700"><span>{error || loadError}</span>{loadError && !error && <button type="button" className="btn-secondary px-2 py-1 text-[11px]" aria-label="Retry loading team chat" disabled={loading} onClick={() => void load()}>{loading ? 'Retrying...' : 'Retry'}</button>}</p>}
    <form className="mt-auto flex items-end gap-2 border-t border-slate-100 p-3" onSubmit={(event) => void submit(event)}><textarea className="field min-h-10 resize-none" rows={2} maxLength={2000} aria-label="Chat message" placeholder="Write a message to the team..." value={draft} onChange={(event) => setDraft(event.target.value)} /><button type="submit" className="btn-primary shrink-0 px-3 py-3" aria-label="Send chat message" disabled={sending || !draft.trim()}><Send size={16} /></button></form></div>
  </aside>;
}
