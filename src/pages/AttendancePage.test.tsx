import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AttendancePage } from './AttendancePage';

const api = vi.hoisted(() => ({
  fetchAttendance: vi.fn(),
  saveAttendanceBatch: vi.fn(),
}));

vi.mock('../lib/apiClient', () => api);

describe('AttendancePage daily HR workflow', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('requires a leave remark before sending the attendance update', async () => {
    api.fetchAttendance.mockResolvedValue({ attendance: [{ user_id: 'exec-1', full_name: 'Executive One', username: 'exec1', role: 'hr_executive', attendance_date: '2026-10-11', status: 'Present', remark: null }] });
    render(<AttendancePage />);

    await screen.findByText('Executive One');
    fireEvent.change(screen.getByLabelText('Attendance status for Executive One'), { target: { value: 'Leave' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save all attendance' }));

    expect(await screen.findByText('Leave remark is required for Executive One.')).toBeInTheDocument();
    expect(api.saveAttendanceBatch).not.toHaveBeenCalled();
  });

  it('saves a daily leave record once a remark is provided', async () => {
    api.fetchAttendance.mockResolvedValue({ attendance: [{ user_id: 'exec-1', full_name: 'Executive One', username: 'exec1', role: 'hr_executive', attendance_date: '2026-10-11', status: 'Present', remark: null }] });
    api.saveAttendanceBatch.mockResolvedValue({ status: 'saved' });
    render(<AttendancePage />);

    await screen.findByText('Executive One');
    fireEvent.change(screen.getByLabelText('Attendance status for Executive One'), { target: { value: 'Leave' } });
    fireEvent.change(screen.getByLabelText('Attendance remark for Executive One'), { target: { value: 'Medical leave' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save all attendance' }));

    await waitFor(() => expect(api.saveAttendanceBatch).toHaveBeenCalledWith([{ user_id: 'exec-1', attendance_date: expect.any(String), status: 'Leave', remark: 'Medical leave' }]));
    expect(await screen.findByText('Attendance saved for 1 team member.')).toBeInTheDocument();
  });
});
