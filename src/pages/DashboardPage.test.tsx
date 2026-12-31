import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { DashboardPage } from './DashboardPage';

vi.mock('recharts', () => {
  const chart = (props: { children?: import('react').ReactNode }) => <div>{props.children}</div>;
  const lineChart = (props: { data?: Array<{ month: string }>; children?: import('react').ReactNode }) => <div data-testid="line-chart" data-months={props.data?.map((item) => item.month).join('|')}>{props.children}</div>;
  const labelList = (props: { dataKey?: string }) => <span data-testid={`numeric-label-${props.dataKey}`}>{props.dataKey} value</span>;
  return {
    Bar: chart,
    BarChart: chart,
    CartesianGrid: () => null,
    Cell: () => null,
    LabelList: labelList,
    Legend: () => null,
    Line: chart,
    LineChart: lineChart,
    Pie: chart,
    PieChart: chart,
    ResponsiveContainer: chart,
    Tooltip: () => null,
    XAxis: () => null,
    YAxis: () => null,
  };
});

describe('DashboardPage charts', () => {
  afterEach(() => cleanup());

  it('renders numeric label contracts and named empty-state-safe charts', () => {
    render(<MemoryRouter><DashboardPage
      clients={[{
        id: 'client-1', client_name: 'Acme', onboarding_date: '2026-10-01', contact_person: null,
        contact_email: null, contact_phone: null, client_status: 'Active', notes: null,
        created_at: '2026-10-01', updated_at: '2026-10-01',
      }]}
      roles={[{
        id: 'role-1', client_id: 'client-1', job_title: 'Recruiter', role_received_date: '2026-07-01',
        budget: null, openings: 1, experience_required: '2 years', required_skills: 'Sourcing',
        job_location: 'Remote', qualifications: null, priority: 'High', role_status: 'Open',
        job_description: null, internal_notes: null, completion_date: null,
        created_at: '2026-10-01', updated_at: '2026-10-01',
      }]}
      candidates={[{
        id: 'candidate-1', role_id: 'role-1', candidate_name: 'Candidate One', date_shared: '2026-12-01',
        status: 'Pending', remarks: null, created_at: '2026-10-01', updated_at: '2026-10-01',
      }]}
    /></MemoryRouter>);

    expect(screen.getByText('Monthly Recruitment Activity')).toBeInTheDocument();
    expect(screen.getByTestId('line-chart')).toHaveAttribute('data-months', 'Jul 26|Dec 26');
    expect(screen.getByText('Candidates by Status')).toBeInTheDocument();
    expect(screen.getByText('Roles by Status')).toBeInTheDocument();
    expect(screen.getByText('Role Aging Distribution')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Monthly recruitment activity chart' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Candidates by status chart' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Roles by status chart' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Role aging distribution chart' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Candidates by Status' }).parentElement).toHaveClass('min-w-0');
    expect(screen.getByRole('heading', { name: 'Roles by Status' }).parentElement).toHaveClass('min-w-0');
    expect(screen.getByRole('heading', { name: 'Role Aging Distribution' }).parentElement).toHaveClass('min-w-0');
    expect(screen.getAllByText(/value$/)).toHaveLength(5);
    expect(screen.getByLabelText('Pending: 1')).toBeInTheDocument();
    expect(screen.getByLabelText('New: 0')).toBeInTheDocument();
    expect(screen.getByLabelText('Interview Scheduled: 0')).toBeInTheDocument();
    expect(screen.getByLabelText('Selected: 0')).toBeInTheDocument();
    expect(screen.getByLabelText('Rejected: 0')).toBeInTheDocument();
    expect(screen.getByLabelText('Open: 1')).toBeInTheDocument();
    expect(screen.getByLabelText('In Progress: 0')).toBeInTheDocument();
    expect(screen.getAllByLabelText('On Hold: 0')).toHaveLength(2);
    expect(screen.getAllByLabelText('Filled: 0')).toHaveLength(2);
    expect(screen.getByLabelText('Closed: 0')).toBeInTheDocument();
    expect(screen.getByLabelText('Cancelled: 0')).toBeInTheDocument();
    expect(screen.getByLabelText('Fresh: 0')).toBeInTheDocument();
    expect(screen.getByLabelText('Monitor: 0')).toBeInTheDocument();
    expect(screen.getByLabelText('Attention: 0')).toBeInTheDocument();
    expect(screen.getByLabelText('Critical: 1')).toBeInTheDocument();
    expect(screen.getByLabelText('Roles: 1')).toBeInTheDocument();
    expect(screen.getByLabelText('Candidates: 1')).toBeInTheDocument();
    expect(screen.getAllByLabelText('Filled: 0')).toHaveLength(2);
  });

  it('shows explicit empty states instead of blank chart panels when there is no data', () => {
    render(<MemoryRouter><DashboardPage clients={[]} roles={[]} candidates={[]} /></MemoryRouter>);

    expect(screen.getByText('No monthly activity yet')).toBeInTheDocument();
    expect(screen.getByText('No candidate status data yet')).toBeInTheDocument();
    expect(screen.getByText('No role status data yet')).toBeInTheDocument();
    expect(screen.getByText('No active role aging data yet')).toBeInTheDocument();
    expect(screen.getByText('Total Clients').parentElement?.parentElement).toHaveTextContent('0');
    expect(screen.getByText('Active Clients').parentElement?.parentElement).toHaveTextContent('0');
    expect(screen.getByText('Total Roles').parentElement?.parentElement).toHaveTextContent('0');
    expect(screen.getByText('Selected Candidates').parentElement?.parentElement).toHaveTextContent('0');
    expect(screen.getByLabelText('Roles: 0')).toBeInTheDocument();
    expect(screen.getByLabelText('Candidates: 0')).toBeInTheDocument();
    expect(screen.getAllByLabelText('Filled: 0')).toHaveLength(2);
  });

  it('uses in-app navigation for dashboard quick actions', () => {
    render(<MemoryRouter><DashboardPage clients={[]} roles={[]} candidates={[]} /></MemoryRouter>);

    expect(screen.getByRole('link', { name: /Create role/ })).toHaveAttribute('href', '/roles');
    expect(screen.getByRole('link', { name: /Review candidates/ })).toHaveAttribute('href', '/candidates');
    expect(screen.getByRole('link', { name: /Search resumes/ })).toHaveAttribute('href', '/resume-database');
    expect(screen.getByRole('link', { name: /Open My Day/ })).toHaveAttribute('href', '/command-centre');
  });
});
