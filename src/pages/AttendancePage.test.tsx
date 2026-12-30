import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AttendancePage } from './AttendancePage';
import { holidays } from '../data/holidays';
const api = vi.hoisted(() => ({ fetchSelfAttendance: vi.fn(), saveSelfAttendance: vi.fn(), fetchAttendanceReview: vi.fn(), approveAttendanceBatch: vi.fn() }));
vi.mock('../lib/apiClient', () => api);
describe('Attendance calendar workflow', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks(); vi.useRealTimers(); });
  it('keeps the complete 2027 holiday and restricted-holiday calendar', () => {
    expect(holidays).toEqual({
      '2027-01-01': 'New Year Day', '2027-01-26': 'Republic Day', '2027-03-10': 'Ramzan',
      '2027-03-25': 'Maundy Thursday (RH)', '2027-03-26': 'Good Friday', '2027-04-15': 'Vishu',
      '2027-05-01': 'May Day', '2027-05-17': 'Bakrid', '2027-06-15': 'Muharam',
      '2027-08-02': 'Karkadaka Vavu (RH)', '2027-09-13': 'Third Onam', '2027-09-14': 'Fourth Onam',
      '2027-09-15': 'Sree Narayana Jayanthi', '2027-10-02': 'Gandhi Jayanthi',
      '2027-10-28': 'Deepavali', '2027-12-25': 'Christmas',
    });
  });
  it('loads an executive month calendar and requires leave remarks', async () => {
    api.fetchSelfAttendance.mockResolvedValue({ attendance: [] });
    render(<AttendancePage role="hr_executive" />);
    expect(screen.getByText('My attendance')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'My attendance' })).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: 'Your attendance' })).toHaveAttribute('aria-labelledby', 'my-calendar-heading');
    expect(screen.getByRole('heading', { name: 'Your attendance' })).toHaveAttribute('id', 'my-calendar-heading');
    fireEvent.click(screen.getAllByRole('button', { name: /Not marked/i })[0]);
    fireEvent.change(screen.getByLabelText('My attendance status'), { target: { value: 'Leave' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit for approval' }));
    expect(await screen.findByText('A leave remark is required.')).toBeInTheDocument();
    expect(api.saveSelfAttendance).not.toHaveBeenCalled();
  });
  it('announces calendar loading without removing the calendar structure', () => {
    api.fetchSelfAttendance.mockReturnValue(new Promise(() => undefined));
    render(<AttendancePage role="hr_executive" />);
    expect(screen.getByRole('status', { name: 'Loading attendance calendar' })).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: 'Your attendance' })).toBeInTheDocument();
  });
  it('announces the HR Lead calendar loading state', () => {
    api.fetchAttendanceReview.mockReturnValue(new Promise(() => undefined));
    render(<AttendancePage role="hr_lead" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Attendance approvals' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Loading attendance calendar' })).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: 'Select a team member' })).toBeInTheDocument();
  });
  it('retries an executive attendance load failure in place', async () => {
    api.fetchSelfAttendance
      .mockRejectedValueOnce(new Error('Attendance API unavailable'))
      .mockResolvedValueOnce({ attendance: [] });
    render(<AttendancePage role="hr_executive" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Retry loading attendance' }));
    expect(await screen.findByText('My attendance')).toBeInTheDocument();
    expect(api.fetchSelfAttendance).toHaveBeenCalledTimes(2);
  });
  it('retries an HR Lead attendance review load failure in place', async () => {
    api.fetchAttendanceReview
      .mockRejectedValueOnce(new Error('Review API unavailable'))
      .mockResolvedValueOnce({ members: [], attendance: [] });
    render(<AttendancePage role="hr_lead" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Retry loading attendance' }));
    expect(await screen.findByText('Attendance approvals')).toBeInTheDocument();
    expect(api.fetchAttendanceReview).toHaveBeenCalledTimes(2);
  });
  it('names both half-day variants in the attendance legend', async () => {
    api.fetchSelfAttendance.mockResolvedValue({ attendance: [] });
    render(<AttendancePage role="hr_executive" />);
    expect(await screen.findByLabelText('Attendance legend')).toHaveTextContent('1st half');
    expect(screen.getByLabelText('Attendance legend')).toHaveTextContent('2nd half');
  });
  it('uses compact brand accents instead of rectangular selection rings', async () => {
    api.fetchSelfAttendance.mockResolvedValue({ attendance: [] });
    render(<AttendancePage role="hr_executive" />);
    fireEvent.click((await screen.findAllByRole('button', { name: /Not marked/i }))[0]);

    const selectedDay = document.querySelector('button[data-calendar-day][aria-pressed="true"]');
    expect(selectedDay).toBeInTheDocument();
    expect(selectedDay).not.toHaveClass('ring-2', 'ring-offset-2');

    const present = within(screen.getByRole('group', { name: 'Attendance status choices' })).getByRole('button', { name: 'Present' });
    fireEvent.click(present);
    expect(present).toHaveAttribute('aria-pressed', 'true');
    expect(present).not.toHaveClass('ring-2', 'ring-offset-2');
  });
  it('distinguishes restricted holidays from regular holidays in the calendar', async () => {
    api.fetchSelfAttendance.mockResolvedValue({ attendance: [] });
    render(<AttendancePage role="hr_executive" />);
    fireEvent.change(screen.getByLabelText('Attendance year'), { target: { value: '2027' } });
    fireEvent.change(screen.getByLabelText('Attendance month'), { target: { value: '3' } });
    expect(await screen.findByLabelText('Attendance legend')).toHaveTextContent('Restricted holiday');
    expect(screen.getByRole('button', { name: /25 March 2027.*Holiday/ })).toHaveAttribute('data-holiday-type', 'restricted');
    expect(screen.getByRole('button', { name: /26 March 2027.*Holiday/ })).toHaveAttribute('data-holiday-type', 'regular');
  });
  it('submits executive attendance for lead approval', async () => {
    api.fetchSelfAttendance.mockResolvedValue({ attendance: [] }); api.saveSelfAttendance.mockResolvedValue({});
    render(<AttendancePage role="hr_executive" />);
    fireEvent.click((await screen.findAllByRole('button', { name: /Not marked/i }))[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Submit for approval' }));
    await waitFor(() => expect(api.saveSelfAttendance).toHaveBeenCalled());
    expect(screen.getByRole('status')).toHaveTextContent('Attendance submitted for HR Lead approval.');
  });
  it('opens the current day by default for a daily check-in', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 28));
    api.fetchSelfAttendance.mockResolvedValue({ attendance: [] });
    render(<AttendancePage role="hr_executive" />);
    await vi.runAllTimersAsync();
    expect(screen.getByText('December 28')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit for approval' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /28 December 2026/ })).toHaveAttribute('aria-current', 'date');
  });
  it('Today restores the current-date record after browsing another month', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 28));
    api.fetchSelfAttendance.mockImplementation(async (year: number, month: number) => ({ attendance: year === 2026 && month === 12 ? [{ user_id: 'e1', attendance_date: '2026-12-28', status: 'Leave', remark: 'Family leave', approval_status: 'pending', approval_remark: null }] : [] }));
    render(<AttendancePage role="hr_executive" />);
    expect(screen.getByText('My attendance')).toBeInTheDocument();
    await vi.runAllTimersAsync();
    expect(screen.getByRole('button', { name: /28 December 2026.*Leave/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Attendance year'), { target: { value: '2027' } });
    fireEvent.change(screen.getByLabelText('Attendance month'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(screen.getByLabelText('My attendance status')).toHaveValue('Leave');
  });
  it('shows review actions to HR Lead and approves a pending record', async () => {
    const row = { user_id: 'e1', attendance_date: '2027-01-02', status: 'Present', remark: null, approval_status: 'pending', approval_remark: null };
    api.fetchAttendanceReview.mockResolvedValue({ members: [{ user_id: 'e1', full_name: 'Executive One', username: 'exec1', role: 'hr_executive' }], attendance: [row] }); api.approveAttendanceBatch.mockResolvedValue({ saved: 1 });
    render(<AttendancePage role="hr_lead" />);
    fireEvent.change(screen.getByLabelText('Attendance year'), { target: { value: '2027' } });
    fireEvent.change(screen.getByLabelText('Attendance month'), { target: { value: '1' } });
    fireEvent.click(await screen.findByRole('button', { name: /Executive One 2 January 2027 · Present/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(api.approveAttendanceBatch).toHaveBeenCalledWith([{ user_id: 'e1', attendance_date: '2027-01-02', approval_status: 'approved', approval_remark: null }]));
  });

  it('gives HR Lead a focused member workspace and visible review queue', async () => {
    const row = { user_id: 'e1', attendance_date: '2027-01-02', status: 'Leave', remark: 'Family leave', approval_status: 'pending', approval_remark: null };
    api.fetchAttendanceReview.mockResolvedValue({ members: [{ user_id: 'e1', full_name: 'Executive One', username: 'exec1', role: 'hr_executive' }], attendance: [row] });
    render(<AttendancePage role="hr_lead" />);

    expect(await screen.findByText('Monthly review workspace')).toBeInTheDocument();
    expect(screen.getByText('Reviewing Executive One')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Review Executive One' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Approval queue')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Executive One.*2027-01-02.*Leave/ }));
    expect(screen.getByText('Family leave')).toBeInTheDocument();
  });

  it('lets HR Lead approve directly from the queue without opening the calendar first', async () => {
    const row = { user_id: 'e1', attendance_date: '2027-01-02', status: 'Present', remark: null, approval_status: 'pending', approval_remark: null };
    api.fetchAttendanceReview.mockResolvedValue({ members: [{ user_id: 'e1', full_name: 'Executive One', username: 'exec1', role: 'hr_executive' }], attendance: [row] }); api.approveAttendanceBatch.mockResolvedValue({ saved: 1 });
    render(<AttendancePage role="hr_lead" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Approve this submission for Executive One' }));
    await waitFor(() => expect(api.approveAttendanceBatch).toHaveBeenCalledWith([{ user_id: 'e1', attendance_date: '2027-01-02', approval_status: 'approved', approval_remark: null }]));
  });

  it('lets HR Lead approve the complete pending queue with one action', async () => {
    const rows = [
      { user_id: 'e1', attendance_date: '2027-01-02', status: 'Present', remark: null, approval_status: 'pending', approval_remark: null },
      { user_id: 'e2', attendance_date: '2027-01-03', status: 'Leave', remark: 'Family leave', approval_status: 'pending', approval_remark: null },
    ];
    api.fetchAttendanceReview.mockResolvedValue({ members: [{ user_id: 'e1', full_name: 'Executive One', username: 'exec1', role: 'hr_executive' }, { user_id: 'e2', full_name: 'Executive Two', username: 'exec2', role: 'hr_executive' }], attendance: rows });
    api.approveAttendanceBatch.mockResolvedValue({ saved: 2 });
    render(<AttendancePage role="hr_lead" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Approve all pending attendance' }));
    await waitFor(() => expect(api.approveAttendanceBatch).toHaveBeenCalledWith([
      { user_id: 'e1', attendance_date: '2027-01-02', approval_status: 'approved', approval_remark: null },
      { user_id: 'e2', attendance_date: '2027-01-03', approval_status: 'approved', approval_remark: null },
    ]));
    expect(screen.getByRole('status')).toHaveTextContent('2 attendance submissions approved.');
  });

  it('keeps the pending queue available when batch approval fails', async () => {
    const row = { user_id: 'e1', attendance_date: '2027-01-02', status: 'Present', remark: null, approval_status: 'pending', approval_remark: null };
    api.fetchAttendanceReview.mockResolvedValue({ members: [{ user_id: 'e1', full_name: 'Executive One', username: 'exec1', role: 'hr_executive' }], attendance: [row] });
    api.approveAttendanceBatch.mockRejectedValue(new Error('Attendance approval service unavailable'));
    render(<AttendancePage role="hr_lead" />);

    const approveAll = await screen.findByRole('button', { name: 'Approve all pending attendance' });
    fireEvent.click(approveAll);

    expect(await screen.findByRole('alert')).toHaveTextContent('Attendance approval service unavailable');
    expect(screen.getByRole('button', { name: 'Approve all pending attendance' })).toBeEnabled();
    expect(screen.getByText('1 waiting')).toBeInTheDocument();
  });

  it('lets HR Lead return a pending submission for update', async () => {
    const row = { user_id: 'e1', attendance_date: '2027-01-02', status: 'Leave', remark: 'Family leave', approval_status: 'pending', approval_remark: null };
    api.fetchAttendanceReview.mockResolvedValue({ members: [{ user_id: 'e1', full_name: 'Executive One', username: 'exec1', role: 'hr_executive' }], attendance: [row] });
    api.approveAttendanceBatch.mockResolvedValue({ saved: 1 });
    render(<AttendancePage role="hr_lead" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Return this submission for Executive One' }));
    await waitFor(() => expect(api.approveAttendanceBatch).toHaveBeenCalledWith([{ user_id: 'e1', attendance_date: '2027-01-02', approval_status: 'rejected', approval_remark: null }]));
    expect(screen.getByRole('status')).toHaveTextContent('Attendance returned for update.');
  });

  it('lets HR Lead switch members from quick cards and exposes approval state on calendar cells', async () => {
    const rows = [
      { user_id: 'e1', attendance_date: '2027-01-02', status: 'Present', remark: null, approval_status: 'approved', approval_remark: null },
      { user_id: 'e2', attendance_date: '2027-01-03', status: 'Leave', remark: 'Personal leave', approval_status: 'pending', approval_remark: null },
    ];
    api.fetchAttendanceReview.mockResolvedValue({
      members: [
        { user_id: 'e1', full_name: 'Executive One', username: 'exec1', role: 'hr_executive' },
        { user_id: 'e2', full_name: 'Executive Two', username: 'exec2', role: 'hr_executive' },
      ],
      attendance: rows,
    });
    render(<AttendancePage role="hr_lead" />);

    fireEvent.change(screen.getByLabelText('Attendance year'), { target: { value: '2027' } });
    fireEvent.change(screen.getByLabelText('Attendance month'), { target: { value: '1' } });
    expect(await screen.findByTitle('Present · Approved')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Review Executive Two' }));
    expect(screen.getByRole('heading', { name: 'Executive Two' })).toBeInTheDocument();
    expect(screen.getByTitle('Leave · Awaiting approval')).toBeInTheDocument();
  });

  it('keeps the HR Lead calendar guidance aligned to the selected year', async () => {
    api.fetchAttendanceReview.mockResolvedValue({ members: [], attendance: [] });
    render(<AttendancePage role="hr_lead" />);
    expect(await screen.findByText(/Weekends and 2026 holidays remain visible/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Attendance year'), { target: { value: '2027' } });
    expect(await screen.findByText(/Weekends and 2027 holidays remain visible/)).toBeInTheDocument();
  });
  it('lets HR Lead return to the current month from the review header', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 28));
    api.fetchAttendanceReview.mockResolvedValue({ members: [], attendance: [] });
    render(<AttendancePage role="hr_lead" />);
    fireEvent.change(screen.getByLabelText('Attendance year'), { target: { value: '2027' } });
    fireEvent.change(screen.getByLabelText('Attendance month'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Go to current month' }));
    expect(screen.getByLabelText('Attendance year')).toHaveValue('2026');
    expect(screen.getByLabelText('Attendance month')).toHaveValue('12');
  });

  it('keeps 2027 available in the year selector when the current year moves on', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2028, 0, 2));
    api.fetchSelfAttendance.mockResolvedValue({ attendance: [] });
    render(<AttendancePage role="hr_executive" />);
    expect(screen.getByLabelText('Attendance year')).toHaveDisplayValue('2028');
    expect(screen.getByRole('option', { name: '2027' })).toBeInTheDocument();
  });
});
