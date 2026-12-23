import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink, FileText, ListTodo, NotebookPen, Save, Sparkles } from 'lucide-react';
import { createOracleCommunication, createOracleTask, requestAIAssist } from '../lib/apiClient';
import type { AuthProfile } from '../lib/apiClient';
import type { CandidateSubmission, Client } from '../types/recruitment';

type BriefcaseNote = { id: string; title: string; body: string; createdAt: string };
type Props = { profile: AuthProfile; clients: Client[]; candidates: CandidateSubmission[] };

const storageKey = (userId: string) => `truhyre-briefcase:${userId}`;
const templates = [
  ['Candidate call', 'Current situation:\nNotice period:\nExpected compensation:\nReason for change:\nNext step:'],
  ['Interview feedback', 'Strengths:\nConcerns:\nTechnical assessment:\nCulture fit:\nRecommendation:'],
  ['Client follow-up', 'Role / requirement:\nCandidates discussed:\nClient feedback:\nAction owner:\nFollow-up date:'],
];

export function BriefcasePage({ profile, clients, candidates }: Props) {
  const [notes, setNotes] = useState<BriefcaseNote[]>(() => {
    try { return JSON.parse(localStorage.getItem(storageKey(profile.id)) || '[]') as BriefcaseNote[]; } catch { return []; }
  });
  const [title, setTitle] = useState('Quick note');
  const [body, setBody] = useState('');
  const [candidateId, setCandidateId] = useState('');
  const [clientId, setClientId] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const selectedContext = useMemo(() => candidateId || clientId, [candidateId, clientId]);

  function remember(note: BriefcaseNote) {
    const next = [note, ...notes].slice(0, 40);
    setNotes(next);
    localStorage.setItem(storageKey(profile.id), JSON.stringify(next));
  }

  function loadTemplate(templateTitle: string, templateBody: string) {
    setTitle(templateTitle);
    setBody(templateBody);
    setMessage('Template loaded — fill in the details and save when ready.');
  }

  async function saveLocal() {
    if (!body.trim()) { setMessage('Write a note first.'); return; }
    remember({ id: crypto.randomUUID(), title: title.trim() || 'Quick note', body: body.trim(), createdAt: new Date().toISOString() });
    setBody('');
    setMessage('Saved to your Briefcase.');
  }

  async function saveTimeline() {
    if (!body.trim() || !selectedContext) { setMessage('Choose a candidate or client and write a note first.'); return; }
    setBusy(true);
    try {
      await createOracleCommunication({ candidate_id: candidateId || null, client_id: clientId || null, channel: 'note', direction: 'internal', summary: `${title.trim() || 'Briefcase note'}\n${body.trim()}` });
      remember({ id: crypto.randomUUID(), title: title.trim() || 'Quick note', body: body.trim(), createdAt: new Date().toISOString() });
      setBody('');
      setMessage('Saved to the linked communication timeline.');
    } catch (reason) { setMessage(reason instanceof Error ? reason.message : 'Unable to save to the timeline.'); }
    finally { setBusy(false); }
  }

  async function makeTask() {
    if (!body.trim()) { setMessage('Write a note first.'); return; }
    setBusy(true);
    try {
      await createOracleTask({ title: title.trim() || 'Briefcase follow-up', task_type: 'briefcase_follow_up', assignee_id: profile.id, notes: body.trim() });
      setMessage('Created as a task in My Day.');
    } catch (reason) { setMessage(reason instanceof Error ? reason.message : 'Unable to create task.'); }
    finally { setBusy(false); }
  }

  async function polishWithAI() {
    if (!body.trim()) { setMessage('Write a note first.'); return; }
    setBusy(true);
    try { const result = await requestAIAssist('polish_note', body.trim()); setBody(result.result); setMessage(result.provider === 'groq' ? 'Note polished with AI. Please review before saving.' : 'AI provider unavailable — applied a safe local cleanup. Please review before saving.'); }
    catch (reason) { setMessage(reason instanceof Error ? reason.message : 'AI assistance is unavailable.'); }
    finally { setBusy(false); }
  }

  return <div className="grid gap-6">
    <section className="glass-panel overflow-hidden">
      <div className="bg-gradient-to-r from-emerald-700 via-teal-600 to-sky-600 p-6 text-white">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between"><div className="flex gap-3"><div className="rounded-2xl bg-white/15 p-3"><NotebookPen size={24} /></div><div><p className="eyebrow text-white/70">Personal workbench</p><h2 className="mt-1 text-2xl font-semibold">Briefcase</h2><p className="mt-1 max-w-2xl text-sm text-white/80">Capture the thought, connect it to the right record, and keep moving.</p></div></div><a className="btn-outline border-white/30 bg-white/10 text-white hover:bg-white/20" href="https://briefcase.theclosinggap.net/" target="_blank" rel="noreferrer">Open full Briefcase <ExternalLink size={15} /></a></div>
      </div>
      <div className="grid gap-5 p-5 xl:grid-cols-[1.35fr_.65fr]">
        <div><div className="mb-3 flex items-center gap-2"><Sparkles size={17} className="text-emerald-600" /><h3 className="font-semibold">Quick capture</h3></div><div className="grid gap-3"><input className="field" aria-label="Briefcase note title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Note title" /><textarea className="field min-h-52" aria-label="Briefcase note" value={body} onChange={(event) => setBody(event.target.value)} placeholder="Type an idea, call note, interview observation or next action..." /><div className="grid gap-3 md:grid-cols-2"><select className="field" aria-label="Link candidate" value={candidateId} onChange={(event) => { setCandidateId(event.target.value); if (event.target.value) setClientId(''); }}><option value="">Link to candidate (optional)</option>{candidates.map((candidate) => <option key={candidate.candidate_entity_id || candidate.id} value={candidate.candidate_entity_id || candidate.id}>{candidate.candidate_name}</option>)}</select><select className="field" aria-label="Link client" value={clientId} onChange={(event) => { setClientId(event.target.value); if (event.target.value) setCandidateId(''); }}><option value="">Link to client (optional)</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.client_name}</option>)}</select></div><div className="flex flex-wrap gap-2"><button className="btn-secondary" disabled={busy} onClick={() => void saveLocal()}><Save size={15} />Save note</button><button className="btn-primary" disabled={busy} onClick={() => void saveTimeline()}><BookOpen size={15} />Save to timeline</button><button className="btn-outline" disabled={busy} onClick={() => void makeTask()}><ListTodo size={15} />Make task</button></div>{message && <div className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700" role="status">{message}</div>}</div></div>
        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4"><div className="mb-3 flex items-center gap-2"><FileText size={17} className="text-violet-600" /><h3 className="font-semibold">Fast templates</h3></div><div className="grid gap-2">{templates.map(([templateTitle, templateBody]) => <button key={templateTitle} className="rounded-xl border border-slate-200 bg-white p-3 text-left text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:text-emerald-700" onClick={() => loadTemplate(templateTitle, templateBody)}>{templateTitle}<span className="mt-1 block text-xs font-normal text-slate-500">Start with a ready-made structure</span></button>)}</div><p className="mt-4 text-xs leading-5 text-slate-500">Save locally for private scratch work, or link it to a candidate/client so the team can find it in communication history.</p></div>
      </div>
    </section>
    <section className="glass-panel overflow-hidden"><div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h3 className="font-semibold">Recent notes</h3><p className="mt-1 text-sm text-slate-500">Your last 40 quick captures on this device.</p></div><CheckCircle2 size={18} className="text-emerald-600" /></div>{notes.length ? <div className="divide-y divide-slate-100">{notes.map((note) => <article key={note.id} className="p-5"><div className="flex items-start justify-between gap-4"><div><h4 className="font-semibold">{note.title}</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{note.body}</p></div><time className="shrink-0 text-xs text-slate-400">{new Date(note.createdAt).toLocaleString()}</time></div></article>)}</div> : <div className="p-10 text-center text-sm text-slate-500">No notes yet. Capture your first thought above.</div>}</section>
    <section className="glass-panel flex flex-wrap items-center justify-between gap-3 p-5"><div><h3 className="font-semibold">AI assist</h3><p className="mt-1 text-sm text-slate-500">Polishes the current note without inventing missing facts. Review before saving.</p></div><button className="btn-outline" disabled={busy} onClick={() => void polishWithAI()}><Sparkles size={15} />Polish current note</button></section>
  </div>;
}
