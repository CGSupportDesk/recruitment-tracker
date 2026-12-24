import { agingBand } from '../lib/domain';
import type { CandidateStatus, ClientStatus, RolePriority, RoleStatus } from '../types/recruitment';

const statusClasses: Record<ClientStatus | RoleStatus | CandidateStatus | RolePriority, string> = {
  Active: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  Inactive: 'bg-slate-100 text-slate-600 ring-slate-200',
  'On Hold': 'bg-amber-50 text-amber-700 ring-amber-100',
  Open: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  'In Progress': 'bg-brand-50 text-brand-700 ring-brand-100',
  Filled: 'bg-brand-50 text-brand-700 ring-brand-100',
  Closed: 'bg-slate-100 text-slate-700 ring-slate-200',
  Cancelled: 'bg-rose-50 text-rose-700 ring-rose-100',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-100',
  New: 'bg-brand-50 text-brand-700 ring-brand-100',
  Screening: 'bg-brand-50 text-brand-700 ring-brand-100',
  Assigned: 'bg-brand-50 text-brand-700 ring-brand-100',
  'Interview Scheduled': 'bg-brand-50 text-brand-700 ring-brand-100',
  Interviewed: 'bg-brand-50 text-brand-700 ring-brand-100',
  Selected: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  Rejected: 'bg-rose-50 text-rose-700 ring-rose-100',
  Low: 'bg-slate-100 text-slate-600 ring-slate-200',
  Medium: 'bg-brand-50 text-brand-700 ring-brand-100',
  High: 'bg-amber-50 text-amber-700 ring-amber-100',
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
