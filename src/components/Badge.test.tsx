import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { AgingBadge, Badge } from './Badge';

describe('status badges', () => {
  it('renders the supplied status label with its semantic styling', () => {
    render(<Badge label="Interview Scheduled" />);

    expect(screen.getByText('Interview Scheduled')).toHaveClass('bg-accent-violet-soft', 'text-accent-violet');
  });

  it.each([
    ['Open', 'bg-accent-sky-soft', 'text-accent-sky'],
    ['Pending', 'bg-accent-amber-soft', 'text-accent-amber'],
    ['Selected', 'bg-accent-teal-soft', 'text-accent-teal'],
    ['Rejected', 'bg-accent-rose-soft', 'text-accent-rose'],
  ] as const)('uses a consistent semantic accent for %s', (label, background, foreground) => {
    render(<Badge label={label} />);

    expect(screen.getByText(label)).toHaveClass(background, foreground);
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
