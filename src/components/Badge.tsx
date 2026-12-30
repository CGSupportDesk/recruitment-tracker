import { agingBand } from '../lib/domain';
import type { CandidateStatus, ClientStatus, RolePriority, RoleStatus } from '../types/recruitment';

const statusClasses: Record<ClientStatus | RoleStatus | CandidateStatus | RolePriority, string> = {
  Active: 'bg-accent-teal-soft text-accent-teal ring-accent-teal/20',
  Inactive: 'bg-slate-100 text-slate-600 ring-slate-200',
  'On Hold': 'bg-accent-amber-soft text-accent-amber ring-accent-amber/20',
  Open: 'bg-accent-sky-soft text-accent-sky ring-accent-sky/20',
  'In Progress': 'bg-accent-sky-soft text-accent-sky ring-accent-sky/20',
  Filled: 'bg-accent-teal-soft text-accent-teal ring-accent-teal/20',
  Closed: 'bg-slate-100 text-slate-700 ring-slate-200',
  Cancelled: 'bg-accent-rose-soft text-accent-rose ring-accent-rose/20',
  Pending: 'bg-accent-amber-soft text-accent-amber ring-accent-amber/20',
  New: 'bg-accent-sky-soft text-accent-sky ring-accent-sky/20',
  Screening: 'bg-accent-violet-soft text-accent-violet ring-accent-violet/20',
  Assigned: 'bg-accent-sky-soft text-accent-sky ring-accent-sky/20',
  'Interview Scheduled': 'bg-accent-violet-soft text-accent-violet ring-accent-violet/20',
  Interviewed: 'bg-accent-teal-soft text-accent-teal ring-accent-teal/20',
  Selected: 'bg-accent-teal-soft text-accent-teal ring-accent-teal/20',
  Rejected: 'bg-accent-rose-soft text-accent-rose ring-accent-rose/20',
  Low: 'bg-slate-100 text-slate-600 ring-slate-200',
  Medium: 'bg-accent-amber-soft text-accent-amber ring-accent-amber/20',
  High: 'bg-accent-rose-soft text-accent-rose ring-accent-rose/20',
  Urgent: 'bg-brand-50 text-brand-700 ring-brand-100',
};

export function Badge({ label }: { label: keyof typeof statusClasses }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusClasses[label]}`}>
      {label}
    </span>
  );
}

export function AgingBadge({ days }: { days: number }) {
  const band = agingBand(days);
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${band.className}`}>
      {days}d · {band.label}
    </span>
  );
}
