import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResumeDatabasePage } from './ResumeDatabasePage';
import type { OracleCandidateProfile } from '../lib/apiClient';

const api = vi.hoisted(() => ({
  fetchOracleRoles: vi.fn().mockResolvedValue({ roles: [] }),
  searchOracleCandidates: vi.fn(),
  updateOracleCandidate: vi.fn(),
  retryOracleResume: vi.fn(),
  reprocessOracleReviewBatch: vi.fn(),
  uploadOracleResumes: vi.fn(),
  fetchResumePreview: vi.fn().mockResolvedValue(new Blob(['pdf'])),
  getResumePreviewUrl: vi.fn((resumeId: string) => `/api/v1/resumes/${resumeId}/content`),
  getStoredToken: vi.fn(() => 'test-token'),
  notifySessionExpired: vi.fn(),
  usesOracleApi: false,
}));

vi.mock('../lib/apiClient', () => api);
vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: {},
  getDocument: vi.fn(() => ({
    promise: Promise.resolve({
      numPages: 1,
      getPage: vi.fn(() => Promise.resolve({
        getViewport: vi.fn(() => ({ width: 640, height: 900 })),
        render: vi.fn(() => ({ promise: Promise.resolve() })),
      })),
      destroy: vi.fn(),
    }),
    destroy: vi.fn(),
  })),
}));
vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({ default: '/pdf.worker.js' }));

const candidate = (overrides: Partial<OracleCandidateProfile> = {}): OracleCandidateProfile => ({
  id: 'candidate-1', full_name: 'Asha Rao', email: 'asha@example.test', phone: '+91 99999 11111', location: 'Bengaluru',
  skills: 'React, TypeScript', experience_years: 5, job_titles: 'Frontend Engineer', previous_companies: 'Example Labs',
  education: 'B.Tech', certifications: null, keywords: 'frontend', extraction_status: 'failed', extraction_review_required: true,
  extraction_warnings: 'Could not extract phone confidently.', resume_id: 'resume-1', resume_filename: 'asha-rao.pdf',
  resume_mime_type: 'application/pdf', created_at: '2026-10-01', ...overrides,
});

describe('ResumeDatabasePage HR review workflow', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as CanvasRenderingContext2D);
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:resume') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.clearAllMocks();
    api.usesOracleApi = false;
  });

  it('loads existing profiles when the database page opens', async () => {
    api.searchOracleCandidates.mockResolvedValue({ items: [candidate()], total: 1, page: 1, page_size: 10 });

    render(<ResumeDatabasePage />);

    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
    expect(screen.getByText('Latest designation')).toBeInTheDocument();
    expect(screen.getByText('Frontend Engineer')).toBeInTheDocument();
    expect(screen.getByText('Previous companies')).toBeInTheDocument();
    expect(screen.getByText('Example Labs')).toBeInTheDocument();
    expect(screen.getByText('Education')).toBeInTheDocument();
    expect(screen.getByText('B.Tech')).toBeInTheDocument();
    expect(api.searchOracleCandidates).toHaveBeenCalledWith({ query: '', skill: '', min_experience: '', page: 1, page_size: 10 });
  });

  it('defers PDF.js loading until a preview is opened', async () => {
    api.searchOracleCandidates.mockResolvedValue({ items: [candidate()], total: 1, page: 1, page_size: 10 });
    const pdfjs = await import('pdfjs-dist');

    render(<ResumeDatabasePage />);
    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
    expect(pdfjs.getDocument).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Preview PDF for Asha Rao' }));
    expect(await screen.findByRole('dialog', { name: 'Resume preview' })).toBeInTheDocument();
    expect(pdfjs.getDocument).toHaveBeenCalledTimes(1);
  });

  it('filters the database to profiles that need HR review', async () => {
    api.searchOracleCandidates.mockResolvedValue({ items: [], total: 0, page: 1, page_size: 10 });

    render(<ResumeDatabasePage />);
    await waitFor(() => expect(api.searchOracleCandidates).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by profile status' }), { target: { value: 'needs_review' } });
    fireEvent.submit(screen.getByRole('form', { name: 'Search resume database' }));

    await waitFor(() => expect(api.searchOracleCandidates).toHaveBeenLastCalledWith({ query: '', skill: '', min_experience: '', review_required: true, page: 1, page_size: 10 }));
  });

  it('serializes the location filter when searching the database', async () => {
    api.searchOracleCandidates.mockResolvedValue({ items: [], total: 0, page: 1, page_size: 10 });

    render(<ResumeDatabasePage />);
    await waitFor(() => expect(api.searchOracleCandidates).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter by location' }), { target: { value: 'Bengaluru' } });
    fireEvent.submit(screen.getByRole('form', { name: 'Search resume database' }));

    await waitFor(() => expect(api.searchOracleCandidates).toHaveBeenLastCalledWith({ query: '', skill: '', location: 'Bengaluru', min_experience: '', page: 1, page_size: 10 }));
  });

  it('loads and serializes the Oracle role filter when searching the database', async () => {
    api.usesOracleApi = true;
    api.fetchOracleRoles.mockResolvedValue({ roles: [{ id: 'role-1', title: 'Backend Engineer', client_name: 'Acme' }] });
    api.searchOracleCandidates.mockResolvedValue({ items: [], total: 0, page: 1, page_size: 10 });

    render(<ResumeDatabasePage />);
    await waitFor(() => expect(screen.getByRole('option', { name: 'Backend Engineer · Acme' })).toBeInTheDocument());
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by role' }), { target: { value: 'role-1' } });
    fireEvent.submit(screen.getByRole('form', { name: 'Search resume database' }));

    await waitFor(() => expect(api.searchOracleCandidates).toHaveBeenLastCalledWith({ query: '', role_id: 'role-1', skill: '', min_experience: '', page: 1, page_size: 10 }));
  });

  it('clearly labels a profile whose extracted identity needs HR review', async () => {
    api.searchOracleCandidates.mockResolvedValue({
      items: [candidate({ full_name: null, extraction_status: 'complete', extraction_review_required: true })],
      total: 1,
      page: 1,
      page_size: 10,
    });

    render(<ResumeDatabasePage />);

    expect(await screen.findByRole('heading', { name: 'Name needs review' })).toBeInTheDocument();
    expect(screen.getByText('HR review required')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Review candidate profile' })).toBeInTheDocument();
  });

  it('does not show an empty JSON warning array on clean profiles', async () => {
    api.searchOracleCandidates.mockResolvedValue({
      items: [candidate({ extraction_status: 'complete', extraction_review_required: false, extraction_warnings: '[]' })],
      total: 1,
      page: 1,
      page_size: 10,
    });

    render(<ResumeDatabasePage />);

    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
    expect(screen.queryByText('[]')).not.toBeInTheDocument();
  });

  it('uses has_more for fast Oracle pagination when the exact total is deferred', async () => {
    const firstPage = Array.from({ length: 10 }, (_, index) => candidate({ id: `candidate-${index}`, full_name: `Candidate ${index}` }));
    api.searchOracleCandidates
      .mockResolvedValueOnce({ items: firstPage, total: null, has_more: true, page: 1, page_size: 10 })
      .mockResolvedValueOnce({ items: [candidate({ id: 'candidate-10', full_name: 'Candidate 10' })], total: null, has_more: false, page: 2, page_size: 10 });

    render(<ResumeDatabasePage />);

    expect(await screen.findByText('10+ matching candidates loaded')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next candidate page' }));

    expect(await screen.findByText('Candidate 10')).toBeInTheDocument();
    expect(api.searchOracleCandidates).toHaveBeenLastCalledWith({ query: '', skill: '', min_experience: '', page: 2, page_size: 10 });
  });

  it('searches and exposes review, retry, and PDF preview actions for a profile', async () => {
    api.searchOracleCandidates.mockResolvedValue({ items: [candidate()], total: 1, page: 1, page_size: 10 });
    api.retryOracleResume.mockResolvedValue({ status: 'queued' });

    render(<ResumeDatabasePage />);
    fireEvent.click(screen.getByRole('button', { name: 'Search resume database' }));

    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
    expect(screen.getByText('HR review required')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Review Asha Rao profile' }));
    expect(await screen.findByRole('dialog', { name: 'Edit candidate profile' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close editor' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Edit candidate profile' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry processing for Asha Rao' }));
    await waitFor(() => expect(api.retryOracleResume).toHaveBeenCalledWith('resume-1'));
    expect(await screen.findByText('Resume processing has been queued again.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Preview PDF for Asha Rao' }));
    expect(await screen.findByRole('dialog', { name: 'Resume preview' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close preview' })).toHaveFocus();
    expect(screen.getByText('asha-rao.pdf')).toBeInTheDocument();
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    fireEvent.click(screen.getByRole('button', { name: 'Download resume' }));
    expect(anchorClick).toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Resume preview' })).not.toBeInTheDocument();
  });

  it('keeps a newer search result when an earlier request resolves later', async () => {
    let resolveOlder!: (value: unknown) => void;
    let resolveNewer!: (value: unknown) => void;
    api.searchOracleCandidates
      .mockResolvedValueOnce({ items: [], total: 0, page: 1, page_size: 10 })
      .mockImplementationOnce(() => new Promise((resolve) => { resolveOlder = resolve; }))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveNewer = resolve; }));

    render(<ResumeDatabasePage />);
    await waitFor(() => expect(api.searchOracleCandidates).toHaveBeenCalledTimes(1));
    const input = screen.getByRole('textbox', { name: 'Search name, role, skill, company or keyword' });
    const form = screen.getByRole('form', { name: 'Search resume database' });
    fireEvent.change(input, { target: { value: 'older query' } });
    fireEvent.submit(form);
    fireEvent.change(input, { target: { value: 'newer query' } });
    fireEvent.submit(form);

    resolveNewer({ items: [candidate({ id: 'newer', full_name: 'Newer Result' })], total: 1, page: 1, page_size: 10 });
    expect(await screen.findByText('Newer Result')).toBeInTheDocument();
    resolveOlder({ items: [candidate({ id: 'older', full_name: 'Older Result' })], total: 1, page: 1, page_size: 10 });
    await waitFor(() => expect(screen.queryByText('Older Result')).not.toBeInTheDocument());
    expect(screen.getByText('Newer Result')).toBeInTheDocument();
  });

  it('saves edited extracted fields and updates the visible profile', async () => {
    const original = candidate({ extraction_status: 'processed', extraction_review_required: false });
    const updated = candidate({ full_name: 'Asha Sharma', extraction_status: 'processed', extraction_review_required: false });
    api.searchOracleCandidates.mockResolvedValue({ items: [original], total: 1, page: 1, page_size: 10 });
    api.updateOracleCandidate.mockResolvedValue(updated);

    render(<ResumeDatabasePage />);
    fireEvent.click(screen.getByRole('button', { name: 'Search resume database' }));
    await screen.findByText('Asha Rao');
    fireEvent.click(screen.getByRole('button', { name: 'Review Asha Rao profile' }));
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Asha Sharma' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));

    await waitFor(() => expect(api.updateOracleCandidate).toHaveBeenCalledWith('candidate-1', expect.objectContaining({ full_name: 'Asha Sharma', experience_years: 5 })));
    expect(await screen.findByText('Asha Sharma')).toBeInTheDocument();
    expect(screen.getByText('Candidate profile updated.')).toBeInTheDocument();
  });

  it('downloads stored DOCX resumes through the authenticated content endpoint', async () => {
    api.searchOracleCandidates.mockResolvedValue({ items: [candidate({ resume_filename: 'asha-rao.docx', resume_mime_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })], total: 1, page: 1, page_size: 10 });
    api.fetchResumePreview.mockResolvedValue(new Blob(['docx']));
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    render(<ResumeDatabasePage />);
    expect(await screen.findByText('Resume: asha-rao.docx')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Download resume for Asha Rao' }));

    await waitFor(() => expect(api.fetchResumePreview).toHaveBeenCalledWith('resume-1'));
    expect(anchorClick).toHaveBeenCalled();
    expect(screen.getByText('asha-rao.docx is ready.')).toBeInTheDocument();
  });

  it('uses authenticated PDF.js range loading for Oracle PDF previews', async () => {
    api.usesOracleApi = true;
    api.searchOracleCandidates.mockResolvedValue({ items: [candidate()], total: 1, page: 1, page_size: 10 });
    const pdfjs = await import('pdfjs-dist');

    render(<ResumeDatabasePage />);
    await screen.findByText('Asha Rao');
    fireEvent.click(screen.getByRole('button', { name: 'Preview PDF for Asha Rao' }));
    await screen.findByRole('dialog', { name: 'Resume preview' });

    expect(pdfjs.getDocument).toHaveBeenCalledWith(expect.objectContaining({
      url: '/api/v1/resumes/resume-1/content',
      httpHeaders: { Authorization: 'Bearer test-token' },
      rangeChunkSize: 65536,
      disableAutoFetch: true,
      disableStream: true,
    }));
    expect(api.fetchResumePreview).not.toHaveBeenCalled();
  });

  it('expires the session when a ranged Oracle preview returns 401', async () => {
    api.usesOracleApi = true;
    api.searchOracleCandidates.mockResolvedValue({ items: [candidate()], total: 1, page: 1, page_size: 10 });
    const pdfjs = await import('pdfjs-dist');
    let rejectDocument!: (reason: unknown) => void;
    const documentPromise = new Promise<never>((_resolve, reject) => { rejectDocument = reject; });
    vi.mocked(pdfjs.getDocument).mockReturnValueOnce({ promise: documentPromise, destroy: vi.fn() } as never);

    render(<ResumeDatabasePage />);
    await screen.findByText('Asha Rao');
    fireEvent.click(screen.getByRole('button', { name: 'Preview PDF for Asha Rao' }));
    rejectDocument({ status: 401 });

    await waitFor(() => expect(api.notifySessionExpired).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Unable to render this PDF preview.')).toBeInTheDocument();
  });

  it('refreshes the results after a successful upload without requiring a second search', async () => {
    api.searchOracleCandidates
      .mockResolvedValueOnce({ items: [], total: 0, page: 1, page_size: 10 })
      .mockResolvedValueOnce({ items: [candidate({ extraction_status: 'queued', extraction_review_required: false })], total: 1, page: 1, page_size: 10 });
    api.uploadOracleResumes.mockResolvedValue({ results: [{ filename: 'asha-rao.pdf' }] });

    render(<ResumeDatabasePage />);
    const file = new File(['%PDF-1.7'], 'asha-rao.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText('Upload PDF or DOCX resumes'), { target: { files: [file] } });

    await waitFor(() => expect(api.uploadOracleResumes).toHaveBeenCalled());
    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
    expect(screen.getByText('1 resume(s) queued.')).toBeInTheDocument();
    expect(api.searchOracleCandidates).toHaveBeenLastCalledWith({ query: '', skill: '', min_experience: '', page: 1, page_size: 10 });
  });

  it('keeps loaded profiles visible and announces an upload failure', async () => {
    api.searchOracleCandidates.mockResolvedValue({ items: [candidate()], total: 1, page: 1, page_size: 10 });
    api.uploadOracleResumes.mockRejectedValue(new Error('Resume storage is temporarily unavailable.'));

    render(<ResumeDatabasePage />);
    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
    const file = new File(['%PDF-1.7'], 'new-resume.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText('Upload PDF or DOCX resumes'), { target: { files: [file] } });

    expect(await screen.findByRole('alert')).toHaveTextContent('Resume storage is temporarily unavailable.');
    expect(screen.getByText('Asha Rao')).toBeInTheDocument();
    expect(api.searchOracleCandidates).toHaveBeenCalledTimes(1);
  });

  it('identifies failed files when a bulk upload partially succeeds', async () => {
    api.searchOracleCandidates.mockResolvedValue({ items: [], total: 0, page: 1, page_size: 10 });
    api.uploadOracleResumes.mockResolvedValue({ results: [{ filename: 'accepted.pdf' }, { filename: 'rejected.docx', error: 'Unsupported document' }] });

    render(<ResumeDatabasePage />);
    const files = [
      new File(['%PDF-1.7'], 'accepted.pdf', { type: 'application/pdf' }),
      new File(['bad'], 'rejected.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
    ];
    fireEvent.change(screen.getByLabelText('Upload PDF or DOCX resumes'), { target: { files } });

    expect(await screen.findByRole('status')).toHaveTextContent('1 resume(s) queued, 1 failed. Failed files: rejected.docx.');
  });

  it('exposes the bounded review reprocess action only to HR Leads', async () => {
    api.searchOracleCandidates.mockResolvedValue({ items: [], total: 0, page: 1, page_size: 10 });
    api.reprocessOracleReviewBatch.mockResolvedValue({ requested: 25, queued: 25, skipped: 0, enqueue_failures: 0 });

    render(<ResumeDatabasePage role="hr_lead" />);

    const action = await screen.findByRole('button', { name: 'Reprocess review-required resume batch' });
    fireEvent.click(action);

    await waitFor(() => expect(api.reprocessOracleReviewBatch).toHaveBeenCalledWith(25));
    expect(await screen.findByText('25 review-required resume(s) queued for reprocessing.')).toBeInTheDocument();
  });

  it('does not expose the bulk review action to HR Executives', async () => {
    api.searchOracleCandidates.mockResolvedValue({ items: [], total: 0, page: 1, page_size: 10 });

    render(<ResumeDatabasePage role="hr_executive" />);

    await waitFor(() => expect(api.searchOracleCandidates).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Reprocess review-required resume batch' })).not.toBeInTheDocument();
  });

  it('announces a profile save failure as an alert', async () => {
    api.searchOracleCandidates.mockResolvedValue({ items: [candidate()], total: 1, page: 1, page_size: 10 });
    api.updateOracleCandidate.mockRejectedValue(new Error('Candidate profile service unavailable'));
    render(<ResumeDatabasePage />);

    await screen.findByText('Asha Rao');
    fireEvent.click(screen.getByRole('button', { name: 'Review Asha Rao profile' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Candidate profile service unavailable');
  });
});
