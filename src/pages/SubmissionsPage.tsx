import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Save, Send } from 'lucide-react';
import { createOracleClientSubmission, fetchOracleClientSubmissions, updateOracleClientSubmission, type AuthProfile, type OracleClientSubmission } from '../lib/apiClient';
import type { CandidateSubmission, Client, Role } from '../types/recruitment';

type Props = { profile: AuthProfile; clients: Client[]; roles: Role[]; candidates: CandidateSubmission[] };
const responseStatuses = ['Awaiting response', 'Interested', 'Interview requested', 'Rejected', 'Selected', 'On hold'];
const SUBMISSION_PAGE_SIZE = 50;

export function SubmissionsPage({ profile, clients, roles, candidates }: Props) {
  const [submissions, setSubmissions] = useState<OracleClientSubmission[]>([]);
  const [candidateId, setCandidateId] = useState('');
  const [roleId, setRoleId] = useState('');
  const [summary, setSummary] = useState('');
  const [jdShared, setJdShared] = useState(false);
  const [interviewTipsShared, setInterviewTipsShared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [responseDrafts, setResponseDrafts] = useState<Record<string, { status: string; response: string }>>({});
  const [page, setPage] = useState(1);
  const [totalSubmissions, setTotalSubmissions] = useState(0);
  const [pageLoading, setPageLoading] = useState(false);
  const selectableCandidates = candidates.filter((candidate) => candidate.candidate_entity_id);
  const selectedRole = roles.find((role) => role.id === roleId);
  const candidateNames = useMemo(() => new Map(candidates.map((candidate) => [candidate.candidate_entity_id, candidate.candidate_name])), [candidates]);
  const roleNames = useMemo(() => new Map(roles.map((role) => [role.id, role.job_title])), [roles]);
  const clientNames = useMemo(() => new Map(clients.map((client) => [client.id, client.client_name])), [clients]);
  const canRecordResponse = profile.role === 'admin' || profile.role === 'hr_lead';
  const sharingChecklistComplete = jdShared && interviewTipsShared;

  async function load(nextPage = 1) {
    setPageLoading(true);
    setLoadError(null);
    try {
      const result = await fetchOracleClientSubmissions({ page: nextPage, page_size: SUBMISSION_PAGE_SIZE });
      if (Array.isArray(result)) {
        setSubmissions(result); setTotalSubmissions(result.length); setPage(1);
      } else {
        setSubmissions(result.submissions); setTotalSubmissions(result.total); setPage(result.page);
      }
    } catch (reason) { setLoadError(reason instanceof Error ? reason.message : 'Unable to load client submissions.'); }
    finally { setPageLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!candidateId || !roleId || !summary.trim()) { setError('Select a candidate, role and add a candidate summary.'); return; }
    if (!sharingChecklistComplete) { setError('Confirm that the JD and interview tips were shared before submitting the candidate.'); return; }
    if (submissions.some((item) => item.candidate_id === candidateId && item.role_id === roleId)) { setError('This candidate has already been submitted for this role.'); return; }
    setBusy(true); setError(null); setMessage(null);
    try {
      await createOracleClientSubmission({ candidate_id: candidateId, role_id: roleId, client_id: selectedRole?.client_id || null, candidate_summary: summary.trim(), jd_shared: jdShared, interview_tips_shared: interviewTipsShared });
      setCandidateId(''); setRoleId(''); setSummary(''); setJdShared(false); setInterviewTipsShared(false);
      setMessage('Candidate submitted to the client.'); await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to create client submission.'); }
    finally { setBusy(false); }
  }

  async function saveResponse(item: OracleClientSubmission) {
    const draft = responseDrafts[item.id] || { status: item.response_status, response: item.client_response || '' };
    setBusy(true); setError(null); setMessage(null);
    try { await updateOracleClientSubmission(item.id, { response_status: draft.status, client_response: draft.response || null }); setMessage('Client response saved.'); await load(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to save client response.'); } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-6">
      <section className="glass-panel p-5">
        <div className="flex items-center gap-3"><Send className="text-brand-600" size={20} /><div><h2 className="text-lg font-semibold">Client submissions</h2><p className="mt-1 text-sm text-slate-500">Submit candidates once per role and keep every client response in the recruitment history.</p></div></div>
        <form onSubmit={(event) => void create(event)} className="mt-5 grid gap-3 lg:grid-cols-[1fr_1fr_1fr_auto]">
          <label className="min-w-0"><span className="label">Candidate</span><select aria-label="Candidate to submit" className="field mt-1" value={candidateId} onChange={(event) => setCandidateId(event.target.value)}><option value="">Select candidate</option>{selectableCandidates.map((candidate) => <option key={candidate.candidate_entity_id} value={candidate.candidate_entity_id}>{candidate.candidate_name}</option>)}</select></label>
          <label className="min-w-0"><span className="label">Role and client</span><select aria-label="Role for client submission" className="field mt-1" value={roleId} onChange={(event) => setRoleId(event.target.value)}><option value="">Select role</option>{roles.map((role) => <option key={role.id} value={role.id}>{role.job_title} — {clientNames.get(role.client_id) || 'Client'}</option>)}</select></label>
          <label className="min-w-0"><span className="label">Candidate summary</span><input aria-label="Candidate summary" className="field mt-1" placeholder="Add a concise candidate summary" value={summary} onChange={(event) => setSummary(event.target.value)} /></label>
          <fieldset className="rounded-xl border border-brand-100 bg-brand-50/60 p-3 lg:col-span-3">
            <legend className="px-1 text-xs font-bold uppercase tracking-wide text-brand-700">Client sharing checklist</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" aria-label="JD shared with client" checked={jdShared} onChange={(event) => setJdShared(event.target.checked)} /><span>JD shared with client</span></label>
              <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" aria-label="Interview tips shared with client" checked={interviewTipsShared} onChange={(event) => setInterviewTipsShared(event.target.checked)} /><span>Interview tips shared with client</span></label>
            </div>
            <p className="mt-2 text-xs text-slate-500">Both confirmations are required before this candidate can be submitted.</p>
          </fieldset>
          <button aria-label="Submit candidate to client" className="btn-primary self-end" disabled={busy || !selectableCandidates.length || !sharingChecklistComplete}><Send size={15} />Submit</button>
        </form>
        {(error || loadError || message) && <div role={error || loadError ? 'alert' : 'status'} className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700"><span>{error || loadError || message}</span>{loadError && !error && <button type="button" className="btn-secondary px-2.5 py-1 text-xs" aria-label="Retry loading submissions" disabled={pageLoading} onClick={() => void load(page)}>{pageLoading ? 'Retrying...' : 'Retry'}</button>}</div>}
      </section>
      <section className="glass-panel overflow-hidden">
        <div className="border-b border-slate-100 p-5 font-semibold">Submission history ({totalSubmissions})</div>
        <div className="divide-y divide-slate-100">
          {submissions.map((item) => {
            const draft = responseDrafts[item.id] || { status: item.response_status, response: item.client_response || '' };
            const submissionRole = roles.find((role) => role.id === item.role_id);
            return <article key={item.id} className="grid gap-4 p-5 xl:grid-cols-[1fr_1fr_180px_1fr_auto]"><div><div className="font-semibold">{candidateNames.get(item.candidate_id) || 'Candidate'}</div><div className="mt-1 text-xs text-slate-500">Submitted {new Date(item.submitted_at).toLocaleDateString()}</div><div className="mt-2 flex flex-wrap gap-1.5 text-[11px]"><span className={item.jd_shared ? 'rounded-full bg-brand-50 px-2 py-1 font-semibold text-brand-700' : 'rounded-full bg-slate-100 px-2 py-1 font-semibold text-slate-600'}>{item.jd_shared ? 'JD shared' : 'JD not confirmed'}</span><span className={item.interview_tips_shared ? 'rounded-full bg-brand-50 px-2 py-1 font-semibold text-brand-700' : 'rounded-full bg-slate-100 px-2 py-1 font-semibold text-slate-600'}>{item.interview_tips_shared ? 'Interview tips shared' : 'Interview tips not confirmed'}</span></div></div><div><div className="font-semibold">{roleNames.get(item.role_id) || 'Role'}</div><div className="mt-1 text-xs text-slate-500">{clientNames.get(item.client_id || submissionRole?.client_id || '') || 'Confidential client'}</div></div><div><span className="inline-flex rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{item.response_status}</span></div><div>{canRecordResponse ? <textarea aria-label={`Client response for ${candidateNames.get(item.candidate_id) || 'candidate'}`} className="field min-h-20" placeholder="Client response" value={draft.response} onChange={(event) => setResponseDrafts((current) => ({ ...current, [item.id]: { ...draft, response: event.target.value } }))} /> : <p className="text-sm text-slate-600">{item.client_response || 'Response pending.'}</p>}</div>{canRecordResponse && <div className="flex items-end gap-2"><select aria-label={`Response status for ${candidateNames.get(item.candidate_id) || 'candidate'}`} className="field" value={draft.status} onChange={(event) => setResponseDrafts((current) => ({ ...current, [item.id]: { ...draft, status: event.target.value } }))}>{responseStatuses.map((status) => <option key={status}>{status}</option>)}</select><button type="button" aria-label={`Save response for ${candidateNames.get(item.candidate_id) || 'candidate'}`} className="btn-secondary" disabled={busy} onClick={() => void saveResponse(item)}><Save size={15} />Save</button></div>}</article>;
          })}
          {pageLoading && <div className="p-6 text-center text-sm text-slate-500">Loading submissions...</div>}
          {!pageLoading && !submissions.length && <div className="p-10 text-center text-sm text-slate-500">No client submissions yet.</div>}
        </div>
        {totalSubmissions > SUBMISSION_PAGE_SIZE && <div className="flex items-center justify-between border-t border-slate-100 p-4"><button className="btn-secondary px-3 py-2" aria-label="Previous submission page" disabled={pageLoading || page === 1} onClick={() => void load(page - 1)}><span>Previous</span></button><span className="text-sm text-slate-500">Page {page} of {Math.ceil(totalSubmissions / SUBMISSION_PAGE_SIZE)}</span><button className="btn-secondary px-3 py-2" aria-label="Next submission page" disabled={pageLoading || page >= Math.ceil(totalSubmissions / SUBMISSION_PAGE_SIZE)} onClick={() => void load(page + 1)}><span>Next</span></button></div>}
      </section>
    </div>
  );
}
