import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { BriefcaseBusiness, CheckCircle2, Search, Upload } from 'lucide-react';
import { fetchCareerRoles, submitCareerApplication, uploadResume } from '../lib/apiClient';

type CareerRole = Awaited<ReturnType<typeof fetchCareerRoles>>['roles'][number];

export function CareersPage() {
  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [form, setForm] = useState({ role_id: '', candidate_name: '', candidate_email: '', candidate_phone: '' });
  const [resume, setResume] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('All locations');
  const [rolesRetryNonce, setRolesRetryNonce] = useState(0);
  const resumeInputRef = useRef<HTMLInputElement>(null);

  const locations = useMemo(() => ['All locations', ...Array.from(new Set(roles.map((role) => role.job_location).filter(Boolean) as string[])).sort()], [roles]);
  const visibleRoles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return roles.filter((role) => {
      const searchable = [role.job_title, role.job_location, role.required_skills, role.qualifications, role.job_description].filter(Boolean).join(' ').toLowerCase();
      return (!normalizedQuery || searchable.includes(normalizedQuery)) && (location === 'All locations' || role.job_location === location);
    });
  }, [location, query, roles]);

  useEffect(() => {
    setError(null);
    void fetchCareerRoles().then((data) => {
      setRoles(data.roles);
      setForm((current) => ({ ...current, role_id: current.role_id || data.roles[0]?.id || '' }));
    }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Unable to load open roles.'));
  }, [rolesRetryNonce]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!resume) { setError('Please attach your resume.'); return; }
    setBusy(true); setError(null); setMessage(null);
    try {
      const uploaded = await uploadResume(resume);
      if (!uploaded.url) throw new Error('Resume upload did not return a resume link.');
      const application = { ...form, resume_url: uploaded.url, application_token: uploaded.application_token, ...(uploaded.candidate_id ? { candidate_id: uploaded.candidate_id } : {}) };
      await submitCareerApplication(application);
      setMessage('Application received. Thank you — the recruitment team will review it shortly.');
      setForm({ role_id: roles[0]?.id || '', candidate_name: '', candidate_email: '', candidate_phone: '' });
      setResume(null);
      if (resumeInputRef.current) resumeInputRef.current.value = '';
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to submit application.'); } finally { setBusy(false); }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <a href="#career-application" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg">Skip to application</a>
      <div className="bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 px-6 py-12 text-white"><div className="mx-auto max-w-6xl"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/65">Careers</p><h1 id="careers-heading" className="mt-3 text-4xl font-semibold lowercase">truhyre</h1><p className="mt-3 max-w-xl text-white/80">Find your next opportunity with our growing recruitment network.</p></div></div>
      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[1fr_420px]" aria-labelledby="careers-heading">
        <section>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="text-2xl font-semibold">Open roles</h2><p className="mt-1 text-sm text-slate-600">{visibleRoles.length} of {roles.length} role{roles.length === 1 ? '' : 's'} available</p></div><div className="flex gap-2 text-sm"><label className="relative flex-1 sm:w-64"><Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><span className="sr-only">Search roles</span><input aria-label="Search roles" className="field pl-9" placeholder="Search title or skill" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label><span className="sr-only">Filter by location</span><select aria-label="Filter roles by location" className="field sm:w-44" value={location} onChange={(event) => setLocation(event.target.value)}>{locations.map((item) => <option key={item}>{item}</option>)}</select></label></div></div>
          <div className="mt-5 grid gap-4">{visibleRoles.length ? visibleRoles.map((role) => <article key={role.id} className="glass-panel p-5 transition hover:-translate-y-0.5 hover:shadow-lift"><div className="flex items-start gap-3"><div className="rounded-xl bg-gradient-to-br from-brand-50 to-brand-100 p-2 text-brand-600"><BriefcaseBusiness size={18} /></div><div className="min-w-0 flex-1"><h3 className="font-semibold text-ink">{role.job_title}</h3><p className="mt-1 text-sm text-slate-600">{role.client_name} · {role.job_location || 'Location flexible'} · {role.openings} opening{role.openings === 1 ? '' : 's'}</p>{role.required_skills && <p className="mt-3 text-sm text-slate-600"><span className="font-semibold text-brand-700">Skills:</span> {role.required_skills}</p>}{role.qualifications && <p className="mt-1 text-sm text-slate-600"><span className="font-semibold text-brand-700">Qualifications:</span> {role.qualifications}</p>}<details className="mt-3 group"><summary className="cursor-pointer text-sm font-semibold text-brand-600 marker:text-brand-500">View role details</summary><p className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap text-sm leading-6 text-slate-600">{role.job_description || role.experience_required || 'Apply to learn more about this opportunity.'}</p></details></div></div></article>) : <div className="glass-panel p-8 text-sm text-slate-600"><p>{roles.length ? 'No roles match your search. Try another title, skill, or location.' : error ? 'Open roles are temporarily unavailable. Please try again.' : 'There are no open roles at the moment. Please check back soon.'}</p>{error && <button type="button" className="btn-secondary mt-4" aria-label="Retry loading open roles" onClick={() => setRolesRetryNonce((current) => current + 1)}>Retry loading roles</button>}</div>}</div>
        </section>
        <section id="career-application" tabIndex={-1} className="glass-panel self-start p-6 outline-none focus:ring-4 focus:ring-brand-100 lg:sticky lg:top-6"><h2 className="text-xl font-semibold">Apply now</h2><p className="mt-1 text-sm text-slate-600">Submit your details and resume for review.</p><form onSubmit={submit} className="mt-5 grid gap-4">
          <label><span className="label">Role</span><select className="field mt-1" value={form.role_id} onChange={(event) => setForm({ ...form, role_id: event.target.value })} required><option value="">Select a role</option>{roles.map((role) => <option key={role.id} value={role.id}>{role.job_title} — {role.client_name}</option>)}</select></label>
          <label><span className="label">Full name</span><input className="field mt-1" value={form.candidate_name} onChange={(event) => setForm({ ...form, candidate_name: event.target.value })} required /></label>
          <label><span className="label">Email</span><input className="field mt-1" type="email" value={form.candidate_email} onChange={(event) => setForm({ ...form, candidate_email: event.target.value })} required /></label>
          <label><span className="label">Phone</span><input className="field mt-1" value={form.candidate_phone} onChange={(event) => setForm({ ...form, candidate_phone: event.target.value })} required /></label>
          <label><span className="label">Resume</span><input ref={resumeInputRef} className="field mt-1" type="file" accept=".pdf,.docx" onChange={(event) => setResume(event.target.files?.[0] || null)} required /></label>
          {error && <div role="alert" className="rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">{error}</div>}{message && <div role="status" className="flex gap-2 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700"><CheckCircle2 size={17} />{message}</div>}
          <button type="submit" className="btn-primary" disabled={busy || !roles.length}><Upload size={16} />{busy ? 'Submitting...' : 'Submit application'}</button>
        </form></section>
      </main>
    </div>
  );
}
