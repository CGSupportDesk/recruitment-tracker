import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Download, Edit3, FileSearch, RefreshCw, Save, Search, Upload, X } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { fetchOracleRoles, fetchResumePreview, getResumePreviewUrl, getStoredToken, notifySessionExpired, reprocessOracleReviewBatch, retryOracleResume, searchOracleCandidates, updateOracleCandidate, uploadOracleResumes, usesOracleApi, type AuthProfile, type OracleCandidateProfile } from '../lib/apiClient';
import { useDialogKeyboard } from '../lib/useDialogKeyboard';

function PdfPreview({ resumeId, filename, onClose }: { resumeId: string; filename: string; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [resumeBlob, setResumeBlob] = useState<Blob | null>(null);
  const [downloadBusy, setDownloadBusy] = useState(false);

  useDialogKeyboard(true, onClose, dialogRef, closeButtonRef);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: ReturnType<(typeof import('pdfjs-dist'))['getDocument']> | null = null;
    setPdf(null); setPage(1); setError(null); setResumeBlob(null);
    let objectUrl: string | null = null;
    async function loadDocument() {
      const pdfjsLib = await import('pdfjs-dist');
      const { default: pdfWorker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
      pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;
      if (usesOracleApi) {
        const token = getStoredToken();
        loadingTask = pdfjsLib.getDocument({
          url: getResumePreviewUrl(resumeId),
          httpHeaders: token ? { Authorization: `Bearer ${token}` } : undefined,
          rangeChunkSize: 65536,
          disableAutoFetch: true,
          disableStream: true,
        });
        const document = await loadingTask.promise;
        if (!cancelled) setPdf(document);
        return;
      }
      const blob = await fetchResumePreview(resumeId);
      if (cancelled) return;
      setResumeBlob(blob);
      objectUrl = URL.createObjectURL(blob);
      loadingTask = pdfjsLib.getDocument({ url: objectUrl, rangeChunkSize: 65536, disableAutoFetch: true });
      const document = await loadingTask.promise;
      if (!cancelled) setPdf(document);
    }
    void loadDocument().catch((reason: unknown) => {
      if (typeof reason === 'object' && reason !== null && 'status' in reason && (reason as { status?: unknown }).status === 401) notifySessionExpired();
      setError('Unable to render this PDF preview.');
    });
    return () => { cancelled = true; void loadingTask?.destroy(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [resumeId]);

  useEffect(() => {
    if (!pdf || !canvasRef.current) return;
    let cancelled = false;
    void pdf.getPage(page).then((pdfPage) => {
      if (cancelled || !canvasRef.current) return;
      const viewport = pdfPage.getViewport({ scale: 1.25 });
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (!context) return;
      canvas.width = viewport.width; canvas.height = viewport.height;
      return pdfPage.render({ canvas, canvasContext: context, viewport }).promise;
    }).catch(() => setError('Unable to render this PDF page.'));
    return () => { cancelled = true; };
  }, [pdf, page]);

  async function download() {
    setDownloadBusy(true);
    try {
      const blob = resumeBlob || await fetchResumePreview(resumeId);
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl; anchor.download = filename; anchor.rel = 'noopener';
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch {
      setError('Unable to download this resume.');
    } finally {
      setDownloadBusy(false);
    }
  }

  return <div ref={dialogRef} className="fixed inset-0 z-50 grid place-items-center bg-ink/70 p-4" role="dialog" aria-modal="true" aria-label="Resume preview"><div className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-semibold">Resume preview</h2><p className="mt-1 text-xs text-slate-500">{filename}</p></div><button ref={closeButtonRef} type="button" className="rounded-md p-2 text-slate-500 hover:bg-slate-100" onClick={onClose} aria-label="Close preview"><X size={18} /></button></div><div className="min-h-0 flex-1 overflow-auto bg-slate-100 p-4"><div className="mx-auto w-fit bg-white shadow-soft">{error ? <div className="p-12 text-sm text-brand-700">{error}</div> : <canvas ref={canvasRef} aria-label={`Page ${page} of ${pdf?.numPages || 1}`} />}</div></div><div className="flex flex-wrap items-center justify-center gap-4 border-t border-slate-100 px-5 py-3"><button type="button" className="btn-secondary px-3 py-2" aria-label="Previous resume page" disabled={!pdf || page <= 1} onClick={() => setPage((current) => current - 1)}><ChevronLeft size={15} />Previous</button><span className="text-sm text-slate-500">Page {page}{pdf ? ` of ${pdf.numPages}` : ''}</span><button type="button" className="btn-secondary px-3 py-2" aria-label="Next resume page" disabled={!pdf || page >= (pdf?.numPages || 1)} onClick={() => setPage((current) => current + 1)}>Next<ChevronRight size={15} /></button><button type="button" className="btn-secondary px-3 py-2" aria-label="Download resume" disabled={downloadBusy} onClick={() => void download()}><Download size={15} />{downloadBusy ? 'Preparing...' : 'Download'}</button></div></div></div>;
}

type EditForm = { full_name: string; email: string; phone: string; location: string; skills: string; experience_years: string; job_titles: string; previous_companies: string; education: string; certifications: string; keywords: string };
type ResumeFilters = { query: string; role_id: string; skill: string; location: string; min_experience: string; review_required: '' | 'needs_review' | 'reviewed' };

function extractionWarningText(value: string | null) {
  if (!value?.trim()) return null;
  const trimmed = value.trim();
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      const warnings = parsed.filter((item): item is string => typeof item === 'string' && Boolean(item.trim())).map((item) => item.trim());
      return warnings.length ? warnings.join(' · ') : null;
    }
    if (typeof parsed === 'string') return parsed.trim() || null;
  } catch {
    // Older manually-created records contain plain text rather than JSON.
  }
  return trimmed;
}

function ProfileEditor({ candidate, onClose, onSaved }: { candidate: OracleCandidateProfile; onClose: () => void; onSaved: (candidate: OracleCandidateProfile) => void }) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<EditForm>({ full_name: candidate.full_name || '', email: candidate.email || '', phone: candidate.phone || '', location: candidate.location || '', skills: candidate.skills || '', experience_years: candidate.experience_years?.toString() || '', job_titles: candidate.job_titles || '', previous_companies: candidate.previous_companies || '', education: candidate.education || '', certifications: candidate.certifications || '', keywords: candidate.keywords || '' });
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  useDialogKeyboard(true, onClose, dialogRef, closeButtonRef);
  const field = (key: keyof EditForm, label: string, type = 'text') => { const id = `candidate-${key}`; return <label htmlFor={id}><span className="label">{label}</span><input id={id} className="field mt-1" type={type} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} /></label>; };
  async function save(event: FormEvent) { event.preventDefault(); setBusy(true); setError(null); try { const updated = await updateOracleCandidate(candidate.id, { ...form, experience_years: form.experience_years ? Number(form.experience_years) : null }); onSaved({ ...candidate, ...updated }); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to update the candidate profile.'); } finally { setBusy(false); } }
  return <div ref={dialogRef} className="fixed inset-0 z-40 grid place-items-center bg-ink/60 p-4" role="dialog" aria-modal="true" aria-label="Edit candidate profile"><form onSubmit={(event) => void save(event)} className="max-h-[92vh] w-full max-w-3xl overflow-auto rounded-xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between"><div><p className="label">HR review</p><h2 className="mt-1 text-xl font-semibold">Edit candidate profile</h2></div><button ref={closeButtonRef} type="button" className="rounded-md p-2 text-slate-500 hover:bg-slate-100" onClick={onClose} aria-label="Close editor"><X size={18} /></button></div><div className="mt-5 grid gap-4 md:grid-cols-2">{field('full_name', 'Full name')}{field('email', 'Email', 'email')}{field('phone', 'Phone')}{field('location', 'Location')}{field('experience_years', 'Experience years', 'number')}{field('job_titles', 'Job titles')}{field('previous_companies', 'Previous companies')}{field('education', 'Education')}{field('certifications', 'Certifications')}{field('skills', 'Skills')}{field('keywords', 'Keywords')}</div>{error && <div role="alert" className="mt-4 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">{error}</div>}<div className="mt-6 flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn-primary" disabled={busy}><Save size={16} />{busy ? 'Saving...' : 'Save profile'}</button></div></form></div>;
}

export function ResumeDatabasePage({ role }: { role?: AuthProfile['role'] }) {
  const [filters, setFilters] = useState<ResumeFilters>({ query: '', role_id: '', skill: '', location: '', min_experience: '', review_required: '' }); const [items, setItems] = useState<OracleCandidateProfile[]>([]); const [total, setTotal] = useState<number | null>(0); const [hasMore, setHasMore] = useState(false); const [page, setPage] = useState(1); const pageSize = 10; const [busy, setBusy] = useState(false); const [preview, setPreview] = useState<{ resumeId: string; filename: string } | null>(null); const [previewBusy, setPreviewBusy] = useState<string | null>(null); const [editing, setEditing] = useState<OracleCandidateProfile | null>(null); const [message, setMessage] = useState<string | null>(null); const [error, setError] = useState<string | null>(null); const [reprocessBusy, setReprocessBusy] = useState(false); const [roles, setRoles] = useState<Array<{ id: string; title: string; client_name: string | null }>>([]);
  const filtersRef = useRef(filters);
  const searchRequestRef = useRef(0);
  useEffect(() => { filtersRef.current = filters; }, [filters]);
  function toSearchParams(values: ResumeFilters) {
    return {
      query: values.query,
      ...(values.role_id ? { role_id: values.role_id } : {}),
      skill: values.skill,
      ...(values.location ? { location: values.location } : {}),
      min_experience: values.min_experience,
      review_required: values.review_required === '' ? undefined : values.review_required === 'needs_review',
    };
  }
  const loadPage = useCallback(async (nextPage: number, nextFilters = filtersRef.current) => {
    const requestId = ++searchRequestRef.current;
    setBusy(true); setError(null);
    try {
      const result = await searchOracleCandidates({ ...toSearchParams(nextFilters), page: nextPage, page_size: pageSize });
      if (requestId !== searchRequestRef.current) return;
      setItems(result.items); setTotal(result.total); setHasMore(result.has_more ?? (result.total !== null && result.total > nextPage * pageSize)); setPage(nextPage);
    } catch (reason) {
      if (requestId === searchRequestRef.current) setError(reason instanceof Error ? reason.message : 'Unable to search the resume database.');
    } finally {
      if (requestId === searchRequestRef.current) setBusy(false);
    }
  }, []);
  useEffect(() => { void loadPage(1, { query: '', role_id: '', skill: '', location: '', min_experience: '', review_required: '' }); }, [loadPage]);
  useEffect(() => {
    if (!usesOracleApi) return;
    let cancelled = false;
    void fetchOracleRoles().then((result) => {
      if (!cancelled) setRoles(result.roles);
    }).catch(() => {
      if (!cancelled) setRoles([]);
    });
    return () => { cancelled = true; };
  }, []);
  async function search(event?: FormEvent) { event?.preventDefault(); await loadPage(1, filters); }
  async function upload(files: FileList | null) { if (!files?.length) return; setBusy(true); setError(null); setMessage(null); try { const result = await uploadOracleResumes(files); const failures = result.results.filter((item) => item.error); const failedNames = failures.map((item) => String(item.filename || 'unnamed resume')).slice(0, 5); const failureSummary = failures.length ? `, ${failures.length} failed. Failed files: ${failedNames.join(', ')}${failures.length > failedNames.length ? ', and more' : ''}.` : '.'; setMessage(`${result.results.length - failures.length} resume(s) queued${failureSummary}`); await loadPage(1, filtersRef.current); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to upload resumes.'); } finally { setBusy(false); } }
  async function reprocessReviewBatch() { setReprocessBusy(true); setError(null); setMessage(null); try { const result = await reprocessOracleReviewBatch(25); setMessage(`${result.queued} review-required resume(s) queued for reprocessing${result.skipped ? `; ${result.skipped} skipped` : ''}.`); await loadPage(page, filtersRef.current); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to reprocess review-required resumes.'); } finally { setReprocessBusy(false); } }
  async function retryResume(candidate: OracleCandidateProfile) { if (!candidate.resume_id) return; const reprocessReview = candidate.extraction_status === 'complete' && candidate.extraction_review_required; setPreviewBusy(candidate.id); setError(null); try { await (reprocessReview ? retryOracleResume(candidate.resume_id, true) : retryOracleResume(candidate.resume_id)); setItems((current) => current.map((item) => item.id === candidate.id ? { ...item, extraction_status: 'queued', extraction_review_required: false, extraction_warnings: 'Resume reprocessing requested by HR.' } : item)); setMessage(reprocessReview ? 'Resume extraction has been queued for another HR review.' : 'Resume processing has been queued again.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to retry resume processing.'); } finally { setPreviewBusy(null); } }
  function previewResume(candidate: OracleCandidateProfile) { if (!candidate.resume_id || candidate.resume_mime_type !== 'application/pdf') return; setPreviewBusy(candidate.id); setError(null); setPreview({ resumeId: candidate.resume_id, filename: candidate.resume_filename || 'resume.pdf' }); setPreviewBusy(null); }
  async function downloadResume(candidate: OracleCandidateProfile) {
    if (!candidate.resume_id) return;
    const filename = candidate.resume_filename || 'resume';
    setPreviewBusy(candidate.id); setError(null); setMessage(null);
    try {
      const blob = await fetchResumePreview(candidate.resume_id);
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl; anchor.download = filename; anchor.rel = 'noopener';
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setMessage(`${filename} is ready.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to access the resume.'); }
    finally { setPreviewBusy(null); }
  }
  const totalLabel = total === null ? `${items.length}${hasMore ? '+' : ''}` : String(total);
  const showPagination = hasMore || (total !== null && total > pageSize);
  const reviewBatchAction = <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-sm text-slate-600"><span className="font-semibold">Role</span><select className="field w-56" aria-label="Filter by role" value={filters.role_id} onChange={(event) => setFilters({ ...filters, role_id: event.target.value })}><option value="">All roles</option>{roles.map((item) => <option key={item.id} value={item.id}>{item.title}{item.client_name ? ` · ${item.client_name}` : ''}</option>)}</select></label><label className="flex items-center gap-2 text-sm text-slate-600"><span className="font-semibold">Location</span><input className="field w-48" aria-label="Filter by location" placeholder="e.g. Bengaluru" value={filters.location} onChange={(event) => setFilters({ ...filters, location: event.target.value })} /></label></div>{(role === 'admin' || role === 'hr_lead') && <button type="button" className="btn-secondary" aria-label="Reprocess review-required resume batch" disabled={reprocessBusy || busy} onClick={() => void reprocessReviewBatch()}><RefreshCw size={16} />{reprocessBusy ? 'Queueing batch...' : 'Reprocess review batch'}</button>}</div>;
  return <div className="grid min-w-0 gap-6"><section className="glass-panel min-w-0 p-5"><div className="flex min-w-0 flex-col gap-4 md:flex-row md:items-start md:justify-between"><div className="min-w-0"><p className="label">Candidate intelligence</p><h2 className="mt-1 text-xl font-semibold">Smart resume database</h2><p className="mt-1 max-w-2xl text-sm text-slate-500">Search extracted candidate profiles across names, skills, roles, companies, education, and resume text.</p></div><label className="btn-primary shrink-0 cursor-pointer"><Upload size={16} />Upload resumes<input className="hidden" aria-label="Upload PDF or DOCX resumes" type="file" accept=".pdf,.docx" multiple onChange={(event) => void upload(event.target.files)} /></label></div><div className="mt-5 min-w-0 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">{reviewBatchAction}</div><form onSubmit={(event) => void search(event)} className="mt-5 grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1fr)_220px_160px_190px_auto]" aria-label="Search resume database"><label className="relative min-w-0"><span className="sr-only">Search candidates</span><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input className="field min-w-0 pl-9" aria-label="Search name, role, skill, company or keyword" placeholder="Search name, role, skill, company, keyword" value={filters.query} onChange={(event) => setFilters({ ...filters, query: event.target.value })} /></label><label className="min-w-0"><span className="sr-only">Specific skill</span><input className="field min-w-0" aria-label="Filter by specific skill" placeholder="Specific skill" value={filters.skill} onChange={(event) => setFilters({ ...filters, skill: event.target.value })} /></label><label className="min-w-0"><span className="sr-only">Minimum years of experience</span><input className="field min-w-0" aria-label="Minimum years of experience" type="number" min="0" placeholder="Min years" value={filters.min_experience} onChange={(event) => setFilters({ ...filters, min_experience: event.target.value })} /></label><label className="min-w-0"><span className="sr-only">Profile status</span><select className="field min-w-0" aria-label="Filter by profile status" value={filters.review_required} onChange={(event) => setFilters({ ...filters, review_required: event.target.value as ResumeFilters['review_required'] })}><option value="">All profiles</option><option value="needs_review">Needs HR review</option><option value="reviewed">Review complete</option></select></label><button className="btn-secondary min-w-0" aria-label="Search resume database" disabled={busy}><FileSearch size={16} />{busy ? 'Searching...' : 'Search'}</button></form>{(error || message) && <div className={`mt-4 rounded-md px-3 py-2 text-sm ${error ? 'bg-brand-50 text-brand-700' : 'bg-brand-50 text-brand-700'}`} role={error ? 'alert' : 'status'} aria-live="polite">{error || message}</div>}</section><section className="glass-panel min-w-0 overflow-hidden"><div className="border-b border-slate-100 p-5 text-sm font-semibold">{totalLabel} matching candidate{total === 1 ? '' : 's'}{total === null ? ' loaded' : ''}</div><div className="grid min-w-0 gap-3 p-5">{items.map((candidate) => { const warning = extractionWarningText(candidate.extraction_warnings); return <article key={candidate.id} className="min-w-0 rounded-lg border border-slate-100 p-4"><div className="grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,auto)] md:items-start"><div className="min-w-0"><h3 className="font-semibold">{candidate.full_name || 'Name needs review'}</h3><p className="mt-1 break-words text-sm text-slate-500">{candidate.email || 'No email'} · {candidate.phone || 'No phone'} · {candidate.location || 'Location needs review'}</p>{candidate.resume_filename && <p className="mt-1 break-words text-xs text-slate-400">Resume: {candidate.resume_filename}</p>}</div><div className="flex min-w-0 flex-wrap items-center gap-2 md:justify-end"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${candidate.extraction_review_required ? 'bg-brand-100 text-brand-800' : 'bg-brand-50 text-brand-700'}`}>{candidate.extraction_review_required ? 'HR review required' : candidate.extraction_status}</span><button className="btn-secondary px-3 py-1.5 text-xs" aria-label={`Review ${candidate.full_name || 'candidate'} profile`} onClick={() => setEditing(candidate)}><Edit3 size={13} />Review profile</button>{candidate.resume_id && (candidate.extraction_status === 'failed' || candidate.extraction_review_required) && <button className="btn-secondary px-3 py-1.5 text-xs" aria-label={`${candidate.extraction_status === 'failed' ? 'Retry processing' : 'Reprocess extraction'} for ${candidate.full_name || 'candidate'}`} disabled={previewBusy === candidate.id} onClick={() => void retryResume(candidate)}>{previewBusy === candidate.id ? 'Queueing...' : candidate.extraction_status === 'failed' ? 'Retry processing' : 'Reprocess extraction'}</button>}{candidate.resume_id && candidate.resume_mime_type === 'application/pdf' && <button className="btn-secondary px-3 py-1.5 text-xs" aria-label={`Preview PDF for ${candidate.full_name || 'candidate'}`} disabled={previewBusy === candidate.id} onClick={() => previewResume(candidate)}>{previewBusy === candidate.id ? 'Opening...' : 'Preview PDF'}</button>}{candidate.resume_id && candidate.resume_mime_type !== 'application/pdf' && <button className="btn-secondary px-3 py-1.5 text-xs" aria-label={`Download resume for ${candidate.full_name || 'candidate'}`} disabled={previewBusy === candidate.id} onClick={() => void downloadResume(candidate)}><Download size={13} />Download resume</button>}</div></div><div className="mt-3 grid gap-2 text-sm text-slate-600 md:grid-cols-3"><div><span className="label">Experience</span><div>{candidate.experience_years ?? 'Unknown'} years</div></div><div><span className="label">Latest designation</span><div>{candidate.job_titles || 'Needs review'}</div></div><div><span className="label">Skills</span><div className="break-words">{candidate.skills || 'Needs review'}</div></div><div><span className="label">Previous companies</span><div className="break-words">{candidate.previous_companies || 'Needs review'}</div></div><div><span className="label">Education</span><div className="break-words">{candidate.education || 'Needs review'}</div></div><div><span className="label">Certifications</span><div className="break-words">{candidate.certifications || 'Needs review'}</div></div></div>{warning && <p className="mt-3 text-xs text-brand-800">{warning}</p>}</article>; })}{!items.length && <div className="p-8 text-center text-sm text-slate-500">No candidate profiles found. Upload a resume or broaden your search.</div>}</div>{showPagination && <div className="flex min-w-0 items-center justify-between border-t border-slate-100 px-5 py-4"><button className="btn-secondary px-3 py-2" aria-label="Previous candidate page" disabled={busy || page === 1} onClick={() => void loadPage(page - 1)}><ChevronLeft size={15} />Previous</button><span className="text-sm text-slate-500">Page {page}{total !== null ? ` of ${Math.ceil(total / pageSize)}` : ''}</span><button className="btn-secondary px-3 py-2" aria-label="Next candidate page" disabled={busy || !hasMore && (total === null || page >= Math.ceil(total / pageSize))} onClick={() => void loadPage(page + 1)}>Next<ChevronRight size={15} /></button></div>}</section>{editing && <ProfileEditor candidate={editing} onClose={() => setEditing(null)} onSaved={(updated) => { setItems((current) => current.map((item) => item.id === updated.id ? updated : item)); setEditing(null); setMessage('Candidate profile updated.'); }} />}{preview && <PdfPreview resumeId={preview.resumeId} filename={preview.filename} onClose={() => setPreview(null)} />}</div>;
}
