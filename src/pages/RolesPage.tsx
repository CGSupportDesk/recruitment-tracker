import { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit3, FileText, Plus, Search, Sparkles, Trash2, UserPlus, UserRoundSearch } from 'lucide-react';
import { AgingBadge, Badge } from '../components/Badge';
import { CandidateForm, RoleForm } from '../components/Forms';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { candidateStatuses, clientName, countsForRole, formatDate, roleAging, roleStatuses, toDateInputValue } from '../lib/domain';
import type { CandidateStatus, CandidateSubmission, Client, Role, RoleStatus } from '../types/recruitment';
import { fetchOracleRoleMatches, searchOracleCandidates, type OracleCandidateProfile, type OracleMatchExplanation } from '../lib/apiClient';

interface RolesPageProps {
  clients: Client[];
  roles: Role[];
  candidates: CandidateSubmission[];
  actions: {
    createRole: (payload: Omit<Role, 'id' | 'completion_date' | 'created_at' | 'updated_at'>) => Promise<void>;
    updateRole: (id: string, payload: Partial<Omit<Role, 'id' | 'created_at' | 'updated_at'>>) => Promise<void>;
    deleteRole: (id: string) => Promise<void>;
    createCandidate: (payload: Omit<CandidateSubmission, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
    createCandidateWithResume: (payload: { role_id: string; file: File; candidate_name?: string; candidate_email?: string; candidate_phone?: string; status?: string; interview_comments?: string; date_shared?: string }) => Promise<void>;
    createCandidateFromProfile: (payload: { role_id: string; candidate_id: string; status?: string; interview_comments?: string; date_shared?: string }) => Promise<void>;
    updateCandidate: (id: string, payload: Partial<Omit<CandidateSubmission, 'id' | 'created_at' | 'updated_at'>>) => Promise<void>;
    deleteCandidate: (id: string) => Promise<void>;
  };
}

type RolePatch = Partial<Omit<Role, 'id' | 'created_at' | 'updated_at'>>;
type CandidatePatch = Partial<Omit<CandidateSubmission, 'id' | 'created_at' | 'updated_at'>>;

export function RolesPage({ clients, roles, candidates, actions }: RolesPageProps) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(roles[0]?.id ?? null);
  const [roleModal, setRoleModal] = useState<Role | null | 'new'>(null);
  const [candidateModal, setCandidateModal] = useState(false);
  const [profilePickerOpen, setProfilePickerOpen] = useState(false);
  const [expanded, setExpanded] = useState<'jd' | 'notes' | null>(null);
  const [matches, setMatches] = useState<OracleMatchExplanation[]>([]);
  const [matchesBusy, setMatchesBusy] = useState(false);
  const [matchesError, setMatchesError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ kind: 'role' | 'candidate'; role?: Role; candidate?: CandidateSubmission } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const applyRoleUpdate = useCallback(async (id: string, payload: RolePatch) => {
    setActionError(null);
    setActionMessage(null);
    try {
      await actions.updateRole(id, payload);
      setActionMessage('Role update saved.');
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Unable to update role.');
    }
  }, [actions]);

  const applyCandidateUpdate = useCallback(async (id: string, payload: CandidatePatch) => {
    setActionError(null);
    setActionMessage(null);
    try {
      await actions.updateCandidate(id, payload);
      setActionMessage('Candidate update saved.');
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Unable to update candidate.');
    }
  }, [actions]);

  useEffect(() => {
    setSelectedRoleId((current) => {
      if (!roles.length) return null;
      if (current && roles.some((role) => role.id === current)) return current;
      return roles[0].id;
    });
  }, [roles]);

  const filtered = useMemo(
    () =>
      roles.filter((role) => {
        const haystack = `${role.job_title} ${clientName(role.client_id, clients)} ${role.budget ?? ''}`.toLowerCase();
        return haystack.includes(query.toLowerCase()) && (status === 'All' || role.role_status === status);
      }),
    [clients, query, roles, status],
  );
  const selectedRole = selectedRoleId ? roles.find((role) => role.id === selectedRoleId) ?? null : null;
  const roleCandidates = selectedRole ? candidates.filter((candidate) => candidate.role_id === selectedRole.id) : [];
  const counts = selectedRole ? countsForRole(selectedRole.id, candidates) : null;

  async function findMatches() {
    if (!selectedRole) return;
    setMatchesBusy(true);
    setMatchesError(null);
    try {
      setMatches(await fetchOracleRoleMatches(selectedRole.id));
    } catch (reason) {
      setMatchesError(reason instanceof Error ? reason.message : 'Unable to load candidate matches.');
    } finally {
      setMatchesBusy(false);
    }
  }

  async function deleteRole() {
    if (!pendingDelete?.role) return;
    setDeleting(true);
    setActionError(null);
    setActionMessage(null);
    try {
      await actions.deleteRole(pendingDelete.role.id);
      setSelectedRoleId(null);
      setActionMessage(`Role ${pendingDelete.role.job_title} deleted.`);
      setPendingDelete(null);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Unable to delete role.');
    } finally {
      setDeleting(false);
    }
  }

  async function deleteCandidate() {
    if (!pendingDelete?.candidate) return;
    setDeleting(true);
    setActionError(null);
    setActionMessage(null);
    try {
      await actions.deleteCandidate(pendingDelete.candidate.id);
      setActionMessage(`Candidate ${pendingDelete.candidate.candidate_name} deleted.`);
      setPendingDelete(null);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Unable to delete candidate.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="grid gap-6 2xl:grid-cols-[1fr_440px]">
      {actionError && <div role="alert" className="2xl:col-span-2 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">{actionError}</div>}
      {actionMessage && <div role="status" className="2xl:col-span-2 rounded-2xl border border-accent-teal/20 bg-accent-teal-soft px-4 py-3 text-sm text-accent-teal">{actionMessage}</div>}
      <section className="glass-panel overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Roles</h2>
                <p className="mt-1 text-sm text-slate-500">Manage requirements, status, aging, and the role candidate pool.</p>
          </div>
          <button type="button" className="btn-primary" onClick={() => setRoleModal('new')}>
            <Plus size={16} />
            Add Role
          </button>
        </div>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row">
          <label className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input aria-label="Search roles" className="field pl-9" placeholder="Search roles" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <select aria-label="Filter roles by status" className="field md:w-48" value={status} onChange={(event) => setStatus(event.target.value)}>
            {['All', ...roleStatuses].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="responsive-table-container overflow-x-auto">
          <table className="responsive-table w-full min-w-[1120px]">
            <caption className="sr-only">Recruitment roles overview</caption>
            <thead className="table-head">
              <tr>
                {['Client', 'Role', 'Received', 'Aging', 'Budget', 'Openings', 'Shared', 'Selected', 'Pending', 'Rejected', 'Status', 'Actions'].map(
                  (heading) => (
                    <th key={heading} scope="col" className="px-4 py-3">
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map((role) => {
                const roleCounts = countsForRole(role.id, candidates);
                return (
                  <tr key={role.id} className="cursor-pointer hover:bg-slate-50" tabIndex={0} onClick={() => setSelectedRoleId(role.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedRoleId(role.id); } }}>
                    <td data-label="Client" className="table-cell">{clientName(role.client_id, clients)}</td>
                    <td data-label="Role" className="table-cell font-semibold">{role.job_title}</td>
                    <td data-label="Received" className="table-cell">{formatDate(role.role_received_date)}</td>
                    <td data-label="Aging" className="table-cell">
                      <AgingBadge days={roleAging(role)} />
                    </td>
                    <td data-label="Budget" className="table-cell">{role.budget || '-'}</td>
                    <td data-label="Openings" className="table-cell">{role.openings}</td>
                    <td data-label="Shared" className="table-cell">{roleCounts.total}</td>
                    <td data-label="Selected" className="table-cell">{roleCounts.selected}</td>
                    <td data-label="Pending" className="table-cell">{roleCounts.pending}</td>
                    <td data-label="Rejected" className="table-cell">{roleCounts.rejected}</td>
                    <td data-label="Status" className="table-cell">
                      <select
                        aria-label={`Update ${role.job_title} status`}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs"
                        value={role.role_status}
                        onClick={(event) => event.stopPropagation()}
                        onChange={(event) => void applyRoleUpdate(role.id, { role_status: event.target.value as RoleStatus })}
                      >
                        {roleStatuses.map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                    </td>
                    <td data-label="Actions" className="table-cell">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
                          onClick={(event) => {
                            event.stopPropagation();
                            setRoleModal(role);
                          }}
                          aria-label={`Edit ${role.job_title}`}
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          type="button"
                          className="rounded-md p-2 text-brand-600 hover:bg-brand-50"
                          onClick={(event) => {
                            event.stopPropagation();
                            setPendingDelete({ kind: 'role', role });
                          }}
                          aria-label={`Delete ${role.job_title}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!filtered.length && (
                <tr>
                  <td colSpan={12} className="px-4 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">{roles.length ? 'No roles match these filters' : 'No roles yet'}</p>
                    <p className="mt-1 text-xs text-slate-500">{roles.length ? 'Try a different search or status.' : 'Add a role to start tracking candidates and matching recommendations.'}</p>
                    {!roles.length && <button type="button" className="btn-primary mt-4" onClick={() => setRoleModal('new')}><Plus size={15} />Add your first role</button>}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <aside className="glass-panel overflow-hidden">
        {selectedRole && counts ? (
          <>
            <div className="border-b border-slate-100 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="label">{clientName(selectedRole.client_id, clients)}</p>
                  <h2 className="mt-2 text-xl font-semibold">{selectedRole.job_title}</h2>
                </div>
                <AgingBadge days={roleAging(selectedRole)} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <select
                  aria-label={`Update ${selectedRole.job_title} status`}
                  className="rounded-md border border-slate-200 px-2 py-1 text-xs"
                  value={selectedRole.role_status}
                  onChange={(event) => void applyRoleUpdate(selectedRole.id, { role_status: event.target.value as RoleStatus })}
                >
                  {roleStatuses.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                <Badge label={selectedRole.priority} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 border-b border-slate-100 p-4 text-sm md:grid-cols-3">
              {[
                ['Received', formatDate(selectedRole.role_received_date)],
                ['Budget', selectedRole.budget || '-'],
                ['Openings', selectedRole.openings],
                ['Experience', selectedRole.experience_required || '-'],
                ['Skills', selectedRole.required_skills || '-'],
                ['Location', selectedRole.job_location || '-'],
                ['Qualifications', selectedRole.qualifications || '-'],
              ].map(([label, value]) => (
                <div key={label} className={`flex min-w-0 items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 ${label === 'Skills' || label === 'Qualifications' ? 'md:col-span-2' : ''}`}>
                  <div className="label shrink-0">{label}</div>
                  <div className="min-w-0 truncate text-right font-semibold" title={String(value)}>{value}</div>
                </div>
              ))}
            </div>
            <div className="border-b border-slate-100 px-4 py-2.5">
              <button type="button" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600" onClick={() => setExpanded(expanded === 'jd' ? null : 'jd')}>
                <FileText size={16} />
                View JD
              </button>
              {expanded === 'jd' && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{selectedRole.job_description || 'No JD added.'}</p>}
              <button type="button" className="ml-5 text-sm font-semibold text-slate-600" onClick={() => setExpanded(expanded === 'notes' ? null : 'notes')}>
                Notes
              </button>
              {expanded === 'notes' && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{selectedRole.internal_notes || 'No notes added.'}</p>}
            </div>
            <div className="border-b border-slate-100 p-5">
              <div className="flex items-center justify-between gap-3">
                <div><h3 className="font-semibold">Intelligent matching</h3><p className="mt-1 text-xs text-slate-500">Ranked candidates with explainable fit and missing skills.</p></div>
                <button className="btn-secondary px-3 py-2" disabled={matchesBusy} onClick={() => void findMatches()} title="Find ranked candidates"><Sparkles size={15} />{matchesBusy ? 'Matching...' : 'Find matches'}</button>
              </div>
              {matchesError && <p className="mt-3 rounded-md bg-brand-50 px-3 py-2 text-xs text-brand-700">{matchesError}</p>}
              {matches.length > 0 && <div className="mt-4 space-y-3">{matches.slice(0, 10).map((match) => <article key={match.candidate_id} className="rounded-lg border border-slate-100 p-3"><div className="flex items-start justify-between gap-3"><div><div className="font-semibold">{match.candidate_name || 'Name needs review'}</div><div className="mt-1 text-xs text-slate-500">{match.availability || 'Availability unknown'}</div></div><span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{match.score}% match</span></div><div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-500">{Object.entries(match.components).map(([label, value]) => <div key={label} className="rounded bg-slate-50 px-2 py-1 capitalize">{label.replace(/_/g, ' ')}: <span className="font-semibold text-slate-700">{value}%</span></div>)}</div>{match.matched_skills.length > 0 && <p className="mt-2 text-xs text-brand-700">Matches: {match.matched_skills.join(', ')}</p>}{match.missing_skills.length > 0 && <p className="mt-1 text-xs text-brand-800">Missing: {match.missing_skills.join(', ')}</p>}{match.reasons.length > 0 && <p className="mt-2 text-xs leading-5 text-slate-500">{match.reasons.join(' ')}</p>}</article>)}</div>}
              {!matchesBusy && !matchesError && matches.length === 0 && <p className="mt-3 text-xs text-slate-500">Run matching to see ranked recommendations.</p>}
            </div>
            <div className="p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Candidates for this role</h3>
                  <p className="mt-1 text-xs text-slate-500">Resume-backed profiles stay in the database for future roles, even before selection.</p>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" className="btn-secondary px-3 py-2" onClick={() => setProfilePickerOpen(true)}>
                    <UserRoundSearch size={16} />
                    Use existing profile
                  </button>
                  <button type="button" className="btn-primary px-3 py-2" onClick={() => setCandidateModal(true)}>
                    <UserPlus size={16} />
                    Add candidate
                  </button>
                </div>
              </div>
              <div className="mb-4 grid grid-cols-4 gap-2">
                {[
                  ['Total', counts.total],
                  ['Pending', counts.pending],
                  ['Selected', counts.selected],
                  ['Rejected', counts.rejected],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-slate-50 p-3 text-center">
                    <div className="text-lg font-semibold">{value}</div>
                    <div className="text-[10px] uppercase tracking-[0.06em] text-slate-500">{label}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-3">
                {roleCandidates.map((candidate) => (
                  <div key={candidate.id} className="rounded-lg border border-slate-100 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <input
                          aria-label={`Candidate name for ${candidate.candidate_name}`}
                          className="w-full rounded-md border border-transparent px-1 py-1 font-semibold outline-none focus:border-slate-200"
                          defaultValue={candidate.candidate_name}
                          onBlur={(event) => {
                            if (event.target.value !== candidate.candidate_name) void applyCandidateUpdate(candidate.id, { candidate_name: event.target.value });
                          }}
                        />
                        <input
                          aria-label={`Date shared for ${candidate.candidate_name}`}
                          type="date"
                          className="mt-1 rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-500"
                          value={toDateInputValue(candidate.date_shared)}
                          onChange={(event) => void applyCandidateUpdate(candidate.id, { date_shared: event.target.value })}
                        />
                      </div>
                      <button type="button" className="rounded-md p-2 text-brand-600 hover:bg-brand-50" onClick={() => setPendingDelete({ kind: 'candidate', candidate })} aria-label={`Delete ${candidate.candidate_name}`}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <select
                        aria-label={`Update ${candidate.candidate_name} status`}
                        className="rounded-md border border-slate-200 px-2 py-1 text-xs"
                        value={candidate.status}
                        onChange={(event) => void applyCandidateUpdate(candidate.id, { status: event.target.value as CandidateStatus })}
                      >
                        {candidateStatuses.map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                      <input
                        aria-label={`Remarks for ${candidate.candidate_name}`}
                        className="min-w-0 flex-1 rounded-md border border-slate-200 px-2 py-1 text-xs"
                        placeholder="Remarks"
                        defaultValue={candidate.remarks ?? ''}
                        onBlur={(event) => void applyCandidateUpdate(candidate.id, { remarks: event.target.value || null })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">Select a role to manage its details and candidates.</div>
        )}
      </aside>

      <Modal title={roleModal === 'new' ? 'Add Role' : 'Edit Role'} open={Boolean(roleModal)} onClose={() => setRoleModal(null)} width="lg">
        <RoleForm
          clients={clients}
          role={roleModal === 'new' ? null : roleModal}
          onSubmit={async (payload) => {
            setActionError(null);
            setActionMessage(null);
            if (roleModal && roleModal !== 'new') {
              await actions.updateRole(roleModal.id, payload);
              setActionMessage('Role update saved.');
            } else {
              await actions.createRole(payload);
              setActionMessage(`Role ${payload.job_title} created.`);
            }
          }}
          onDone={() => setRoleModal(null)}
        />
      </Modal>
      <Modal title="Add Candidate" open={candidateModal} onClose={() => setCandidateModal(false)}>
        {selectedRole && <CandidateForm
          roleId={selectedRole.id}
          onSubmit={async (payload) => {
            setActionError(null);
            setActionMessage(null);
            await actions.createCandidate(payload);
            setActionMessage(`Candidate ${payload.candidate_name} added to ${selectedRole.job_title}.`);
          }}
          onSubmitWithResume={async (payload) => {
            setActionError(null);
            setActionMessage(null);
            await actions.createCandidateWithResume(payload);
            setActionMessage(`Candidate ${payload.candidate_name || 'Profile'} added to ${selectedRole.job_title}.`);
          }}
          onDone={() => setCandidateModal(false)}
        />}
      </Modal>
      <Modal title="Use existing resume profile" open={profilePickerOpen} onClose={() => setProfilePickerOpen(false)} width="lg">
        {selectedRole && <ResumeProfilePicker
          role={selectedRole}
          existingCandidateIds={new Set(roleCandidates.map((candidate) => candidate.candidate_entity_id).filter(Boolean) as string[])}
          onAdd={async (candidate) => {
            setActionError(null);
            setActionMessage(null);
            await actions.createCandidateFromProfile({ role_id: selectedRole.id, candidate_id: candidate.id, status: 'New' });
            setProfilePickerOpen(false);
            setActionMessage(`${candidate.full_name || 'Candidate profile'} added to ${selectedRole.job_title}. The existing resume was reused.`);
          }}
        />}
      </Modal>
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.kind === 'role' ? 'Delete role?' : 'Delete candidate?'}
        message={pendingDelete?.kind === 'role' ? `Delete ${pendingDelete.role?.job_title ?? 'this role'}? This cannot be undone.` : `Delete ${pendingDelete?.candidate?.candidate_name ?? 'this candidate'}? This cannot be undone.`}
        busy={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void (pendingDelete?.kind === 'role' ? deleteRole() : deleteCandidate())}
      />
    </div>
  );
}

function ResumeProfilePicker({
  role,
  existingCandidateIds,
  onAdd,
}: {
  role: Role;
  existingCandidateIds: Set<string>;
  onAdd: (candidate: OracleCandidateProfile) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [profiles, setProfiles] = useState<OracleCandidateProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const searchProfiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await searchOracleCandidates({ query: query.trim(), role_id: role.id, page: 1, page_size: 12 });
      setProfiles(result.items);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to search the resume database.');
    } finally {
      setLoading(false);
    }
  }, [query, role.id]);

  useEffect(() => { void searchProfiles(); }, [searchProfiles]);

  async function addProfile(candidate: OracleCandidateProfile) {
    setBusyId(candidate.id);
    setError(null);
    try {
      await onAdd(candidate);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to add this profile to the role.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-accent-teal/20 bg-accent-teal-soft px-4 py-3 text-sm text-slate-700">
        Search the Smart Resume Database and attach an existing profile to <span className="font-semibold">{role.job_title}</span>. The stored resume is reused; no re-upload is needed.
      </div>
      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); void searchProfiles(); }}>
        <label className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input aria-label="Search resume profiles" className="field pl-9" placeholder="Search name, skill, role, location..." value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <button type="submit" className="btn-secondary" disabled={loading}>{loading ? 'Searching...' : 'Search'}</button>
      </form>
      {error && <div role="alert" className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-800">{error}</div>}
      <div className="max-h-[46vh] space-y-2 overflow-y-auto pr-1">
        {!loading && profiles.length === 0 && <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">No resume profiles matched. Upload a new resume to build the database.</div>}
        {profiles.map((candidate) => {
          const alreadyAdded = existingCandidateIds.has(candidate.id);
          return (
            <article key={candidate.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
              <div className="min-w-0">
                <p className="font-semibold text-ink">{candidate.full_name || 'Name needs review'}</p>
                <p className="mt-1 truncate text-xs text-slate-500">{[candidate.job_titles, candidate.location, candidate.experience_years ? `${candidate.experience_years} years` : null].filter(Boolean).join(' · ') || 'Profile details need review'}</p>
                <p className="mt-1 truncate text-xs text-slate-400">{candidate.resume_filename || 'Resume attached'}{candidate.email ? ` · ${candidate.email}` : ''}</p>
              </div>
              <button type="button" className="btn-primary shrink-0 px-3 py-2 text-xs" disabled={alreadyAdded || busyId === candidate.id} onClick={() => void addProfile(candidate)}>
                {alreadyAdded ? 'Already added' : busyId === candidate.id ? 'Adding...' : 'Add to role'}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
