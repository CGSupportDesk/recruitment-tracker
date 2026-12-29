import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlacementsPage } from './PlacementsPage';

const api = vi.hoisted(() => ({
  createOraclePlacement: vi.fn(),
  fetchOracleApplications: vi.fn(),
  fetchOraclePlacements: vi.fn(),
  updateOraclePlacement: vi.fn(),
}));

vi.mock('../lib/apiClient', () => api);

describe('PlacementsPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('exposes labeled creation controls and a clear empty state', async () => {
    api.fetchOracleApplications.mockResolvedValue({ applications: [] });
    api.fetchOraclePlacements.mockResolvedValue({ placements: [] });
    render(<PlacementsPage />);

    expect(await screen.findByLabelText('Application for new placement')).toBeInTheDocument();
    expect(screen.getByLabelText('Status for new placement')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create placement record' })).toBeDisabled();
    expect(screen.getByText('No placement records yet.')).toBeInTheDocument();
  });

  it('navigates placement pages when the API reports more than one page', async () => {
    api.fetchOracleApplications.mockResolvedValue({ applications: [] });
    api.fetchOraclePlacements.mockImplementation(({ page }: { page: number }) => Promise.resolve({
      placements: [{ id: `placement-${page}`, candidate_id: `candidate-${page}`, role_id: `role-${page}`, client_id: null, status: 'Placed', invoice_status: 'Paid' }],
      total: 51,
      page,
      page_size: 50,
    }));
    render(<PlacementsPage />);

    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next placement page' }));

    await waitFor(() => expect(api.fetchOraclePlacements).toHaveBeenCalledWith({ page: 2, page_size: 50 }));
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next placement page' })).toBeDisabled();
  });

  it('creates a placement from an application and refreshes the records', async () => {
    api.fetchOracleApplications.mockResolvedValue({ applications: [{ id: 'application-1', candidate_id: 'candidate-1', candidate_name: 'Candidate One', role_id: 'role-1', role_title: 'Recruiter' }] });
    api.fetchOraclePlacements.mockResolvedValue({ placements: [] });
    api.createOraclePlacement.mockResolvedValue({ placement: { id: 'placement-1' } });
    render(<PlacementsPage />);

    await screen.findByRole('option', { name: /Candidate One/ });
    fireEvent.change(screen.getByLabelText('Application for new placement'), { target: { value: 'application-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create placement record' }));

    await waitFor(() => expect(api.createOraclePlacement).toHaveBeenCalledWith({ candidate_id: 'candidate-1', role_id: 'role-1', status: 'Offer extended' }));
    expect(await screen.findByText('Placement record created.')).toBeInTheDocument();
  });

  it('saves placement lifecycle and invoice fields as typed values', async () => {
    const placement = {
      id: 'placement-1', candidate_id: 'candidate-1', role_id: 'role-1', client_id: 'client-1', status: 'Offer extended',
      offer_date: null, joining_date: null, placement_date: null, replacement_until: null, salary: null, fee_amount: null,
      invoice_number: null, invoice_status: 'Not invoiced', invoice_date: null, payment_due_date: null, payment_received_date: null,
      payment_amount: null, notes: null,
    } as const;
    api.fetchOracleApplications.mockResolvedValue({ applications: [{ id: 'application-1', candidate_id: 'candidate-1', candidate_name: 'Candidate One', role_id: 'role-1', role_title: 'Recruiter' }] });
    api.fetchOraclePlacements.mockResolvedValue({ placements: [placement] });
    api.updateOraclePlacement.mockResolvedValue({ placement: { ...placement, status: 'Placed', invoice_status: 'Sent', fee_amount: 2500 } });
    render(<PlacementsPage />);

    await screen.findByText('Candidate One');
    fireEvent.click(screen.getByRole('button', { name: /Candidate One/ }));
    fireEvent.change(screen.getByLabelText('Fee amount'), { target: { value: '2500' } });
    fireEvent.change(screen.getByText('Status', { selector: 'span' }).nextElementSibling!, { target: { value: 'Placed' } });
    fireEvent.change(screen.getByText('Invoice status', { selector: 'span' }).nextElementSibling!, { target: { value: 'Sent' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save placement changes' }));

    await waitFor(() => expect(api.updateOraclePlacement).toHaveBeenCalledWith('placement-1', expect.objectContaining({ status: 'Placed', invoice_status: 'Sent', fee_amount: 2500 })));
    expect(await screen.findByText('Placement record updated.')).toBeInTheDocument();
  });

  it('keeps the selected placement available when an update is rejected', async () => {
    const placement = {
      id: 'placement-1', candidate_id: 'candidate-1', role_id: 'role-1', client_id: 'client-1', status: 'Offer extended',
      offer_date: null, joining_date: null, placement_date: null, replacement_until: null, salary: null, fee_amount: null,
      invoice_number: null, invoice_status: 'Not invoiced', invoice_date: null, payment_due_date: null, payment_received_date: null,
      payment_amount: null, notes: null,
    } as const;
    api.fetchOracleApplications.mockResolvedValue({ applications: [{ id: 'application-1', candidate_id: 'candidate-1', candidate_name: 'Candidate One', role_id: 'role-1', role_title: 'Recruiter' }] });
    api.fetchOraclePlacements.mockResolvedValue({ placements: [placement] });
    api.updateOraclePlacement.mockRejectedValue(new Error('Placement update rejected'));
    render(<PlacementsPage />);

    await screen.findByText('Candidate One');
    fireEvent.click(screen.getByRole('button', { name: /Candidate One/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save placement changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Placement update rejected');
    expect(screen.getByRole('heading', { name: 'Update placement' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save placement changes' })).toBeEnabled();
  });

  it('keeps placement records visible when the application queue is unavailable', async () => {
    api.fetchOracleApplications.mockRejectedValue(new Error('Application queue unavailable'));
    api.fetchOraclePlacements.mockResolvedValue({ placements: [{ id: 'placement-2', candidate_id: 'candidate-2', role_id: 'role-2', client_id: null, status: 'Placed', invoice_status: 'Paid' }] });
    render(<PlacementsPage />);

    expect(await screen.findByText('Placed')).toBeInTheDocument();
    expect(screen.getByText('Application queue unavailable')).toBeInTheDocument();
  });

  it('announces a placement load failure as an alert', async () => {
    api.fetchOracleApplications.mockResolvedValue({ applications: [] });
    api.fetchOraclePlacements.mockRejectedValue(new Error('Placement service unavailable'));
    render(<PlacementsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Placement service unavailable');
  });
});
