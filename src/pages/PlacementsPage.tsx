import { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, ChevronLeft, ChevronRight, Save } from 'lucide-react';
import { createOraclePlacement, fetchOracleApplications, fetchOraclePlacements, updateOraclePlacement, type OraclePlacement } from '../lib/apiClient';

const statuses = ['Offer extended', 'Offer accepted', 'Joined', 'Placed', 'Replacement required', 'Exited'];
const invoiceStatuses = ['Not invoiced', 'Draft', 'Sent', 'Partially paid', 'Paid', 'Overdue'];
const PLACEMENT_PAGE_SIZE = 50;
type Application = { id: string; candidate_id: string; candidate_name: string | null; role_id: string; role_title: string | null };

function dateValue(value: string | null) { return value ? value.slice(0, 10) : ''; }

export function PlacementsPage() {
  const [placements, setPlacements] = useState<OraclePlacement[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [selected, setSelected] = useState<OraclePlacement | null>(null);
  const [applicationId, setApplicationId] = useState('');
  const [status, setStatus] = useState('Offer extended');
  const [invoiceStatus, setInvoiceStatus] = useState('Not invoiced');
  const [form, setForm] = useState({ offer_date: '', joining_date: '', placement_date: '', replacement_until: '', salary: '', fee_amount: '', invoice_number: '', invoice_date: '', payment_due_date: '', payment_received_date: '', payment_amount: '', notes: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPlacements, setTotalPlacements] = useState(0);
  const [pageLoading, setPageLoading] = useState(false);
  const applicationMap = useMemo(() => new Map(applications.map((item) => [item.id, item])), [applications]);

  async function load(nextPage = 1) {
    setError(null);
    setPageLoading(true);
    const [placementResult, applicationResult] = await Promise.allSettled([fetchOraclePlacements({ page: nextPage, page_size: PLACEMENT_PAGE_SIZE }), fetchOracleApplications()]);
    const failures: string[] = [];
    if (placementResult.status === 'fulfilled') { setPlacements(placementResult.value.placements); setTotalPlacements(placementResult.value.total ?? placementResult.value.placements.length); setPage(placementResult.value.page ?? nextPage); }
    else failures.push(placementResult.reason instanceof Error ? placementResult.reason.message : 'Unable to load placement records.');
    if (applicationResult.status === 'fulfilled') setApplications(applicationResult.value.applications as unknown as Application[]);
    else failures.push(applicationResult.reason instanceof Error ? applicationResult.reason.message : 'Unable to load applications.');
    if (failures.length) setError(failures.join(' '));
    setPageLoading(false);
  }
  useEffect(() => { void load(); }, []);

  function selectPlacement(placement: OraclePlacement) {
    setSelected(placement); setStatus(placement.status); setInvoiceStatus(placement.invoice_status);
    setForm({ offer_date: dateValue(placement.offer_date), joining_date: dateValue(placement.joining_date), placement_date: dateValue(placement.placement_date), replacement_until: dateValue(placement.replacement_until), salary: placement.salary?.toString() || '', fee_amount: placement.fee_amount?.toString() || '', invoice_number: placement.invoice_number || '', invoice_date: dateValue(placement.invoice_date), payment_due_date: dateValue(placement.payment_due_date), payment_received_date: dateValue(placement.payment_received_date), payment_amount: placement.payment_amount?.toString() || '', notes: placement.notes || '' });
  }
  async function create() {
    const application = applicationMap.get(applicationId); if (!application) return setError('Select an application first.');
    setBusy(true); setError(null); setMessage(null);
    try { await createOraclePlacement({ candidate_id: application.candidate_id, role_id: application.role_id, status }); setApplicationId(''); setMessage('Placement record created.'); await load(page); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to create placement.'); } finally { setBusy(false); }
  }
  async function save() {
    if (!selected) return; setBusy(true); setError(null); setMessage(null);
    try { const result = await updateOraclePlacement(selected.id, { ...form, status, invoice_status: invoiceStatus, salary: form.salary ? Number(form.salary) : null, fee_amount: form.fee_amount ? Number(form.fee_amount) : null, payment_amount: form.payment_amount ? Number(form.payment_amount) : null }); setPlacements((current) => current.map((item) => item.id === selected.id ? result.placement : item)); setSelected(result.placement); setMessage('Placement record updated.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to update placement.'); } finally { setBusy(false); }
  }
  const field = (key: keyof typeof form, label: string, type = 'text') => <label><span className="label">{label}</span><input className="field mt-1" type={type} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} /></label>;
  return <div className="grid gap-6"><section className="glass-panel p-5"><div className="flex items-center gap-3"><BriefcaseBusiness className="text-brand-600" size={20} /><div><h2 className="text-lg font-semibold">Offers and placements</h2><p className="mt-1 text-sm text-slate-500">Track offers, joining, placement, replacements, invoices and payments.</p></div></div>{(error || message) && <div role={error ? 'alert' : 'status'} className={`mt-4 rounded-md px-3 py-2 text-sm ${error ? 'bg-brand-50 text-brand-700' : 'bg-brand-50 text-brand-700'}`}>{error || message}</div>}<div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_13rem_auto]"><label className="min-w-0"><span className="label">Application</span><select aria-label="Application for new placement" className="field mt-1" value={applicationId} onChange={(event) => setApplicationId(event.target.value)}><option value="">Create from an application...</option>{applications.map((item) => <option key={item.id} value={item.id}>{item.candidate_name || 'Candidate needs review'} — {item.role_title || 'Role'}</option>)}</select></label><label className="min-w-0"><span className="label">Starting status</span><select aria-label="Status for new placement" className="field mt-1" value={status} onChange={(event) => setStatus(event.target.value)}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label><button aria-label="Create placement record" className="btn-primary self-end" disabled={busy || !applicationId} onClick={() => void create()}><BriefcaseBusiness size={15} />Create record</button></div></section><section className="grid gap-6 xl:grid-cols-[1fr_460px]"><div className="glass-panel overflow-hidden"><div className="border-b border-slate-100 p-5 font-semibold">Placement records ({totalPlacements})</div><div className="divide-y divide-slate-50">{placements.map((placement) => { const application = applications.find((item) => item.candidate_id === placement.candidate_id && item.role_id === placement.role_id); return <button key={placement.id} className={`block w-full p-4 text-left hover:bg-slate-50 ${selected?.id === placement.id ? 'bg-brand-50' : ''}`} onClick={() => selectPlacement(placement)}><div className="flex items-start justify-between gap-3"><div><div className="font-semibold">{application?.candidate_name || 'Candidate'}</div><div className="mt-1 text-xs text-slate-500">{application?.role_title || 'Role'} · {placement.invoice_status}</div></div><span className="rounded-full bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">{placement.status}</span></div></button>; })}{!placements.length && <div className="p-8 text-center text-sm text-slate-500">No placement records yet.</div>}{pageLoading && <div className="p-6 text-center text-sm text-slate-500">Loading placements...</div>}</div>{totalPlacements > PLACEMENT_PAGE_SIZE && <div className="flex items-center justify-between border-t border-slate-100 p-4"><button className="btn-secondary px-3 py-2" aria-label="Previous placement page" disabled={pageLoading || page === 1} onClick={() => void load(page - 1)}><ChevronLeft size={15} />Previous</button><span className="text-sm text-slate-500">Page {page} of {Math.ceil(totalPlacements / PLACEMENT_PAGE_SIZE)}</span><button className="btn-secondary px-3 py-2" aria-label="Next placement page" disabled={pageLoading || page >= Math.ceil(totalPlacements / PLACEMENT_PAGE_SIZE)} onClick={() => void load(page + 1)}>Next<ChevronRight size={15} /></button></div>}</div><div className="glass-panel p-5">{selected ? <><h3 className="font-semibold">Update placement</h3><div className="mt-4 grid gap-4 sm:grid-cols-2">{field('offer_date', 'Offer date', 'date')}{field('joining_date', 'Joining date', 'date')}{field('placement_date', 'Placement date', 'date')}{field('replacement_until', 'Replacement until', 'date')}{field('salary', 'Salary', 'number')}{field('fee_amount', 'Fee amount', 'number')}{field('invoice_number', 'Invoice number')}{field('invoice_date', 'Invoice date', 'date')}{field('payment_due_date', 'Payment due date', 'date')}{field('payment_received_date', 'Payment received', 'date')}{field('payment_amount', 'Payment amount', 'number')}</div><label className="mt-4 block"><span className="label">Status</span><select className="field mt-1" value={status} onChange={(event) => setStatus(event.target.value)}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label><label className="mt-4 block"><span className="label">Invoice status</span><select className="field mt-1" value={invoiceStatus} onChange={(event) => setInvoiceStatus(event.target.value)}>{invoiceStatuses.map((item) => <option key={item}>{item}</option>)}</select></label><label className="mt-4 block"><span className="label">Notes</span><textarea className="field mt-1 min-h-24" value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} /></label><button aria-label="Save placement changes" className="btn-primary mt-5" disabled={busy} onClick={() => void save()}><Save size={15} />{busy ? 'Saving...' : 'Save changes'}</button></> : <div className="p-8 text-center text-sm text-slate-500">Select a placement record to update its lifecycle.</div>}</div></section></div>;
}
