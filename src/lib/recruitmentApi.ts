import { apiFetch, createOracleApplicationFromProfile, createOracleApplicationWithResume, fetchOracleApplication, usesOracleApi } from './apiClient';
import type { CandidateSubmission, Client, ClientStats, Role } from '../types/recruitment';

export async function fetchRecruitmentData() {
  return apiFetch<{
    clients: Client[];
    roles: Role[];
    candidates: CandidateSubmission[];
    client_stats?: Record<string, ClientStats>;
  }>(usesOracleApi ? '/api/v1/recruitment-data' : '/api/data');
}

export async function createClientRecord(payload: Omit<Client, 'id' | 'created_at' | 'updated_at'>) {
  await apiFetch(usesOracleApi ? '/api/v1/clients' : '/api/clients', { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateClientRecord(id: string, payload: Partial<Omit<Client, 'id' | 'created_at' | 'updated_at'>>) {
  await apiFetch(usesOracleApi ? `/api/v1/clients/${encodeURIComponent(id)}` : `/api/clients?id=${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function deleteClientRecord(id: string) {
  await apiFetch(usesOracleApi ? `/api/v1/clients/${encodeURIComponent(id)}` : `/api/clients?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function createRoleRecord(payload: Omit<Role, 'id' | 'completion_date' | 'created_at' | 'updated_at'>) {
  if (usesOracleApi) {
    await apiFetch('/api/v1/roles', { method: 'POST', body: JSON.stringify(toOracleRolePayload(payload)) });
    return;
  }
  await apiFetch('/api/roles', { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateRoleRecord(id: string, payload: Partial<Omit<Role, 'id' | 'created_at' | 'updated_at'>>) {
  if (usesOracleApi) {
    await apiFetch(`/api/v1/roles/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(toOracleRolePayload(payload)) });
    return;
  }
  await apiFetch(`/api/roles?id=${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function deleteRoleRecord(id: string) {
  await apiFetch(usesOracleApi ? `/api/v1/roles/${encodeURIComponent(id)}` : `/api/roles?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function createCandidateRecord(payload: Omit<CandidateSubmission, 'id' | 'created_at' | 'updated_at'>) {
  if (usesOracleApi) {
    await apiFetch('/api/v1/applications/manual', { method: 'POST', body: JSON.stringify({ role_id: payload.role_id, candidate_name: payload.candidate_name, candidate_email: payload.candidate_email, candidate_phone: payload.candidate_phone, status: payload.status, date_shared: payload.date_shared, interview_comments: payload.interview_comments ?? payload.remarks }) });
    return;
  }
  await apiFetch('/api/candidates', { method: 'POST', body: JSON.stringify(payload) });
}

export async function createCandidateWithResumeRecord(payload: { role_id: string; file: File; candidate_name?: string; candidate_email?: string; candidate_phone?: string; status?: string; interview_comments?: string; date_shared?: string }) {
  if (!usesOracleApi) throw new Error('Resume-linked role intake requires the Oracle API.');
  await createOracleApplicationWithResume(payload);
}

export async function createCandidateFromProfileRecord(payload: { role_id: string; candidate_id: string; status?: string; interview_comments?: string; date_shared?: string }) {
  if (!usesOracleApi) throw new Error('Existing resume profiles require the Oracle API.');
  await createOracleApplicationFromProfile(payload);
}

export async function updateCandidateRecord(
  id: string,
  payload: Partial<Omit<CandidateSubmission, 'id' | 'created_at' | 'updated_at'>>,
) {
  if (usesOracleApi) {
    const { application } = await fetchOracleApplication(id);
    const candidateId = String(application.candidate_id);
    const oraclePayload = payload as Record<string, unknown>;
    if (oraclePayload.assigned_to !== undefined) {
      const assignedTo = oraclePayload.assigned_to as string | null;
      await apiFetch(`/api/v1/applications/${encodeURIComponent(id)}/assign`, { method: 'POST', body: JSON.stringify(assignedTo === 'auto' ? { auto_assign: true } : { assigned_to: assignedTo }) });
    }
    const applicationUpdate: Record<string, unknown> = {};
    if (oraclePayload.status !== undefined) applicationUpdate.status = oraclePayload.status;
    if (oraclePayload.date_shared !== undefined) applicationUpdate.date_shared = oraclePayload.date_shared;
    if (oraclePayload.interview_date !== undefined) applicationUpdate.interview_date = oraclePayload.interview_date;
    if (oraclePayload.interview_comments !== undefined) applicationUpdate.interview_comments = oraclePayload.interview_comments;
    else if (oraclePayload.remarks !== undefined) applicationUpdate.interview_comments = oraclePayload.remarks;
    if (Object.keys(applicationUpdate).length) await apiFetch(`/api/v1/applications/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(applicationUpdate) });
    const candidateUpdate: Record<string, unknown> = {};
    for (const key of ['candidate_name', 'candidate_email', 'candidate_phone'] as const) if (oraclePayload[key] !== undefined) candidateUpdate[{ candidate_name: 'full_name', candidate_email: 'email', candidate_phone: 'phone' }[key]] = oraclePayload[key];
    if (Object.keys(candidateUpdate).length) await apiFetch(`/api/v1/candidates/${encodeURIComponent(candidateId)}`, { method: 'PATCH', body: JSON.stringify(candidateUpdate) });
    return;
  }
  await apiFetch(`/api/candidate?id=${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function deleteCandidateRecord(id: string) {
  if (usesOracleApi) throw new Error('Oracle applications are retained for audit history; mark the application Rejected instead.');
  await apiFetch(`/api/candidate?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function toOracleRolePayload(payload: Partial<Omit<Role, 'id' | 'created_at' | 'updated_at'>>) {
  const experience = payload.experience_required?.match(/\d+/)?.[0];
  return {
    client_id: payload.client_id,
    title: payload.job_title,
    received_date: payload.role_received_date,
    budget: payload.budget,
    openings: payload.openings,
    priority: payload.priority,
    required_skills: payload.required_skills,
    min_experience_years: experience ? Number(experience) : undefined,
    location: payload.job_location,
    qualifications: payload.qualifications,
    description: payload.job_description,
    status: payload.role_status,
    internal_notes: payload.internal_notes,
    completion_date: payload.completion_date,
  };
}
