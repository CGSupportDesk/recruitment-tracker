import { useEffect, useState, type FormEvent } from "react";
import {
  Edit3,
  KeyRound,
  LogOut,
  RefreshCw,
  Save,
  ScrollText,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { AdminPresencePanel } from "../components/AdminPresencePanel";
import { ConfirmDialog } from "../components/ConfirmDialog";
import {
  createUser,
  deleteUser,
  downloadRetentionAuditCsv,
  fetchAuditEvents,
  fetchRetentionAudit,
  fetchUsers,
  logout,
  type AuthProfile,
  type AuditEvent,
  type ManagedUser,
  type RetentionAudit,
  updateUser,
  updateUserPassword,
  usesOracleApi,
} from "../lib/apiClient";

interface SettingsPageProps {
  profile: AuthProfile | null;
  onLogout: () => void;
}

const roleLabels: Record<AuthProfile["role"], string> = {
  admin: "Admin",
  hr_lead: "HR Lead",
  hr_executive: "HR Executive",
};

function formatStorageBytes(value?: number | null) {
  if (value === undefined || value === null) return "Unavailable";
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  return `${(value / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

const plannedResumeVolumeBytes = 50 * 1024 * 1024 * 1024;

export function SettingsPage({ profile, onLogout }: SettingsPageProps) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [form, setForm] = useState({
    full_name: "",
    username: "",
    password: "",
    role: "hr_executive" as AuthProfile["role"],
  });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadNonce, setLoadNonce] = useState(0);
  const [saving, setSaving] = useState(false);
  const [passwords, setPasswords] = useState<Record<string, string>>({});
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [edits, setEdits] = useState<
    Record<
      string,
      {
        full_name: string;
        username: string;
        role: AuthProfile["role"];
        password: string;
      }
    >
  >({});
  const [retentionAudit, setRetentionAudit] = useState<RetentionAudit | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] = useState<ManagedUser | null>(null);
  const [retentionExporting, setRetentionExporting] = useState(false);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);

  useEffect(() => {
    if (profile?.role !== "admin") return;
    setLoadError(null);
    void fetchUsers()
      .then((result) => setUsers(result.users))
      .catch((reason) =>
        setLoadError(
          reason instanceof Error ? reason.message : "Unable to load users.",
        ),
      );
    if (usesOracleApi) {
      void fetchRetentionAudit()
        .then(setRetentionAudit)
        .catch((reason) =>
          setLoadError(
            reason instanceof Error
              ? reason.message
              : "Unable to load retention audit.",
          ),
        );
      void fetchAuditEvents(50)
        .then(setAuditEvents)
        .catch((reason) =>
          setLoadError(
            reason instanceof Error
              ? reason.message
              : "Unable to load audit activity.",
          ),
        );
    }
  }, [profile?.role, loadNonce]);

  const capacityTarget = retentionAudit?.storage_capacity_required_bytes ?? plannedResumeVolumeBytes;
  const capacityVerified =
    (retentionAudit?.storage_capacity_compliant !== null &&
      retentionAudit?.storage_capacity_compliant !== undefined) ||
    typeof retentionAudit?.storage_total_bytes === "number";
  const capacityCompliant = retentionAudit?.storage_capacity_compliant ?? (
    typeof retentionAudit?.storage_total_bytes === "number" &&
    retentionAudit.storage_total_bytes >= capacityTarget
  );
  const capacityStatus = capacityCompliant
    ? "Met"
    : capacityVerified
      ? "Not met"
      : "Not verified";

  async function exportRetentionReview() {
    setRetentionExporting(true);
    setError(null);
    setMessage(null);
    try {
      const blob = await downloadRetentionAuditCsv();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = "retention-review.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      setMessage("Retention review CSV downloaded.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to export retention review.");
    } finally {
      setRetentionExporting(false);
    }
  }

  async function submitUser(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    const fullName = form.full_name.trim();
    const username = form.username.trim();
    if (!fullName || !username || !form.password) {
      setError("Full name, username, and password are required.");
      setSaving(false);
      return;
    }
    try {
      const result = await createUser({
        ...form,
        full_name: fullName,
        username,
      });
      setUsers((current) => [...current, result.user]);
      setForm({
        full_name: "",
        username: "",
        password: "",
        role: "hr_executive",
      });
      setMessage(`User ${result.user.username} created.`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to create user.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(user: ManagedUser) {
    const password = passwords[user.id] || "";
    if (!password)
      return setError(`Enter a new password for ${user.username}.`);
    setBusyUserId(user.id);
    setError(null);
    setMessage(null);
    try {
      await updateUserPassword(user.id, password);
      setPasswords((current) => ({ ...current, [user.id]: "" }));
      setMessage(`Password updated for ${user.username}.`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to update password.",
      );
    } finally {
      setBusyUserId(null);
    }
  }

  async function removeUser() {
    if (!pendingDelete) return;
    setBusyUserId(pendingDelete.id);
    setError(null);
    setMessage(null);
    try {
      await deleteUser(pendingDelete.id);
      setUsers((current) => current.filter((item) => item.id !== pendingDelete.id));
      setMessage(`User ${pendingDelete.username} deleted.`);
      setPendingDelete(null);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to delete user.",
      );
    } finally {
      setBusyUserId(null);
    }
  }

  function beginEdit(user: ManagedUser) {
    setEditingUserId(user.id);
    setEdits((current) => ({
      ...current,
      [user.id]: {
        full_name: user.full_name,
        username: user.username,
        role: user.role,
        password: "",
      },
    }));
    setError(null);
    setMessage(null);
  }

  async function saveEdit(user: ManagedUser) {
    const edit = edits[user.id];
    if (!edit) return;
    const fullName = edit.full_name.trim();
    const username = edit.username.trim();
    if (!fullName || !username) {
      setError("Full name and username cannot be blank.");
      return;
    }
    setBusyUserId(user.id);
    setError(null);
    setMessage(null);
    try {
      const result = await updateUser(user.id, {
        full_name: fullName,
        username,
        role: edit.role,
        ...(edit.password ? { password: edit.password } : {}),
      });
      setUsers((current) =>
        current.map((item) => (item.id === user.id ? result.user : item)),
      );
      setEditingUserId(null);
      setMessage(`User ${result.user.username} updated.`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to update user.",
      );
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div className="grid min-w-0 w-full gap-6 xl:grid-cols-2">
      <section className="glass-panel min-w-0 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-600 text-white">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h2 className="font-semibold">Access</h2>
            <p className="text-sm text-slate-500">
              Authenticated staff workspace
            </p>
          </div>
        </div>
        <div className="mt-6 grid gap-3">
          <div className="rounded-lg bg-slate-50 p-4">
            <div className="label">Signed in as</div>
            <div className="mt-1 font-semibold">{profile?.username}</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <div className="label">Role</div>
            <div className="mt-1 font-semibold">
              {profile?.role ? roleLabels[profile.role] : "-"}
            </div>
          </div>
        </div>
        <button
          type="button"
          className="btn-danger mt-6"
          onClick={() => {
            logout();
            onLogout();
          }}
        >
          <LogOut size={16} />
          Sign out
        </button>
      </section>
      {profile?.role === "admin" && (
        <section className="glass-panel min-w-0 p-6 xl:col-span-2">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-600 text-white">
              <UserPlus size={20} />
            </div>
            <div>
              <h2 className="font-semibold">User management</h2>
              <p className="text-sm text-slate-500">
                Admin-controlled usernames, passwords, names, and access levels.
              </p>
            </div>
          </div>
          <form
            onSubmit={submitUser}
            className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4"
          >
            <label>
              <span className="label">Full name</span>
              <input
                aria-label="New user full name"
                className="field mt-1"
                autoComplete="name"
                value={form.full_name}
                onChange={(event) =>
                  setForm({ ...form, full_name: event.target.value })
                }
                required
              />
            </label>
            <label>
              <span className="label">Username</span>
              <input
                aria-label="New user username"
                className="field mt-1"
                name="username"
                autoComplete="username"
                value={form.username}
                onChange={(event) =>
                  setForm({ ...form, username: event.target.value })
                }
                required
              />
            </label>
            <label>
              <span className="label">Password</span>
              <input
                aria-label="New user password"
                className="field mt-1"
                name="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(event) =>
                  setForm({ ...form, password: event.target.value })
                }
                required
              />
            </label>
            <label>
              <span className="label">Access level</span>
              <select
                aria-label="New user access level"
                className="field mt-1"
                value={form.role}
                onChange={(event) =>
                  setForm({
                    ...form,
                    role: event.target.value as AuthProfile["role"],
                  })
                }
              >
                <option value="hr_lead">HR Lead</option>
                <option value="hr_executive">HR Executive</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <div className="md:col-span-2 xl:col-span-4">
              <button type="submit" className="btn-primary" disabled={saving}>
                <UserPlus size={16} />
                {saving ? "Creating user..." : "Create user"}
              </button>
            </div>
          </form>
          {(loadError || error || message) && (
            <div
              role={loadError || error ? "alert" : "status"}
              aria-live="polite"
              className="mt-4 flex flex-wrap items-center gap-3 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700"
            >
              <span className="min-w-0 flex-1">{loadError ?? error ?? message}</span>
              {loadError && <button type="button" className="btn-secondary px-2.5 py-1 text-xs" onClick={() => setLoadNonce((current) => current + 1)}><RefreshCw size={13} />Retry loading settings</button>}
            </div>
          )}
          <div className="responsive-table-container mt-6 overflow-x-auto">
            <table className="responsive-table w-full min-w-[860px] text-left text-sm">
              <caption className="sr-only">Managed staff users</caption>
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th scope="col" className="px-3 py-3">Full name</th>
                  <th scope="col" className="px-3 py-3">Username</th>
                  <th scope="col" className="px-3 py-3">Access level</th>
                  <th scope="col" className="px-3 py-3">Password</th>
                  <th scope="col" className="px-3 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const edit = edits[user.id];
                  const isEditing = editingUserId === user.id && edit;
                  return (
                    <tr key={user.id} className="border-b border-slate-50">
                      {isEditing ? (
                        <>
                          <td data-label="Full name" className="px-3 py-3">
                            <input
                              aria-label={`Edit full name for ${user.full_name}`}
                              className="field"
                              autoComplete="name"
                              value={edit.full_name}
                              onChange={(event) =>
                                setEdits((current) => ({
                                  ...current,
                                  [user.id]: {
                                    ...edit,
                                    full_name: event.target.value,
                                  },
                                }))
                              }
                            />
                          </td>
                          <td data-label="Username" className="px-3 py-3">
                            <input
                              aria-label={`Edit username for ${user.full_name}`}
                              className="field"
                              autoComplete="username"
                              value={edit.username}
                              onChange={(event) =>
                                setEdits((current) => ({
                                  ...current,
                                  [user.id]: {
                                    ...edit,
                                    username: event.target.value,
                                  },
                                }))
                              }
                            />
                          </td>
                          <td data-label="Access level" className="px-3 py-3">
                            <select
                              aria-label={`Edit access level for ${user.full_name}`}
                              className="field"
                              value={edit.role}
                              onChange={(event) =>
                                setEdits((current) => ({
                                  ...current,
                                  [user.id]: {
                                    ...edit,
                                    role: event.target
                                      .value as AuthProfile["role"],
                                  },
                                }))
                              }
                            >
                              <option value="admin">Admin</option>
                              <option value="hr_lead">HR Lead</option>
                              <option value="hr_executive">HR Executive</option>
                            </select>
                          </td>
                          <td data-label="Password" className="px-3 py-3">
                            <input
                              aria-label={`Edit password for ${user.full_name}`}
                              className="field"
                              type="password"
                              autoComplete="new-password"
                              placeholder="Leave blank to keep"
                              value={edit.password}
                              onChange={(event) =>
                                setEdits((current) => ({
                                  ...current,
                                  [user.id]: {
                                    ...edit,
                                    password: event.target.value,
                                  },
                                }))
                              }
                            />
                          </td>
                          <td data-label="Actions" className="px-3 py-3">
                            <div className="flex gap-2">
                              <button
                                type="button"
                                aria-label={`Save changes for ${user.full_name}`}
                                className="btn-primary px-3 py-2"
                                disabled={busyUserId === user.id}
                                onClick={() => void saveEdit(user)}
                              >
                                <Save size={14} />
                                Save
                              </button>
                              <button
                                type="button"
                                aria-label={`Cancel editing ${user.full_name}`}
                                className="btn-secondary px-3 py-2"
                                disabled={busyUserId === user.id}
                                onClick={() => setEditingUserId(null)}
                              >
                                <X size={14} />
                                Cancel
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td data-label="Full name" className="px-3 py-3 font-semibold">
                            {user.full_name}
                          </td>
                          <td data-label="Username" className="px-3 py-3">{user.username}</td>
                          <td data-label="Access level" className="px-3 py-3">{roleLabels[user.role]}</td>
                          <td data-label="Password" className="px-3 py-3">
                            <form
                              id={`password-${user.id}`}
                              onSubmit={(event) => {
                                event.preventDefault();
                                void changePassword(user);
                              }}
                            >
                              <input
                                className="sr-only"
                                aria-label={`Username for ${user.full_name}`}
                                name="username"
                                autoComplete="username"
                                value={user.username}
                                readOnly
                              />
                              <input
                                aria-label={`New password for ${user.full_name}`}
                                className="field max-w-52"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                placeholder="Set new password"
                                value={passwords[user.id] || ""}
                                onChange={(event) =>
                                  setPasswords((current) => ({
                                    ...current,
                                    [user.id]: event.target.value,
                                  }))
                                }
                              />
                            </form>
                          </td>
                          <td data-label="Actions" className="px-3 py-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                aria-label={`Edit ${user.full_name}`}
                                className="btn-secondary px-3 py-2"
                                onClick={() => beginEdit(user)}
                              >
                                <Edit3 size={14} />
                                Edit
                              </button>
                              <button
                                type="submit"
                                form={`password-${user.id}`}
                                aria-label={`Save password for ${user.full_name}`}
                                className="btn-secondary px-3 py-2"
                                disabled={busyUserId === user.id}
                              >
                                <KeyRound size={14} />
                                Password
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${user.full_name}`}
                                className="btn-danger px-3 py-2"
                                disabled={
                                  busyUserId === user.id ||
                                  user.id === profile?.id
                                }
                                onClick={() => setPendingDelete(user)}
                                title={
                                  user.id === profile?.id
                                    ? "You cannot delete your current account"
                                    : "Delete user"
                                }
                              >
                                <Trash2 size={14} />
                                Delete
                              </button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {profile?.role === "admin" && retentionAudit && (
        <section
          className="glass-panel min-w-0 p-6 xl:col-span-2"
          aria-labelledby="retention-audit-heading"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-600 text-white">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2 id="retention-audit-heading" className="font-semibold">
                Data retention audit
              </h2>
              <p className="text-sm text-slate-500">
                Read-only review of candidate data that may need an approved
                retention decision.
              </p>
            </div>
            <button type="button" className="btn-secondary ml-auto" disabled={retentionExporting} onClick={() => void exportRetentionReview()}>
              {retentionExporting ? "Preparing CSV..." : "Export review CSV"}
            </button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="label">Candidates reviewed</div>
              <div className="mt-1 text-2xl font-semibold">
                {retentionAudit.candidate_count}
              </div>
            </div>
            <div className="rounded-lg bg-brand-100 p-4">
              <div className="label">Potentially stale</div>
              <div className="mt-1 text-2xl font-semibold text-brand-900">
                {retentionAudit.stale_candidate_count}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="label">Retention window</div>
              <div className="mt-1 text-2xl font-semibold">
                {retentionAudit.retention_days}d
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="label">Resume storage</div>
              <div className="mt-1 text-2xl font-semibold">
                {(retentionAudit.resume_bytes / (1024 * 1024)).toFixed(1)} MB
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {formatStorageBytes(retentionAudit.storage_free_bytes)} free of {formatStorageBytes(retentionAudit.storage_total_bytes)}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Capacity target: {formatStorageBytes(capacityTarget)} · {capacityStatus}
              </p>
              {!capacityCompliant && capacityVerified && (
                <p role="alert" className="mt-2 rounded-lg bg-brand-50 px-2.5 py-2 text-xs font-medium leading-5 text-brand-800">
                  Below the planned 50 GB resume-volume minimum. Provision the approved private volume before expanding the library.
                </p>
              )}
              {!capacityVerified && (
                <p role="status" className="mt-2 rounded-lg bg-slate-100 px-2.5 py-2 text-xs font-medium leading-5 text-slate-800">
                  Capacity could not be verified from the API. Treat the 50 GB resume-volume requirement as unmet until the private volume is measured.
                </p>
              )}
            </div>
          </div>
          {retentionAudit.stale_candidates?.length ? (
            <div className="responsive-table-container mt-5 overflow-x-auto rounded-xl border border-slate-100">
              <div className="border-b border-slate-100 bg-slate-50 px-4 py-3 text-sm font-semibold">
                Oldest candidates needing review
              </div>
              <table className="responsive-table w-full min-w-[620px] text-left text-sm">
                <caption className="sr-only">Candidate data retention review records</caption>
                <thead className="table-head">
                  <tr>
                    <th scope="col" className="px-4 py-3">Candidate</th>
                    <th scope="col" className="px-4 py-3">Extraction</th>
                    <th scope="col" className="px-4 py-3">Last activity</th>
                  </tr>
                </thead>
                <tbody>
                  {retentionAudit.stale_candidates
                    .slice(0, 10)
                    .map((candidate) => (
                      <tr
                        key={candidate.id}
                        className="border-b border-slate-50"
                      >
                        <td data-label="Candidate" className="px-4 py-3 font-semibold">
                          {candidate.full_name || "Name needs review"}
                        </td>
                        <td data-label="Extraction" className="px-4 py-3 capitalize text-slate-500">
                          {candidate.extraction_status}
                        </td>
                        <td data-label="Last activity" className="px-4 py-3 text-slate-500">
                          {new Date(
                            candidate.last_activity_at,
                          ).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              {retentionAudit.stale_candidates.length > 10 && (
                <p className="px-4 py-3 text-xs text-slate-500">
                  Showing the 10 oldest of{" "}
                  {retentionAudit.stale_candidates.length} review records
                  returned.
                </p>
              )}
            </div>
          ) : null}
          <p className="mt-4 text-sm text-slate-500">
            Status: review only. Automated deletion or anonymization is disabled
            until an approved retention and legal-hold policy exists.
          </p>
        </section>
      )}
      {profile?.role === "admin" && (
        <section
          className="glass-panel min-w-0 p-6 xl:col-span-2"
          aria-labelledby="audit-activity-heading"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-600 text-white">
              <ScrollText size={20} />
            </div>
            <div>
              <h2 id="audit-activity-heading" className="font-semibold">Audit activity</h2>
              <p className="text-sm text-slate-500">Read-only record of recent administrative and recruitment changes.</p>
            </div>
          </div>
          {auditEvents.length ? (
            <div className="responsive-table-container mt-5 overflow-x-auto rounded-xl border border-slate-100">
              <table className="responsive-table w-full min-w-[760px] text-left text-sm">
                <caption className="sr-only">Recent audit activity</caption>
                <thead className="table-head">
                  <tr>
                    <th scope="col" className="px-4 py-3">Time</th>
                    <th scope="col" className="px-4 py-3">Action</th>
                    <th scope="col" className="px-4 py-3">Entity</th>
                    <th scope="col" className="px-4 py-3">Actor</th>
                  </tr>
                </thead>
                <tbody>
                  {auditEvents.map((event) => (
                    <tr key={event.id} className="border-b border-slate-50">
                      <td data-label="Time" className="px-4 py-3 text-slate-500">{new Date(event.created_at).toLocaleString()}</td>
                      <td data-label="Action" className="px-4 py-3 font-semibold">{event.action}</td>
                      <td data-label="Entity" className="px-4 py-3 capitalize text-slate-500">{event.entity_type.replace(/_/g, " ")}</td>
                      <td data-label="Actor" className="px-4 py-3 text-slate-500">{event.actor_id ? "Authenticated staff" : "Public intake"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-5 rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-500">No audit activity recorded yet.</p>
          )}
        </section>
      )}
      {profile?.role === "admin" && <AdminPresencePanel />}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete user?"
        message={pendingDelete ? `Delete user ${pendingDelete.username}? This cannot be undone.` : ""}
        busy={Boolean(pendingDelete && busyUserId === pendingDelete.id)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void removeUser()}
      />
      <section className="glass-panel min-w-0 p-6">
        <h2 className="font-semibold">Deployment</h2>
        <div className="mt-4 space-y-4 text-sm leading-6 text-slate-600">
          {usesOracleApi ? (
            <>
              <p>
                Production data is served by the Oracle API. Keep PostgreSQL,
                Redis, JWT secrets and resume storage on the private API host.
              </p>
              <div className="break-all rounded-lg bg-ink p-4 font-mono text-xs text-white">
                VITE_API_BASE_URL=https://api.theclosinggap.net
              </div>
              <p>
                The browser receives only the HTTPS API origin; database
                credentials and private resume storage never belong in Vercel or
                the frontend bundle.
              </p>
            </>
          ) : (
            <>
              <p>
                This environment is using its configured continuity API. Keep
                continuity mode temporary and switch to the Oracle origin after
                its readiness check passes.
              </p>
              <div className="break-all rounded-lg bg-ink p-4 font-mono text-xs text-white">
                VITE_API_BASE_URL=https://api.theclosinggap.net
              </div>
              <p>
                Never put database connection strings or JWT secrets in
                browser-exposed variables.
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
