import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BriefcaseBusiness, CheckCircle2, Upload } from 'lucide-react';
import { fetchCareerRoles, submitCareerApplication, uploadResume } from '../lib/apiClient';

type CareerRole = Awaited<ReturnType<typeof fetchCareerRoles>>['roles'][number];

export function CareersPage() {
  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [form, setForm] = useState({ role_id: '', candidate_name: '', candidate_email: '', candidate_phone: '' });
  const [resume, setResume] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void fetchCareerRoles().then((data) => {
      setRoles(data.roles);
      setForm((current) => ({ ...current, role_id: current.role_id || data.roles[0]?.id || '' }));
    }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Unable to load open roles.'));
  }, []);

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
      <div className="bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 px-6 py-12 text-white"><div className="mx-auto max-w-6xl"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/65">Careers</p><h1 className="mt-3 text-4xl font-semibold lowercase">truhyre</h1><p className="mt-3 max-w-xl text-white/80">Find your next opportunity with our growing recruitment network.</p></div></div>
      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[1fr_420px]">
        <section><h2 className="text-2xl font-semibold">Open roles</h2><div className="mt-5 grid gap-4">{roles.length ? roles.map((role) => <article key={role.id} className="glass-panel p-5"><div className="flex items-start gap-3"><div className="rounded-md bg-brand-50 p-2 text-brand-600"><BriefcaseBusiness size={18} /></div><div><h3 className="font-semibold">{role.job_title}</h3><p className="mt-1 text-sm text-slate-500">{role.client_name} · {role.job_location || 'Location flexible'} · {role.openings} opening{role.openings === 1 ? '' : 's'}</p>{role.required_skills && <p className="mt-3 text-sm text-slate-600"><span className="font-semibold">Skills:</span> {role.required_skills}</p>}{role.qualifications && <p className="mt-1 text-sm text-slate-600"><span className="font-semibold">Qualifications:</span> {role.qualifications}</p>}<p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{role.job_description || role.experience_required || 'Apply to learn more about this opportunity.'}</p></div></div></article>) : <div className="glass-panel p-8 text-sm text-slate-500">There are no open roles at the moment. Please check back soon.</div>}</div></section>
        <section className="glass-panel p-6"><h2 className="text-xl font-semibold">Apply now</h2><p className="mt-1 text-sm text-slate-500">Submit your details and resume for review.</p><form onSubmit={submit} className="mt-5 grid gap-4">
          <label><span className="label">Role</span><select className="field mt-1" value={form.role_id} onChange={(event) => setForm({ ...form, role_id: event.target.value })} required><option value="">Select a role</option>{roles.map((role) => <option key={role.id} value={role.id}>{role.job_title} — {role.client_name}</option>)}</select></label>
          <label><span className="label">Full name</span><input className="field mt-1" value={form.candidate_name} onChange={(event) => setForm({ ...form, candidate_name: event.target.value })} required /></label>
          <label><span className="label">Email</span><input className="field mt-1" type="email" value={form.candidate_email} onChange={(event) => setForm({ ...form, candidate_email: event.target.value })} required /></label>
          <label><span className="label">Phone</span><input className="field mt-1" value={form.candidate_phone} onChange={(event) => setForm({ ...form, candidate_phone: event.target.value })} required /></label>
          <label><span className="label">Resume</span><input ref={resumeInputRef} className="field mt-1" type="file" accept=".pdf,.docx" onChange={(event) => setResume(event.target.files?.[0] || null)} required /></label>
          {error && <div className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}{message && <div className="flex gap-2 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700"><CheckCircle2 size={17} />{message}</div>}
          <button className="btn-primary" disabled={busy || !roles.length}><Upload size={16} />{busy ? 'Submitting...' : 'Submit application'}</button>
        </form></section>
      </main>
    </div>
  );
}
