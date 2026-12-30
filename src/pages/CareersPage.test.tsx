import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CareersPage } from './CareersPage';

const mocks = vi.hoisted(() => ({
  fetchCareerRoles: vi.fn(),
  uploadResume: vi.fn(),
  submitCareerApplication: vi.fn(),
}));

vi.mock('../lib/apiClient', () => ({
  fetchCareerRoles: mocks.fetchCareerRoles,
  uploadResume: mocks.uploadResume,
  submitCareerApplication: mocks.submitCareerApplication,
}));

const role = {
  id: 'role-1', job_title: 'Recruiter', job_location: 'Remote', experience_required: '2 years',
  required_skills: 'Sourcing', qualifications: 'Graduate', job_description: 'Find candidates.', openings: 2,
  client_name: 'Acme',
};

describe('CareersPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('loads open roles and submits a resume-linked application', async () => {
    mocks.fetchCareerRoles.mockResolvedValue({ roles: [role] });
    mocks.uploadResume.mockResolvedValue({ url: '/private/resume-1', candidate_id: 'candidate-1', application_token: 'token-1' });
    mocks.submitCareerApplication.mockResolvedValue({ application: { id: 'application-1' } });
    render(<CareersPage />);

    expect(await screen.findByText('Recruiter')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Candidate One' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'candidate@example.test' } });
    fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '+1 555 0100' } });
    fireEvent.change(screen.getByLabelText('Resume'), {
      target: { files: [new File(['%PDF-1.7'], 'resume.pdf', { type: 'application/pdf' })] },
    });
    fireEvent.submit(screen.getByRole('button', { name: 'Submit application' }).closest('form')!);

    await waitFor(() => expect(mocks.submitCareerApplication).toHaveBeenCalledWith(expect.objectContaining({
      role_id: 'role-1', candidate_name: 'Candidate One', candidate_email: 'candidate@example.test',
      candidate_phone: '+1 555 0100', resume_url: '/private/resume-1', candidate_id: 'candidate-1', application_token: 'token-1',
    })));
    expect(await screen.findByText(/Application received/)).toBeInTheDocument();
    expect((screen.getByLabelText('Resume') as HTMLInputElement).value).toBe('');
  });

  it('surfaces resume upload failures and does not submit an unlinked application', async () => {
    mocks.fetchCareerRoles.mockResolvedValue({ roles: [role] });
    mocks.uploadResume.mockRejectedValue(new Error('Resume upload failed.'));
    render(<CareersPage />);

    await screen.findByText('Recruiter');
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Candidate One' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'candidate@example.test' } });
    fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '+1 555 0100' } });
    fireEvent.change(screen.getByLabelText('Resume'), {
      target: { files: [new File(['%PDF-1.7'], 'resume.pdf', { type: 'application/pdf' })] },
    });
    fireEvent.submit(screen.getByRole('button', { name: 'Submit application' }).closest('form')!);

    expect(await screen.findByText('Resume upload failed.')).toBeInTheDocument();
    expect(mocks.submitCareerApplication).not.toHaveBeenCalled();
  });

  it('submits continuity uploads that return a resume link without an Oracle candidate id', async () => {
    mocks.fetchCareerRoles.mockResolvedValue({ roles: [role] });
    mocks.uploadResume.mockResolvedValue({ url: 'data:application/pdf;base64,JVBERi0x', application_token: 'continuity-token' });
    mocks.submitCareerApplication.mockResolvedValue({ application: { id: 'application-1' } });
    render(<CareersPage />);

    await screen.findByText('Recruiter');
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Continuity Candidate' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'continuity@example.test' } });
    fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '+1 555 0101' } });
    fireEvent.change(screen.getByLabelText('Resume'), { target: { files: [new File(['%PDF-1.7'], 'resume.pdf', { type: 'application/pdf' })] } });
    fireEvent.submit(screen.getByRole('button', { name: 'Submit application' }).closest('form')!);

    await waitFor(() => expect(mocks.submitCareerApplication).toHaveBeenCalledWith(expect.objectContaining({
      candidate_name: 'Continuity Candidate', resume_url: 'data:application/pdf;base64,JVBERi0x', application_token: 'continuity-token',
    })));
    expect(mocks.submitCareerApplication.mock.calls[0][0]).not.toHaveProperty('candidate_id');
  });

  it('filters the role list without changing the selected application role', async () => {
    const secondRole = { ...role, id: 'role-2', job_title: 'Data Analyst', job_location: 'Kochi', required_skills: 'SQL' };
    mocks.fetchCareerRoles.mockResolvedValue({ roles: [role, secondRole] });
    render(<CareersPage />);

    expect(await screen.findByText('Recruiter')).toBeInTheDocument();
    expect(screen.getByText('Data Analyst')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Search roles'), { target: { value: 'SQL' } });

    expect(screen.queryByText('Recruiter')).not.toBeInTheDocument();
    expect(screen.getByText('Data Analyst')).toBeInTheDocument();
    expect((screen.getByLabelText('Role') as HTMLSelectElement).value).toBe('role-1');
  });

  it('requires a resume before starting an upload', async () => {
    mocks.fetchCareerRoles.mockResolvedValue({ roles: [role] });
    render(<CareersPage />);

    await screen.findByText('Recruiter');
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Candidate One' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'candidate@example.test' } });
    fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '+1 555 0100' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Submit application' }).closest('form')!);

    expect(await screen.findByRole('alert')).toHaveTextContent('Please attach your resume.');
    expect(mocks.uploadResume).not.toHaveBeenCalled();
    expect(mocks.submitCareerApplication).not.toHaveBeenCalled();
  });

  it('filters roles by location while retaining the application role selection', async () => {
    const secondRole = { ...role, id: 'role-2', job_title: 'Data Analyst', job_location: 'Kochi' };
    mocks.fetchCareerRoles.mockResolvedValue({ roles: [role, secondRole] });
    render(<CareersPage />);

    expect(await screen.findByText('Recruiter')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Filter roles by location'), { target: { value: 'Kochi' } });

    expect(screen.queryByText('Recruiter')).not.toBeInTheDocument();
    expect(screen.getByText('Data Analyst')).toBeInTheDocument();
    expect((screen.getByLabelText('Role') as HTMLSelectElement).value).toBe('role-1');
  });

  it('provides a keyboard skip link to the application form', async () => {
    mocks.fetchCareerRoles.mockResolvedValue({ roles: [role] });
    render(<CareersPage />);

    expect(await screen.findByText('Recruiter')).toBeInTheDocument();
    expect(screen.getByRole('main', { name: 'truhyre' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to application' })).toHaveAttribute('href', '#career-application');
    expect(document.getElementById('career-application')).toHaveAttribute('tabindex', '-1');
    expect(document.getElementById('career-application')).not.toHaveClass('focus:ring-4');
  });

  it('keeps the application disabled and explains when open roles cannot be loaded', async () => {
    mocks.fetchCareerRoles.mockRejectedValue(new Error('Careers service unavailable.'));
    render(<CareersPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Careers service unavailable.');
    expect(screen.getByRole('button', { name: 'Submit application' })).toBeDisabled();
    expect(screen.getByText('Open roles are temporarily unavailable. Please try again.')).toBeInTheDocument();
  });

  it('retries loading open roles in place after a transient failure', async () => {
    mocks.fetchCareerRoles
      .mockRejectedValueOnce(new Error('Careers service unavailable.'))
      .mockResolvedValueOnce({ roles: [role] });
    render(<CareersPage />);

    expect(await screen.findByRole('button', { name: 'Retry loading open roles' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry loading open roles' }));

    expect(await screen.findByText('Recruiter')).toBeInTheDocument();
    expect(mocks.fetchCareerRoles).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('button', { name: 'Retry loading open roles' })).not.toBeInTheDocument();
  });

  it('surfaces application submission failures after a successful resume upload', async () => {
    mocks.fetchCareerRoles.mockResolvedValue({ roles: [role] });
    mocks.uploadResume.mockResolvedValue({ url: '/private/resume-1', application_token: 'token-1' });
    mocks.submitCareerApplication.mockRejectedValue(new Error('Duplicate application.'));
    render(<CareersPage />);

    await screen.findByText('Recruiter');
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Candidate One' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'candidate@example.test' } });
    fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '+1 555 0100' } });
    fireEvent.change(screen.getByLabelText('Resume'), { target: { files: [new File(['%PDF-1.7'], 'resume.pdf', { type: 'application/pdf' })] } });
    fireEvent.submit(screen.getByRole('button', { name: 'Submit application' }).closest('form')!);

    expect(await screen.findByRole('alert')).toHaveTextContent('Duplicate application.');
    expect(screen.getByRole('button', { name: 'Submit application' })).not.toBeDisabled();
    expect(screen.getByLabelText('Full name')).toHaveValue('Candidate One');
    expect(screen.getByLabelText('Email')).toHaveValue('candidate@example.test');
    expect(screen.getByLabelText('Phone')).toHaveValue('+1 555 0100');
    expect((screen.getByLabelText('Resume') as HTMLInputElement).files).toHaveLength(1);
  });
});
