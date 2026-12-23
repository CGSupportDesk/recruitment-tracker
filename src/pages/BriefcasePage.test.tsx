import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BriefcasePage } from './BriefcasePage';

const api = vi.hoisted(() => ({
  createOracleCommunication: vi.fn(),
  createOracleTask: vi.fn(),
  requestAIAssist: vi.fn(),
}));

vi.mock('../lib/apiClient', () => api);

const profile = { id: 'user-1', username: 'executive', full_name: 'HR Executive', role: 'hr_executive' as const };

describe('BriefcasePage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('keeps note polishing usable and labels the deterministic fallback', async () => {
    api.requestAIAssist.mockResolvedValue({ result: 'Candidate called and confirmed.', provider: 'local-fallback' });
    render(<BriefcasePage profile={profile} clients={[]} candidates={[]} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Briefcase note' }), { target: { value: 'Candidate called.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Polish current note' }));

    expect(await screen.findByText(/AI provider unavailable/)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Briefcase note' })).toHaveValue('Candidate called and confirmed.');
  });

  it('uses the Groq success message when the provider responds', async () => {
    api.requestAIAssist.mockResolvedValue({ result: 'Polished note.', provider: 'groq' });
    render(<BriefcasePage profile={profile} clients={[]} candidates={[]} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Briefcase note' }), { target: { value: 'Draft note.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Polish current note' }));

    expect(await screen.findByText(/Note polished with AI/)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Briefcase note' })).toHaveValue('Polished note.');
  });
});
