import { useState, type FormEvent } from 'react';
import { FileSearch, Search, Upload } from 'lucide-react';
import { searchOracleCandidates, uploadOracleResumes, type OracleCandidateProfile } from '../lib/apiClient';

export function ResumeDatabasePage() {
  const [filters, setFilters] = useState({ query: '', skill: '', min_experience: '' });
  const [items, setItems] = useState<OracleCandidateProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search(event?: FormEvent) {
    event?.preventDefault();
    setBusy(true); setError(null);
    try { const result = await searchOracleCandidates(filters); setItems(result.items); setTotal(result.total); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to search the resume database.'); } finally { setBusy(false); }
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setError(null); setMessage(null);
    try { const result = await uploadOracleResumes(files); const failures = result.results.filter((item) => item.error); setMessage(`${result.results.length - failures.length} resume(s) queued${failures.length ? `, ${failures.length} failed` : ''}.`); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to upload resumes.'); } finally { setBusy(false); }
  }

  return <div className="grid gap-6"><section className="glass-panel p-5"><div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"><div><h2 className="text-lg font-semibold">Smart resume database</h2><p className="mt-1 text-sm text-slate-500">Search extracted candidate profiles across names, skills, roles, companies, education, and resume text.</p></div><label className="btn-primary cursor-pointer"><Upload size={16} />Upload resumes<input className="hidden" type="file" accept=".pdf,.docx" multiple onChange={(event) => void upload(event.target.files)} /></label></div><form onSubmit={search} className="mt-5 grid gap-3 md:grid-cols-[1fr_220px_160px_auto]"><label className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input className="field pl-9" placeholder="Search name, role, skill, company, keyword" value={filters.query} onChange={(event) => setFilters({ ...filters, query: event.target.value })} /></label><input className="field" placeholder="Specific skill" value={filters.skill} onChange={(event) => setFilters({ ...filters, skill: event.target.value })} /><input className="field" type="number" min="0" placeholder="Min years" value={filters.min_experience} onChange={(event) => setFilters({ ...filters, min_experience: event.target.value })} /><button className="btn-secondary" disabled={busy}><FileSearch size={16} />Search</button></form>{(error || message) && <div className={`mt-4 rounded-md px-3 py-2 text-sm ${error ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>{error || message}</div>}</section><section className="glass-panel overflow-hidden"><div className="border-b border-slate-100 p-5 text-sm font-semibold">{total} matching candidate{total === 1 ? '' : 's'}</div><div className="grid gap-3 p-5">{items.map((candidate) => <article key={candidate.id} className="rounded-lg border border-slate-100 p-4"><div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between"><div><h3 className="font-semibold">{candidate.full_name || 'Name needs review'}</h3><p className="mt-1 text-sm text-slate-500">{candidate.email || 'No email'} · {candidate.phone || 'No phone'} · {candidate.location || 'Location needs review'}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${candidate.extraction_review_required ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{candidate.extraction_review_required ? 'HR review required' : candidate.extraction_status}</span></div><div className="mt-3 grid gap-2 text-sm text-slate-600 md:grid-cols-3"><div><span className="label">Experience</span><div>{candidate.experience_years ?? 'Unknown'} years</div></div><div><span className="label">Roles</span><div>{candidate.job_titles || 'Needs review'}</div></div><div><span className="label">Skills</span><div>{candidate.skills || 'Needs review'}</div></div></div>{candidate.extraction_warnings && <p className="mt-3 text-xs text-amber-700">{candidate.extraction_warnings}</p>}</article>)}{!items.length && <div className="p-8 text-center text-sm text-slate-500">Search the Oracle resume database to see candidate profiles.</div>}</div></section></div>;
}
