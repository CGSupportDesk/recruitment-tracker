import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, FileText, Save, UploadCloud } from 'lucide-react';
import { candidateStatuses, roleStatuses, toDateInputValue } from '../lib/domain';
import type {
  CandidateSubmission,
  CandidateStatus,
  Client,
  ClientStatus,
  Role,
  RolePriority,
  RoleStatus,
} from '../types/recruitment';

const clientStatuses: ClientStatus[] = ['Active', 'Inactive', 'On Hold'];
const priorities: RolePriority[] = ['Low', 'Medium', 'High', 'Urgent'];

interface ClientFormProps {
  client?: Client | null;
  onSubmit: (payload: Omit<Client, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  onDone: () => void;
}

export function ClientForm({ client, onSubmit, onDone }: ClientFormProps) {
  const [form, setForm] = useState({
    client_name: '',
    onboarding_date: toDateInputValue(),
    contact_person: '',
    contact_email: '',
    contact_phone: '',
    client_status: 'Active' as ClientStatus,
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (client) {
      setForm({
        client_name: client.client_name,
        onboarding_date: toDateInputValue(client.onboarding_date),
        contact_person: client.contact_person ?? '',
        contact_email: client.contact_email ?? '',
        contact_phone: client.contact_phone ?? '',
        client_status: client.client_status,
        notes: client.notes ?? '',
      });
    }
  }, [client]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        ...form,
        contact_person: form.contact_person || null,
        contact_email: form.contact_email || null,
        contact_phone: form.contact_phone || null,
        notes: form.notes || null,
      });
      onDone();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save client.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      {error && <p role="alert" className="rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        <label>
          <span className="label">Client name</span>
          <input required className="field mt-1" value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} />
        </label>
        <label>
          <span className="label">Onboarding date</span>
          <input
            required
            type="date"
            className="field mt-1"
            value={form.onboarding_date}
            onChange={(e) => setForm({ ...form, onboarding_date: e.target.value })}
          />
        </label>
        <label>
          <span className="label">Contact person</span>
          <input className="field mt-1" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} />
        </label>
        <label>
          <span className="label">Contact email</span>
          <input type="email" className="field mt-1" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
        </label>
        <label>
          <span className="label">Contact phone</span>
          <input className="field mt-1" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
        </label>
        <label>
          <span className="label">Status</span>
          <select
            className="field mt-1"
            value={form.client_status}
            onChange={(e) => setForm({ ...form, client_status: e.target.value as ClientStatus })}
          >
            {clientStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        <span className="label">Notes</span>
        <textarea className="field mt-1 min-h-24" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </label>
      <div className="flex justify-end gap-3">
        <button type="button" className="btn-outline" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          <Save size={16} />
          Save client
        </button>
      </div>
    </form>
  );
}

interface RoleFormProps {
  clients: Client[];
  role?: Role | null;
  defaultClientId?: string;
  onSubmit: (payload: Omit<Role, 'id' | 'completion_date' | 'created_at' | 'updated_at'>) => Promise<void>;
  onDone: () => void;
}

export function RoleForm({ clients, role, defaultClientId, onSubmit, onDone }: RoleFormProps) {
  const [form, setForm] = useState({
    client_id: defaultClientId || clients[0]?.id || '',
    job_title: '',
    role_received_date: toDateInputValue(),
    budget: '',
    openings: 1,
    experience_required: '',
    required_skills: '',
    job_location: '',
    qualifications: '',
    priority: 'Medium' as RolePriority,
    role_status: 'Open' as RoleStatus,
    job_description: '',
    internal_notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (role) {
      setForm({
        client_id: role.client_id,
        job_title: role.job_title,
        role_received_date: toDateInputValue(role.role_received_date),
        budget: role.budget ?? '',
        openings: role.openings,
        experience_required: role.experience_required ?? '',
        required_skills: role.required_skills ?? '',
        job_location: role.job_location ?? '',
        qualifications: role.qualifications ?? '',
        priority: role.priority,
        role_status: role.role_status,
        job_description: role.job_description ?? '',
        internal_notes: role.internal_notes ?? '',
      });
    } else {
      setForm((current) => ({ ...current, client_id: defaultClientId || clients[0]?.id || '' }));
    }
  }, [clients, defaultClientId, role]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        ...form,
        openings: Number(form.openings) || 1,
        budget: form.budget || null,
        experience_required: form.experience_required || null,
        required_skills: form.required_skills || null,
        job_location: form.job_location || null,
        qualifications: form.qualifications || null,
        job_description: form.job_description || null,
        internal_notes: form.internal_notes || null,
      });
      onDone();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save role.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      {error && <p role="alert" className="rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        <label>
          <span className="label">Client</span>
          <select required className="field mt-1" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
            <option value="" disabled>
              Select client
            </option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.client_name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Job title</span>
          <input required className="field mt-1" value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} />
        </label>
        <label>
          <span className="label">Received date</span>
          <input
            required
            type="date"
            className="field mt-1"
            value={form.role_received_date}
            onChange={(e) => setForm({ ...form, role_received_date: e.target.value })}
          />
        </label>
        <label>
          <span className="label">Budget</span>
          <input className="field mt-1" placeholder="12 LPA" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
        </label>
        <label>
          <span className="label">Openings</span>
          <input
            type="number"
            min={1}
            className="field mt-1"
            value={form.openings}
            onChange={(e) => setForm({ ...form, openings: Number(e.target.value) })}
          />
        </label>
        <label>
          <span className="label">Experience</span>
          <input className="field mt-1" value={form.experience_required} onChange={(e) => setForm({ ...form, experience_required: e.target.value })} />
        </label>
        <label>
          <span className="label">Location</span>
          <input className="field mt-1" value={form.job_location} onChange={(e) => setForm({ ...form, job_location: e.target.value })} />
        </label>
        <label>
          <span className="label">Required skills</span>
          <input className="field mt-1" placeholder="Python, SQL, React" value={form.required_skills} onChange={(e) => setForm({ ...form, required_skills: e.target.value })} />
        </label>
        <label>
          <span className="label">Qualifications</span>
          <input className="field mt-1" placeholder="B.Tech, AWS certification" value={form.qualifications} onChange={(e) => setForm({ ...form, qualifications: e.target.value })} />
        </label>
        <label>
          <span className="label">Priority</span>
          <select className="field mt-1" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as RolePriority })}>
            {priorities.map((priority) => (
              <option key={priority}>{priority}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Status</span>
          <select className="field mt-1" value={form.role_status} onChange={(e) => setForm({ ...form, role_status: e.target.value as RoleStatus })}>
            {roleStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        <span className="label">Job description</span>
        <textarea className="field mt-1 min-h-24" value={form.job_description} onChange={(e) => setForm({ ...form, job_description: e.target.value })} />
      </label>
      <label>
        <span className="label">Internal notes</span>
        <textarea className="field mt-1 min-h-20" value={form.internal_notes} onChange={(e) => setForm({ ...form, internal_notes: e.target.value })} />
      </label>
      <div className="flex justify-end gap-3">
        <button type="button" className="btn-outline" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving || !clients.length}>
          <Save size={16} />
          Save role
        </button>
      </div>
    </form>
  );
}

interface CandidateFormProps {
  candidate?: CandidateSubmission | null;
  onSubmit: (payload: Omit<CandidateSubmission, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  onSubmitWithResume?: (payload: { role_id: string; file: File; candidate_name?: string; candidate_email?: string; candidate_phone?: string; status?: string; interview_comments?: string; date_shared?: string }) => Promise<void>;
  onDone: () => void;
  roleId: string;
}

export function CandidateForm({ candidate, onSubmit, onSubmitWithResume, onDone, roleId }: CandidateFormProps) {
  const [form, setForm] = useState({
    candidate_name: candidate?.candidate_name ?? '',
    date_shared: candidate?.date_shared ? toDateInputValue(candidate.date_shared) : toDateInputValue(),
    status: (candidate?.status ?? 'Pending') as CandidateStatus,
    remarks: candidate?.remarks ?? '',
    candidate_email: candidate?.candidate_email ?? '',
    candidate_phone: candidate?.candidate_phone ?? '',
  });
  const [resume, setResume] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function selectResume(file?: File) {
    if (!file) return;
    const validExtension = /\.(pdf|docx)$/i.test(file.name);
    if (!validExtension) {
      setResume(null);
      setError('Please choose a PDF or DOCX resume.');
      return;
    }
    setError(null);
    setResume(file);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (!candidate && onSubmitWithResume) {
        if (!resume) { setError('Upload a PDF or DOCX resume to create the candidate profile.'); return; }
        await onSubmitWithResume({ role_id: roleId, file: resume, candidate_name: form.candidate_name.trim() || undefined, candidate_email: form.candidate_email.trim() || undefined, candidate_phone: form.candidate_phone.trim() || undefined, status: form.status, interview_comments: form.remarks.trim() || undefined, date_shared: form.date_shared });
      } else {
        await onSubmit({ role_id: roleId, ...form, remarks: form.remarks || null });
      }
      onDone();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save candidate.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      {error && <p role="alert" className="rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">{error}</p>}
      {!candidate && <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4" aria-label="Candidate intake steps">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink"><UploadCloud size={17} className="text-brand-600" />Add a resume-backed profile</div>
        <p className="mt-1 text-xs leading-5 text-slate-600">Upload the resume first. We’ll create the profile automatically and keep it searchable for future roles. You can review the extracted details later.</p>
      </div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="label">Candidate name <span className="font-normal normal-case text-slate-400">(optional)</span></span><input aria-label="Candidate name" className="field mt-1" placeholder="Extract from resume if blank" value={form.candidate_name} onChange={(e) => setForm({ ...form, candidate_name: e.target.value })} /></label>
        <label><span className="label">Email <span className="font-normal normal-case text-slate-400">(optional)</span></span><input type="email" className="field mt-1" placeholder="candidate@example.com" value={form.candidate_email} onChange={(e) => setForm({ ...form, candidate_email: e.target.value })} /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="label">Phone <span className="font-normal normal-case text-slate-400">(optional)</span></span><input className="field mt-1" placeholder="Contact number" value={form.candidate_phone} onChange={(e) => setForm({ ...form, candidate_phone: e.target.value })} /></label>
        {!candidate ? <label className="flex min-h-[112px] cursor-pointer flex-col justify-center rounded-xl border border-dashed border-brand-200 bg-white px-4 py-3 transition hover:border-brand-400 hover:bg-brand-50/40" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); selectResume(event.dataTransfer.files?.[0]); }}>
          <span className="flex items-center gap-2 text-sm font-semibold text-ink"><FileText size={16} className="text-brand-600" />Resume <span className="font-normal text-slate-400">(PDF or DOCX, required)</span></span>
          <input required type="file" accept="application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx" aria-label="Resume file" aria-describedby="resume-help" className="sr-only" onChange={(e) => selectResume(e.target.files?.[0])} />
          {resume ? <span className="mt-2 flex items-center gap-1.5 text-xs font-medium text-brand-700"><CheckCircle2 size={14} />{resume.name}</span> : <span id="resume-help" className="mt-2 text-xs text-slate-500">Click to browse or drag a file here</span>}
        </label> : <div />}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="label">Added to role on</span>
          <input required type="date" className="field mt-1" value={form.date_shared} onChange={(e) => setForm({ ...form, date_shared: e.target.value })} />
        </label>
        <label>
          <span className="label">Initial status</span>
          <select className="field mt-1" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CandidateStatus })}>
            {candidateStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        <span className="label">Notes <span className="font-normal normal-case text-slate-400">(optional)</span></span>
        <textarea className="field mt-1 min-h-20" placeholder="Add sourcing or screening notes" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
      </label>
      <div className="flex justify-end gap-3">
        <button type="button" className="btn-outline" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          <Save size={16} />
          {saving ? 'Adding...' : candidate ? 'Save changes' : 'Add candidate'}
        </button>
      </div>
    </form>
  );
}
