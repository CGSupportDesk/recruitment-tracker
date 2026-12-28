import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { AgingBadge, Badge } from './Badge';

describe('status badges', () => {
  it('renders the supplied status label with its semantic styling', () => {
    render(<Badge label="Interview Scheduled" />);

    expect(screen.getByText('Interview Scheduled')).toHaveClass('bg-brand-50', 'text-brand-700');
  });

  it.each([
    [7, 'Fresh'],
    [14, 'Monitor'],
    [30, 'Attention'],
    [31, 'Critical'],
  ])('renders %i days in the %s aging band', (days, label) => {
    render(<AgingBadge days={days} />);

    expect(screen.getByText(`${days}d · ${label}`)).toBeInTheDocument();
  });
});
