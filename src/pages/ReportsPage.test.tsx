import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it } from 'vitest';
import { ReportsPage } from './ReportsPage';

describe('ReportsPage controls', () => {
  afterEach(() => cleanup());

  it('exposes names for report filters, dates, and export', () => {
    render(<ReportsPage clients={[]} roles={[]} candidates={[]} />);

    expect(screen.getByLabelText('Report type')).toBeInTheDocument();
    expect(screen.getByLabelText('Filter report by client')).toBeInTheDocument();
    expect(screen.getByLabelText('Filter report by status')).toBeInTheDocument();
    expect(screen.getByLabelText('Report start date')).toBeInTheDocument();
    expect(screen.getByLabelText('Report end date')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export current report as CSV' })).toBeDisabled();
  });
});
