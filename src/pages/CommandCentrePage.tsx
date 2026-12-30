import { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, ClipboardList, PhoneCall, Users } from 'lucide-react';
import { fetchCommandCentre, updateOracleTask } from '../lib/apiClient';

type Centre = Awaited<ReturnType<typeof fetchCommandCentre>>;

function label(value: string) { return value.replace(/_/g, ' '); }

export function CommandCentrePage() {
  const [centre, setCentre] = useState<Centre | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  useEffect(() => { setCentre(null); setError(null); void fetchCommandCentre().then(setCentre).catch((reason) => setError(reason instanceof Error ? reason.message : 'Unable to load command centre.')); }, [retryNonce]);
  async function completeTask(taskId: string) {
    setBusyTaskId(taskId); setError(null); setActionMessage(null);
    try { await updateOracleTask(taskId, { status: 'Completed' }); setCentre((current) => current ? { ...current, tasks: current.tasks.filter((task) => task.id !== taskId), performance: { ...current.performance, open_tasks: Math.max(0, current.performance.open_tasks - 1), completed_tasks_today: current.performance.completed_tasks_today + 1 } } : current); setActionMessage('Task marked complete.'); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to complete this task.'); }
    finally { setBusyTaskId(null); }
  }
  if (error) return <div className="glass-panel p-8 text-center text-sm text-brand-700" role="alert"><p>{error}</p><button type="button" className="btn-secondary mt-4" onClick={() => setRetryNonce((current) => current + 1)}>Retry loading command centre</button></div>;
  if (!centre) return <div className="glass-panel p-8 text-center text-sm text-slate-500">Loading today’s command centre...</div>;
  const cards = [['Open tasks', centre.performance.open_tasks, ClipboardList], ['Overdue', centre.performance.overdue_tasks, CalendarClock], ['Assigned candidates', centre.performance.assigned_candidates, Users], ['Completed today', centre.performance.completed_tasks_today, CheckCircle2]] as const;
  return <div className="grid gap-6">
    <section className="glass-panel p-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div><p className="label">Daily HR Command Centre</p><h2 className="mt-2 text-2xl font-semibold">Good morning — here’s your focus for today.</h2></div>
        <div className="rounded-xl bg-gradient-to-r from-brand-50 to-brand-100 px-3 py-2 text-sm font-semibold text-brand-700">{centre.date}</div>
      </div>
      {error && <div role="alert" className="mt-4 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">{error}</div>}
      {actionMessage && <div role="status" className="mt-4 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">{actionMessage}</div>}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([title, value, Icon]) => <div key={title} className="brand-surface-gradient rounded-2xl border border-brand-100 p-4 shadow-sm"><div className="brand-icon-tile p-2"><Icon size={18} /></div><div className="mt-3 text-2xl font-semibold">{value}</div><div className="mt-1 text-xs uppercase tracking-wide text-slate-500">{title}</div></div>)}
      </div>
    </section>
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="glass-panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h3 className="font-semibold">Today’s tasks</h3><p className="mt-1 text-sm text-slate-500">Calls, confirmations, feedback, and follow-ups.</p></div><div className="rounded-xl bg-brand-50 p-2 text-brand-600"><PhoneCall size={18} /></div></div>
        <div className="divide-y divide-slate-50">{centre.tasks.length ? centre.tasks.map((task) => <div key={task.id} className="flex items-start justify-between gap-3 p-4"><div><div className="font-semibold">{task.title}</div><div className="mt-1 text-xs capitalize text-slate-500">{label(task.task_type)} {task.notes ? `· ${task.notes}` : ''}</div></div><div className="flex items-center gap-2"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${task.due_at && new Date(task.due_at) < new Date() ? 'bg-brand-50 text-brand-700' : 'bg-brand-100 text-brand-800'}`}>{task.due_at ? new Date(task.due_at).toLocaleString() : 'No due date'}</span><button type="button" aria-label={`Complete task: ${task.title}`} className="btn-secondary px-2 py-1 text-xs" disabled={busyTaskId === task.id} onClick={() => void completeTask(task.id)}>{busyTaskId === task.id ? 'Saving...' : 'Complete'}</button></div></div>) : <div className="p-8 text-center text-sm text-slate-500">No open tasks for today.</div>}</div>
      </section>
      <section className="glass-panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h3 className="font-semibold">Scheduled interviews</h3><p className="mt-1 text-sm text-slate-500">Your interviews scheduled for today.</p></div><div className="rounded-xl bg-brand-50 p-2 text-brand-600"><CalendarClock size={18} /></div></div>
        <div className="divide-y divide-slate-50">{centre.scheduled_interviews.length ? centre.scheduled_interviews.map((interview) => <div key={interview.application_id} className="flex items-center justify-between gap-3 p-4"><div><div className="font-semibold">{interview.candidate_name || 'Candidate needs review'}</div><div className="mt-1 text-xs text-slate-500">{interview.status}</div></div><span className="rounded-full bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">{interview.interview_date}</span></div>) : <div className="p-8 text-center text-sm text-slate-500">No interviews scheduled today.</div>}</div>
      </section>
    </div>
  </div>;
}
