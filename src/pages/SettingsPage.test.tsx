import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsPage } from './SettingsPage';
import type { AuthProfile, ManagedUser } from '../lib/apiClient';

const mocks = vi.hoisted(() => ({
  createUser: vi.fn(),
  deleteUser: vi.fn(),
  downloadRetentionAuditCsv: vi.fn(),
  fetchAuditEvents: vi.fn(),
  fetchUsers: vi.fn(),
  fetchRetentionAudit: vi.fn(),
  fetchPresence: vi.fn(),
  updateUser: vi.fn(),
  updateUserPassword: vi.fn(),
}));

vi.mock('../lib/apiClient', () => ({
  createUser: mocks.createUser,
  deleteUser: mocks.deleteUser,
  downloadRetentionAuditCsv: mocks.downloadRetentionAuditCsv,
  fetchAuditEvents: mocks.fetchAuditEvents,
  fetchUsers: mocks.fetchUsers,
  fetchRetentionAudit: mocks.fetchRetentionAudit,
  fetchPresence: mocks.fetchPresence,
  logout: vi.fn(),
  updateUser: mocks.updateUser,
  updateUserPassword: mocks.updateUserPassword,
  usesOracleApi: true,
}));

const admin: AuthProfile = { id: 'admin-1', username: 'admin', full_name: 'Admin User', role: 'admin' };
const users: ManagedUser[] = [
  { id: admin.id, username: admin.username, full_name: 'Admin User', role: admin.role, created_at: '2026-10-01', updated_at: '2026-10-01' },
  { id: 'exec-1', username: 'recruiter', full_name: 'Recruiter User', role: 'hr_executive', created_at: '2026-10-01', updated_at: '2026-10-01' },
];

describe('SettingsPage admin controls', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    mocks.fetchPresence.mockResolvedValue({ users: [] });
    mocks.fetchAuditEvents.mockResolvedValue([]);
  });

  it('prevents self-delete while allowing admin password updates for managed users', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({ retention_days: 730, cutoff_at: '2024-10-01T00:00:00Z', candidate_count: 12, stale_candidate_count: 3, resume_bytes: 5242880, storage_free_bytes: 60 * 1024 * 1024 * 1024, storage_total_bytes: 100 * 1024 * 1024 * 1024, action: 'review_only', deletion_enabled: false });
    mocks.updateUserPassword.mockResolvedValue({ user: users[1] });
    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Access' })).toBeInTheDocument();
    expect(await screen.findByText('Recruiter User')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Data retention audit' })).toBeInTheDocument();
    expect(screen.getByText('Potentially stale')).toBeInTheDocument();
    expect(screen.getByText('60.0 GB free of 100.0 GB')).toBeInTheDocument();
    expect(screen.getByText('Managed staff users')).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').every((header) => header.getAttribute('scope') === 'col')).toBe(true);
    expect(screen.getByRole('table', { name: 'Managed staff users' }).parentElement).toHaveClass('responsive-table-container');
    expect(screen.getByRole('button', { name: 'Delete Admin User' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete Recruiter User' })).toBeEnabled();
    expect(screen.getByLabelText('Username for Recruiter User')).toHaveValue('recruiter');
    expect(screen.getByLabelText('New password for Recruiter User')).toHaveAttribute('autocomplete', 'new-password');

    fireEvent.change(screen.getByLabelText('New password for Recruiter User'), { target: { value: 'admin-set-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save password for Recruiter User' }));

    expect(mocks.updateUserPassword).toHaveBeenCalledWith('exec-1', 'admin-set-password');
    expect(await screen.findByText('Password updated for recruiter.')).toBeInTheDocument();
  });

  it('keeps the entered password available when the password update fails', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({ retention_days: 730, cutoff_at: '2024-10-01T00:00:00Z', candidate_count: 12, stale_candidate_count: 0, resume_bytes: 5242880, action: 'review_only', deletion_enabled: false });
    mocks.updateUserPassword.mockRejectedValue(new Error('Password update failed.'));
    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    expect(await screen.findByText('Recruiter User')).toBeInTheDocument();
    const password = screen.getByLabelText('New password for Recruiter User');
    fireEvent.change(password, { target: { value: 'retry-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save password for Recruiter User' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Password update failed.');
    expect(screen.getByLabelText('New password for Recruiter User')).toHaveValue('retry-password');
  });

  it('renders the bounded stale-candidate review list for admins', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({
      retention_days: 730,
      cutoff_at: '2024-10-01T00:00:00Z',
      candidate_count: 12,
      stale_candidate_count: 1,
      stale_candidates: [{ id: 'candidate-1', full_name: 'Stale Candidate', extraction_status: 'complete', last_activity_at: '2024-01-01T00:00:00Z' }],
      resume_bytes: 5242880,
      action: 'review_only',
      deletion_enabled: false,
    });

    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    expect(await screen.findByText('Oldest candidates needing review')).toBeInTheDocument();
    expect(screen.getByText('Stale Candidate')).toBeInTheDocument();
    expect(screen.getByText('complete')).toBeInTheDocument();
    expect(screen.getByText('Candidate data retention review records')).toBeInTheDocument();
  });

  it('downloads the read-only retention review CSV without changing the audit state', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({
      retention_days: 730,
      cutoff_at: '2024-10-01T00:00:00Z',
      candidate_count: 12,
      stale_candidate_count: 1,
      stale_candidates: [{ id: 'candidate-1', full_name: 'Stale Candidate', extraction_status: 'complete', last_activity_at: '2024-01-01T00:00:00Z' }],
      resume_bytes: 5242880,
      action: 'review_only',
      deletion_enabled: false,
    });
    mocks.downloadRetentionAuditCsv.mockResolvedValue(new Blob(['candidate_id,full_name\n'], { type: 'text/csv' }));
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:retention');
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Export review CSV' }));

    await waitFor(() => expect(mocks.downloadRetentionAuditCsv).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(createObjectUrl).toHaveBeenCalledWith(expect.any(Blob)));
    expect(click).toHaveBeenCalled();
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:retention');
    expect(await screen.findByText('Retention review CSV downloaded.')).toBeInTheDocument();
  });

  it('warns admins when the reported resume volume is below the planned minimum', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({
      retention_days: 730,
      cutoff_at: '2024-10-01T00:00:00Z',
      candidate_count: 12,
      stale_candidate_count: 0,
      resume_bytes: 5242880,
      storage_free_bytes: 9 * 1024 * 1024 * 1024,
      storage_total_bytes: 30 * 1024 * 1024 * 1024,
      action: 'review_only',
      deletion_enabled: false,
    });

    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Below the planned 50 GB resume-volume minimum.');
  });

  it('does not show an unverified storage capacity as compliant', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({
      retention_days: 730,
      cutoff_at: '2024-10-01T00:00:00Z',
      candidate_count: 12,
      stale_candidate_count: 0,
      resume_bytes: 5242880,
      action: 'review_only',
      deletion_enabled: false,
    });

    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    expect(await screen.findByText('Capacity target: 50.0 GB · Not verified')).toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent('Capacity could not be verified from the API.');
  });

  it('does not render admin user management for non-admin roles', () => {
    render(<SettingsPage profile={{ ...admin, role: 'hr_lead' }} onLogout={vi.fn()} />);

    expect(screen.queryByText('User management')).not.toBeInTheDocument();
    expect(mocks.fetchUsers).not.toHaveBeenCalled();
    expect(mocks.fetchPresence).not.toHaveBeenCalled();
  });

  it('allows an admin to edit a managed user identity, role and password', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({ retention_days: 730, cutoff_at: '2024-10-01T00:00:00Z', candidate_count: 12, stale_candidate_count: 3, resume_bytes: 5242880, action: 'review_only', deletion_enabled: false });
    mocks.updateUser.mockResolvedValue({ user: { ...users[1], username: 'updated.recruiter', full_name: 'Updated Recruiter', role: 'hr_lead' } });
    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    expect(await screen.findByText('Recruiter User')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Recruiter User' }));
    expect(screen.getByLabelText('Edit password for Recruiter User')).toHaveAttribute('autocomplete', 'new-password');
    fireEvent.change(screen.getByLabelText('Edit full name for Recruiter User'), { target: { value: 'Updated Recruiter' } });
    fireEvent.change(screen.getByLabelText('Edit username for Recruiter User'), { target: { value: 'updated.recruiter' } });
    fireEvent.change(screen.getByLabelText('Edit access level for Recruiter User'), { target: { value: 'hr_lead' } });
    fireEvent.change(screen.getByLabelText('Edit password for Recruiter User'), { target: { value: 'admin-set' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes for Recruiter User' }));

    expect(mocks.updateUser).toHaveBeenCalledWith('exec-1', { full_name: 'Updated Recruiter', username: 'updated.recruiter', role: 'hr_lead', password: 'admin-set' });
    expect(await screen.findByText('User updated.recruiter updated.')).toBeInTheDocument();
  });

  it('keeps the edit form open and shows the API error when a username is already taken', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({ retention_days: 730, cutoff_at: '2024-10-01T00:00:00Z', candidate_count: 12, stale_candidate_count: 0, resume_bytes: 5242880, action: 'review_only', deletion_enabled: false });
    mocks.updateUser.mockRejectedValue(new Error('That username is already in use.'));
    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    expect(await screen.findByText('Recruiter User')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Recruiter User' }));
    fireEvent.change(screen.getByLabelText('Edit username for Recruiter User'), { target: { value: 'admin' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes for Recruiter User' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('That username is already in use.');
    expect(screen.getByLabelText('Edit username for Recruiter User')).toHaveValue('admin');
    expect(screen.getByRole('button', { name: 'Save changes for Recruiter User' })).toBeInTheDocument();
  });

  it('keeps a user in the list when deletion is rejected by the API', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({ retention_days: 730, cutoff_at: '2024-10-01T00:00:00Z', candidate_count: 12, stale_candidate_count: 0, resume_bytes: 5242880, action: 'review_only', deletion_enabled: false });
    mocks.deleteUser.mockRejectedValue(new Error('Cannot delete a user with attendance history.'));
    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    expect(await screen.findByText('Recruiter User')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Recruiter User' }));
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot delete a user with attendance history.');
    expect(screen.getByText('Recruiter User')).toBeInTheDocument();
  });

  it('trims new user identity fields and rejects blank identity before calling the API', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({ retention_days: 730, cutoff_at: '2024-10-01T00:00:00Z', candidate_count: 12, stale_candidate_count: 3, resume_bytes: 5242880, action: 'review_only', deletion_enabled: false });
    mocks.createUser.mockResolvedValue({ user: { id: 'lead-1', username: 'new.lead', full_name: 'New Lead', role: 'hr_lead' } });
    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    expect(screen.getByRole('textbox', { name: 'New user full name' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'New user username' })).toBeInTheDocument();
    expect(screen.getByLabelText('New user password')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: '  New Lead  ' } });
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: '  new.lead  ' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: '  admin-chosen  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create user' }));

    expect(mocks.createUser).toHaveBeenCalledWith({ full_name: 'New Lead', username: 'new.lead', password: '  admin-chosen  ', role: 'hr_executive' });
    expect(await screen.findByText('User new.lead created.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create user' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Full name, username, and password are required.');
    expect(mocks.createUser).toHaveBeenCalledTimes(1);
  });

  it('shows a duplicate-username error without clearing the create-user form', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({ retention_days: 730, cutoff_at: '2024-10-01T00:00:00Z', candidate_count: 12, stale_candidate_count: 0, resume_bytes: 5242880, action: 'review_only', deletion_enabled: false });
    mocks.createUser.mockRejectedValue(new Error('That username is already in use.'));
    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'New Recruiter' } });
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'admin' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'admin-set' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create user' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('That username is already in use.');
    expect(screen.getByLabelText('Full name')).toHaveValue('New Recruiter');
    expect(screen.getByLabelText('Username')).toHaveValue('admin');
    expect(screen.getByLabelText('Password')).toHaveValue('admin-set');
  });

  it('rejects blank edited identity before calling the API', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({ retention_days: 730, cutoff_at: '2024-10-01T00:00:00Z', candidate_count: 12, stale_candidate_count: 3, resume_bytes: 5242880, action: 'review_only', deletion_enabled: false });
    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    expect(await screen.findByText('Recruiter User')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Recruiter User' }));
    fireEvent.change(screen.getByLabelText('Edit username for Recruiter User'), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes for Recruiter User' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Full name and username cannot be blank.');
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it('keeps user management available when the optional retention audit fails', async () => {
    mocks.fetchUsers.mockResolvedValue({ users });
    mocks.fetchRetentionAudit.mockRejectedValue(new Error('Retention service unavailable'));
    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    expect(await screen.findByText('Recruiter User')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Data retention audit' })).not.toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('Retention service unavailable');
  });

  it('retries an Admin Settings load failure without losing the workspace', async () => {
    mocks.fetchUsers
      .mockRejectedValueOnce(new Error('User service unavailable'))
      .mockResolvedValueOnce({ users });
    mocks.fetchRetentionAudit.mockResolvedValue({ retention_days: 730, cutoff_at: '2024-10-01T00:00:00Z', candidate_count: 12, stale_candidate_count: 0, resume_bytes: 5242880, action: 'review_only', deletion_enabled: false });
    render(<SettingsPage profile={admin} onLogout={vi.fn()} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Retry loading settings' }));
    expect(await screen.findByText('Recruiter User')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry loading settings' })).not.toBeInTheDocument();
    expect(mocks.fetchUsers).toHaveBeenCalledTimes(2);
  });
});
