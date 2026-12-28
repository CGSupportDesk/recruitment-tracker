import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AttendancePage } from './AttendancePage';
const api = vi.hoisted(() => ({ fetchSelfAttendance: vi.fn(), saveSelfAttendance: vi.fn(), fetchAttendanceReview: vi.fn(), approveAttendanceBatch: vi.fn() }));
vi.mock('../lib/apiClient', () => api);
describe('Attendance calendar workflow', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks(); });
  it('loads an executive month calendar and requires leave remarks', async () => {
    api.fetchSelfAttendance.mockResolvedValue({ attendance: [] });
    render(<AttendancePage role="hr_executive" />);
    expect(await screen.findByText('My attendance')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /unmarked/i })[0]);
    fireEvent.change(screen.getByLabelText('My attendance status'), { target: { value: 'Leave' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit for approval' }));
    expect(await screen.findByText('A leave remark is required.')).toBeInTheDocument();
    expect(api.saveSelfAttendance).not.toHaveBeenCalled();
  });
  it('submits executive attendance for lead approval', async () => {
    api.fetchSelfAttendance.mockResolvedValue({ attendance: [] }); api.saveSelfAttendance.mockResolvedValue({});
    render(<AttendancePage role="hr_executive" />);
    fireEvent.click((await screen.findAllByRole('button', { name: /unmarked/i }))[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Submit for approval' }));
    await waitFor(() => expect(api.saveSelfAttendance).toHaveBeenCalled());
    expect(await screen.findByText('Attendance submitted for HR Lead approval.')).toBeInTheDocument();
  });
  it('shows review actions to HR Lead and approves a pending record', async () => {
    const row = { user_id: 'e1', attendance_date: '2027-01-02', status: 'Present', remark: null, approval_status: 'pending', approval_remark: null };
    api.fetchAttendanceReview.mockResolvedValue({ members: [{ user_id: 'e1', full_name: 'Executive One', username: 'exec1', role: 'hr_executive' }], attendance: [row] }); api.approveAttendanceBatch.mockResolvedValue({ saved: 1 });
    render(<AttendancePage role="hr_lead" />);
    fireEvent.change(screen.getByLabelText('Attendance year'), { target: { value: '2027' } });
    fireEvent.change(screen.getByLabelText('Attendance month'), { target: { value: '1' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Executive One 2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(api.approveAttendanceBatch).toHaveBeenCalledWith([{ user_id: 'e1', attendance_date: '2027-01-02', approval_status: 'approved', approval_remark: null }]));
  });
});
