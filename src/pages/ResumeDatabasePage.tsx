import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, FileSearch, Search, Upload, X } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { fetchResumePreview, searchOracleCandidates, uploadOracleResumes, type OracleCandidateProfile } from '../lib/apiClient';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

function PdfPreview({ blob, filename, onClose }: { blob: Blob; filename: string; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pdf, setPdf] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setPdf(null); setPage(1); setError(null);
    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    void blob.arrayBuffer().then((data) => {
      loadingTask = pdfjsLib.getDocument({ data });
      return loadingTask.promise;
    }).then((document) => {
      if (cancelled) { void loadingTask?.destroy(); return; }
      setPdf(document);
    }).catch(() => setError('Unable to render this PDF preview.'));
    return () => { cancelled = true; void loadingTask?.destroy(); };
  }, [blob]);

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

  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4" role="dialog" aria-modal="true" aria-label="Resume preview"><div className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-semibold">Resume preview</h2><p className="mt-1 text-xs text-slate-500">{filename}</p></div><button className="rounded-md p-2 text-slate-500 hover:bg-slate-100" onClick={onClose} aria-label="Close preview"><X size={18} /></button></div><div className="min-h-0 flex-1 overflow-auto bg-slate-100 p-4"><div className="mx-auto w-fit bg-white shadow-soft">{error ? <div className="p-12 text-sm text-brand-700">{error}</div> : <canvas ref={canvasRef} aria-label={`Page ${page} of ${pdf?.numPages || 1}`} />}</div></div><div className="flex items-center justify-center gap-4 border-t border-slate-100 px-5 py-3"><button className="btn-secondary px-3 py-2" disabled={!pdf || page <= 1} onClick={() => setPage((current) => current - 1)}><ChevronLeft size={15} />Previous</button><span className="text-sm text-slate-500">Page {page}{pdf ? ` of ${pdf.numPages}` : ''}</span><button className="btn-secondary px-3 py-2" disabled={!pdf || page >= (pdf?.numPages || 1)} onClick={() => setPage((current) => current + 1)}>Next<ChevronRight size={15} /></button></div></div></div>;
}

export function ResumeDatabasePage() {
  const [filters, setFilters] = useState({ query: '', skill: '', min_experience: '' });
  const [items, setItems] = useState<OracleCandidateProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ blob: Blob; filename: string } | null>(null);
  const [previewBusy, setPreviewBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search(event?: FormEvent) {
    event?.preventDefault(); setBusy(true); setError(null);
    try { const result = await searchOracleCandidates(filters); setItems(result.items); setTotal(result.total); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to search the resume database.'); } finally { setBusy(false); }
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setError(null); setMessage(null);
    try { const result = await uploadOracleResumes(files); const failures = result.results.filter((item) => item.error); setMessage(`${result.results.length - failures.length} resume(s) queued${failures.length ? `, ${failures.length} failed` : ''}.`); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to upload resumes.'); } finally { setBusy(false); }
  }

  async function previewResume(candidate: OracleCandidateProfile) {
    if (!candidate.resume_id || candidate.resume_mime_type !== 'application/pdf') return;
    setPreviewBusy(candidate.id); setError(null);
    try { setPreview({ blob: await fetchResumePreview(candidate.resume_id), filename: candidate.resume_filename || 'resume.pdf' }); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load the resume preview.'); } finally { setPreviewBusy(null); }
  }

  return <div className="grid gap-6"><section className="glass-panel p-5"><div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"><div><h2 className="text-lg font-semibold">Smart resume database</h2><p className="mt-1 text-sm text-slate-500">Search extracted candidate profiles across names, skills, roles, companies, education, and resume text.</p></div><label className="btn-primary cursor-pointer"><Upload size={16} />Upload resumes<input className="hidden" type="file" accept=".pdf,.docx" multiple onChange={(event) => void upload(event.target.files)} /></label></div><form onSubmit={(event) => void search(event)} className="mt-5 grid gap-3 md:grid-cols-[1fr_220px_160px_auto]"><label className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input className="field pl-9" placeholder="Search name, role, skill, company, keyword" value={filters.query} onChange={(event) => setFilters({ ...filters, query: event.target.value })} /></label><input className="field" placeholder="Specific skill" value={filters.skill} onChange={(event) => setFilters({ ...filters, skill: event.target.value })} /><input className="field" type="number" min="0" placeholder="Min years" value={filters.min_experience} onChange={(event) => setFilters({ ...filters, min_experience: event.target.value })} /><button className="btn-secondary" disabled={busy}><FileSearch size={16} />{busy ? 'Searching...' : 'Search'}</button></form>{(error || message) && <div className={`mt-4 rounded-md px-3 py-2 text-sm ${error ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>{error || message}</div>}</section><section className="glass-panel overflow-hidden"><div className="border-b border-slate-100 p-5 text-sm font-semibold">{total} matching candidate{total === 1 ? '' : 's'}</div><div className="grid gap-3 p-5">{items.map((candidate) => <article key={candidate.id} className="rounded-lg border border-slate-100 p-4"><div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between"><div><h3 className="font-semibold">{candidate.full_name || 'Name needs review'}</h3><p className="mt-1 text-sm text-slate-500">{candidate.email || 'No email'} · {candidate.phone || 'No phone'} · {candidate.location || 'Location needs review'}</p></div><div className="flex items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${candidate.extraction_review_required ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{candidate.extraction_review_required ? 'HR review required' : candidate.extraction_status}</span>{candidate.resume_id && candidate.resume_mime_type === 'application/pdf' && <button className="btn-secondary px-3 py-1.5 text-xs" disabled={previewBusy === candidate.id} onClick={() => void previewResume(candidate)}>{previewBusy === candidate.id ? 'Opening...' : 'Preview PDF'}</button>}</div></div><div className="mt-3 grid gap-2 text-sm text-slate-600 md:grid-cols-3"><div><span className="label">Experience</span><div>{candidate.experience_years ?? 'Unknown'} years</div></div><div><span className="label">Roles</span><div>{candidate.job_titles || 'Needs review'}</div></div><div><span className="label">Skills</span><div>{candidate.skills || 'Needs review'}</div></div></div>{candidate.extraction_warnings && <p className="mt-3 text-xs text-amber-700">{candidate.extraction_warnings}</p>}</article>)}{!items.length && <div className="p-8 text-center text-sm text-slate-500">Search the Oracle resume database to see candidate profiles.</div>}</div></section>{preview && <PdfPreview blob={preview.blob} filename={preview.filename} onClose={() => setPreview(null)} />}</div>;
}
