import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { fetchChat, markChatRead, sendChatMessage, type AuthProfile, type ChatMessage } from '../lib/apiClient';

type TeamChatProps = {
  profile: AuthProfile;
  onIncomingMessage?: (message: ChatMessage) => void;
  onOpen?: () => void;
  onOpenChange?: (open: boolean) => void;
  openRequest?: number;
};

export function TeamChat({ profile, onIncomingMessage, onOpen, onOpenChange, openRequest = 0 }: TeamChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLButtonElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const stickToBottomRef = useRef(true);
  const loadRequestRef = useRef(0);
  const hasLoadedRef = useRef(false);
  const knownMessageIdsRef = useRef<Set<string>>(new Set());
  const isOpenRef = useRef(false);
  const wasOpenRef = useRef(false);
  const changeOpen = useCallback((open: boolean) => {
    setIsOpen(open);
    onOpenChange?.(open);
  }, [onOpenChange]);
  const load = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setLoading(true); setError(null); setLoadError(null);
    try {
      const result = await fetchChat();
      if (requestId !== loadRequestRef.current) return;
      const incoming = hasLoadedRef.current
        ? result.messages.filter((message) => !knownMessageIdsRef.current.has(message.id) && message.sender_id !== profile.id)
        : result.messages.filter((message) => message.is_unread && message.sender_id !== profile.id);
      knownMessageIdsRef.current = new Set(result.messages.map((message) => message.id));
      hasLoadedRef.current = true;
      setMessages(result.messages);
      setUnreadCount(result.unread_count);
      if (!isOpenRef.current) incoming.forEach((message) => onIncomingMessage?.(message));
      if (isOpenRef.current) setUnreadCount(0);
    } catch (reason) {
      if (requestId === loadRequestRef.current) setLoadError(reason instanceof Error ? reason.message : 'Unable to load team chat.');
    } finally {
      if (requestId === loadRequestRef.current) setLoading(false);
    }
  }, [onIncomingMessage, profile.id]);

  useEffect(() => {
    isOpenRef.current = isOpen;
    if (isOpen) {
      setUnreadCount(0);
      void markChatRead().catch(() => undefined);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) bubbleRef.current?.focus();
      wasOpenRef.current = false;
      return undefined;
    }
    wasOpenRef.current = true;
    const focusComposer = window.requestAnimationFrame(() => composerRef.current?.focus());
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') changeOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.cancelAnimationFrame(focusComposer);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [changeOpen, isOpen, openRequest]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const reveal = window.requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (rect.top > window.innerHeight || rect.bottom < 0) dialog.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(reveal);
  }, [isOpen]);

  useEffect(() => {
    if (openRequest > 0) {
      changeOpen(true);
      onOpen?.();
    }
  }, [changeOpen, onOpen, openRequest]);

  useLayoutEffect(() => {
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

  return <div className="contents">
    <button ref={bubbleRef} type="button" className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand-700 text-white shadow-lift transition hover:-translate-y-0.5 hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700" aria-label={isOpen ? 'Hide team chat' : unreadCount ? `Open team chat, ${unreadCount} unread ${unreadCount === 1 ? 'message' : 'messages'}` : 'Open team chat'} aria-controls="team-chat-dialog" aria-expanded={isOpen} onClick={() => { const nextOpen = !isOpen; changeOpen(nextOpen); if (nextOpen) onOpen?.(); }}>
      <MessageSquare size={22} />
      {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-brand-500 px-1 text-[10px] font-bold text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </button>
    {isOpen && <aside ref={dialogRef} id="team-chat-dialog" className="relative z-40 mt-4 flex h-[min(620px,calc(100vh-8rem))] min-h-0 w-full min-w-0 lg:sticky lg:top-5 lg:mt-0 lg:h-[min(620px,calc(100vh-2.5rem))]" role="dialog" aria-modal="false" aria-labelledby="team-chat-heading">
    <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-lift"><header className="flex items-center bg-brand-700 px-4 py-3 text-white"><div className="flex items-center gap-2"><MessageSquare size={17} /><div><h2 id="team-chat-heading" className="text-sm font-semibold">Team chat</h2><p className="text-[11px] text-white/70">All internal users</p></div></div></header>
    <div ref={logRef} onScroll={(event) => { const element = event.currentTarget; stickToBottomRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 64; }} className="min-h-[220px] min-w-0 flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4" role="log" aria-live="polite" aria-relevant="additions text" aria-label="Team chat messages">{loading && !messages.length && <p className="text-center text-sm text-slate-500">Loading messages...</p>}{!loading && !messages.length && <p className="py-12 text-center text-sm text-slate-500">No messages yet. Start the conversation.</p>}{messages.map((message) => <article key={message.id} className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${message.sender_id === profile.id ? 'ml-auto bg-brand-600 text-white' : 'bg-white text-ink shadow-sm'}`}><div className={`mb-1 text-[11px] font-semibold ${message.sender_id === profile.id ? 'text-white/70' : 'text-slate-500'}`}>{message.sender_id === profile.id ? 'You' : message.sender_name || 'Team member'}</div><p className="whitespace-pre-wrap break-words">{message.body}</p><time className={`mt-1 block text-[10px] ${message.sender_id === profile.id ? 'text-white/60' : 'text-slate-400'}`}>{new Date(message.created_at).toLocaleString()}</time></article>)}</div>
    {(error || loadError) && <p role="alert" className="flex items-center justify-between gap-3 bg-brand-50 px-4 py-2 text-xs text-brand-700"><span>{error || loadError}</span>{loadError && !error && <button type="button" className="btn-secondary px-2 py-1 text-[11px]" aria-label="Retry loading team chat" disabled={loading} onClick={() => void load()}>{loading ? 'Retrying...' : 'Retry'}</button>}</p>}
    <form className="mt-auto flex items-end gap-2 border-t border-slate-100 p-3" onSubmit={(event) => void submit(event)}><textarea ref={composerRef} className="field min-h-10 resize-none" rows={2} maxLength={2000} aria-label="Chat message" placeholder="Write a message to the team..." value={draft} onChange={(event) => setDraft(event.target.value)} /><button type="submit" className="btn-primary shrink-0 px-3 py-3" aria-label="Send chat message" disabled={sending || !draft.trim()}><Send size={16} /></button></form></div>
    </aside>}
  </div>;
}
