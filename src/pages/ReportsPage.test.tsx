import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReportsPage } from './ReportsPage';

describe('ReportsPage controls', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('exposes names for report filters, dates, and export', () => {
    render(<ReportsPage clients={[]} roles={[]} candidates={[]} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Reports' })).toBeInTheDocument();
    expect(screen.getByLabelText('Report type')).toBeInTheDocument();
    expect(screen.getByLabelText('Filter report by client')).toBeInTheDocument();
    expect(screen.getByLabelText('Filter report by status')).toBeInTheDocument();
    expect(screen.getByLabelText('Report start date')).toBeInTheDocument();
    expect(screen.getByLabelText('Report end date')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export current report as CSV' })).toBeDisabled();
    expect(screen.getByRole('table').querySelector('caption')).toHaveTextContent('Recruitment productivity report');
    expect(screen.getAllByRole('columnheader').every((header) => header.getAttribute('scope') === 'col')).toBe(true);
  });

  it('filters report rows by date and exports the resulting CSV', async () => {
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:report');
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const client = { id: 'client-1', client_name: 'Acme', onboarding_date: '2026-09-01', contact_person: null, contact_email: null, contact_phone: null, client_status: 'Active' as const, notes: null, created_at: '2026-09-01', updated_at: '2026-09-01' };
    const role = { id: 'role-1', client_id: 'client-1', job_title: 'Recruiter', role_received_date: '2026-10-01', budget: '10 LPA', openings: 1, experience_required: '2 years', required_skills: 'Sourcing', job_location: 'Remote', qualifications: null, priority: 'High' as const, role_status: 'Open' as const, job_description: null, internal_notes: null, completion_date: null, created_at: '2026-10-01', updated_at: '2026-10-01' };

    render(<ReportsPage clients={[client]} roles={[role]} candidates={[]} />);
    const exportButton = screen.getByRole('button', { name: 'Export current report as CSV' });
    expect(exportButton).toBeEnabled();
    fireEvent.change(screen.getByLabelText('Report start date'), { target: { value: '2026-10-02' } });
    await waitFor(() => expect(exportButton).toBeDisabled());
    fireEvent.change(screen.getByLabelText('Report start date'), { target: { value: '2026-09-01' } });
    fireEvent.click(exportButton);

    expect(createObjectUrl).toHaveBeenCalledOnce();
    expect(anchorClick).toHaveBeenCalledOnce();
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:report');
  });

  it('loads continuity data for team productivity reports', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation((url: string) => Promise.resolve({
      ok: true,
      json: async () => url.includes('/api/users?team=1') ? { users: [{ id: 'exec-1', username: 'exec', full_name: 'Executive One', role: 'hr_executive' }] } : { candidates: [{ id: 'candidate-1', assigned_to: 'exec-1', status: 'New', date_shared: '2026-10-11' }] },
    })));
    render(<ReportsPage clients={[]} roles={[]} candidates={[]} />);

    fireEvent.change(screen.getByLabelText('Report type'), { target: { value: 'Team Productivity' } });

    expect(await screen.findByText('Executive One')).toBeInTheDocument();
    expect(screen.getAllByText('1').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Export current report as CSV' })).toBeEnabled();
  });
});
