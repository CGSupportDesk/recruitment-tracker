import { Activity, ArrowUpRight, BriefcaseBusiness, CheckCircle2, Clock, Plus, Search, Users, type LucideIcon } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  LabelList,
  Legend,
  Pie,
  PieChart,
  type PieLabelRenderProps,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AgingBadge, Badge } from '../components/Badge';
import { activeRoleStatuses, agingBand, candidateStatuses, clientName, countsForRoles, formatDate, formatMonth, isActiveRole, roleAging, roleStatuses } from '../lib/domain';
import { chartPalette, truhyrePalette } from '../lib/theme';
import type { CandidateSubmission, Client, Role } from '../types/recruitment';
import { NavLink } from 'react-router-dom';

interface DashboardProps {
  clients: Client[];
  roles: Role[];
  candidates: CandidateSubmission[];
}

type KpiTone = 'red' | 'teal' | 'violet';

function KpiCard({ label, value, detail, icon: Icon, tone }: { label: string; value: string | number; detail: string; icon: typeof Users; tone: KpiTone }) {
  const tones: Record<KpiTone, string> = {
    red: 'from-brand-800/95 via-brand-700/90 to-brand-600/90',
    teal: 'kpi-gradient-teal',
    violet: 'kpi-gradient-violet',
  };
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${tones[tone]} p-6 text-white shadow-lift backdrop-blur`}>
      <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-xl" />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-white/80">{label}</p>
          <div className="mt-3 text-3xl font-light">{value}</div>
          <p className="mt-2 text-xs text-white/75">{detail}</p>
        </div>
        <div className="rounded-xl bg-white/15 p-2.5 text-white/80"><Icon size={21} /></div>
      </div>
    </div>
  );
}

function monthKey(value: string) {
  return formatMonth(value);
}

function monthSortKey(value: string) {
  const date = new Date(value);
  return date.getFullYear() * 12 + date.getMonth();
}

function ChartEmptyState({ message = 'No data available' }: { message?: string }) {
  return <div className="grid h-full place-items-center rounded-md bg-slate-50 text-sm font-medium text-slate-400">{message}</div>;
}

function ChartValueSummary({ items }: { items: Array<{ name: string; value: number }> }) {
  return <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{items.map((item) => <div key={item.name} aria-label={`${item.name}: ${item.value}`} className="rounded-md bg-slate-50 px-2 py-2 text-center"><div className="text-lg font-semibold text-ink">{item.value}</div><div className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500" title={item.name}>{item.name}</div></div>)}</div>;
}

function renderCandidateStatusLabel(props: PieLabelRenderProps) {
  const { x, y, textAnchor, name, value } = props;
  return (
    <text x={x} y={y} textAnchor={textAnchor as 'start' | 'middle' | 'end'} fill={truhyrePalette.ink} fontSize={10} fontWeight={700}>
      {name}: {value ?? 0}
    </text>
  );
}

export function DashboardPage({ clients, roles, candidates }: DashboardProps) {
  const activeRoles = roles.filter(isActiveRole);
  const filledRoles = roles.filter((role) => role.role_status === 'Filled');
  const candidateCounts = countsForRoles(
    roles.map((role) => role.id),
    candidates,
  );
  const averageAging = activeRoles.length
    ? Math.round(activeRoles.reduce((total, role) => total + roleAging(role), 0) / activeRoles.length)
    : 0;

  const rolesByStatus = roleStatuses.map((status) => ({
    name: status,
    value: roles.filter((role) => role.role_status === status).length,
  }));
  const candidatesByStatus = candidateStatuses.map((status, index) => ({
    name: status,
    value: candidates.filter((candidate) => candidate.status === status).length,
    color: chartPalette[index % chartPalette.length],
  }));
  const agingDistribution = ['Fresh', 'Monitor', 'Attention', 'Critical'].map((label, index) => ({
    name: label,
    value: activeRoles.filter((role) => agingBand(roleAging(role)).label === label).length,
    color: chartPalette[index % chartPalette.length],
  }));
  const roleStatusColors = chartPalette;
  const rolesByStatusWithColor = rolesByStatus.map((item, index) => ({ ...item, color: roleStatusColors[index] }));

  const monthlyMap = new Map<string, { month: string; sortKey: number; roles: number; candidates: number; filled: number }>();
  const monthlyBucket = (date: string) => {
    const key = monthKey(date);
    const existing = monthlyMap.get(key);
    if (existing) return existing;
    const bucket = { month: key, sortKey: monthSortKey(date), roles: 0, candidates: 0, filled: 0 };
    monthlyMap.set(key, bucket);
    return bucket;
  };
  roles.forEach((role) => {
    monthlyBucket(role.role_received_date).roles += 1;
    if (role.completion_date && role.role_status === 'Filled') monthlyBucket(role.completion_date).filled += 1;
  });
  candidates.forEach((candidate) => {
    monthlyBucket(candidate.date_shared).candidates += 1;
  });
  const monthly = Array.from(monthlyMap.values()).sort((a, b) => a.sortKey - b.sortKey).slice(-6);
  const monthlyTotals = [
    { name: 'Roles', value: monthly.reduce((total, item) => total + item.roles, 0) },
    { name: 'Candidates', value: monthly.reduce((total, item) => total + item.candidates, 0) },
    { name: 'Filled', value: monthly.reduce((total, item) => total + item.filled, 0) },
  ];

  const oldestActive = [...activeRoles].sort((a, b) => roleAging(b) - roleAging(a)).slice(0, 5);
  const recentCandidates = candidates.slice(0, 5);
  const recentRoles = roles.slice(0, 5);
  const secondaryMetrics: Array<{ label: string; value: number; icon: LucideIcon }> = [
    { label: 'Total Clients', value: clients.length, icon: Users },
    { label: 'Active Clients', value: clients.filter((client) => client.client_status === 'Active').length, icon: CheckCircle2 },
    { label: 'Total Roles', value: roles.length, icon: BriefcaseBusiness },
    { label: 'Selected Candidates', value: candidateCounts.selected, icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-5 md:grid-cols-3">
        <KpiCard label="Active Roles" value={activeRoles.length} detail={`${filledRoles.length} filled roles`} icon={BriefcaseBusiness} tone="red" />
        <KpiCard label="Total Candidates Shared" value={candidateCounts.total} detail={`${candidateCounts.pending} pending feedback`} icon={Users} tone="teal" />
        <KpiCard label="Average Active Aging" value={`${averageAging}d`} detail={`${activeRoleStatuses.join(', ')} roles`} icon={Clock} tone="violet" />
      </section>

      <section className="glass-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="eyebrow">Move work forward</p>
          <p className="mt-1 text-sm font-semibold text-ink">Start with the actions you use most.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <NavLink className="quick-action" to="/roles"><Plus size={14} className="text-brand-600" />Create role<ArrowUpRight size={13} className="text-slate-400" /></NavLink>
          <NavLink className="quick-action" to="/candidates"><Users size={14} className="text-brand-600" />Review candidates<ArrowUpRight size={13} className="text-slate-400" /></NavLink>
          <NavLink className="quick-action" to="/resume-database"><Search size={14} className="text-brand-600" />Search resumes<ArrowUpRight size={13} className="text-slate-400" /></NavLink>
          <NavLink className="quick-action" to="/command-centre"><Clock size={14} className="text-brand-600" />Open My Day<ArrowUpRight size={13} className="text-slate-400" /></NavLink>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {secondaryMetrics.map(({ label, value, icon: Icon }) => (
          <div key={label} className="glass-panel border-l-4 border-l-brand-500 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <div className="brand-icon-tile p-2"><Icon size={18} /></div>
            </div>
            <div className="mt-3 text-2xl font-semibold">{value}</div>
          </div>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <div className="glass-panel min-w-0 p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Monthly Recruitment Activity</h2>
          </div>
          <div className="h-72" role="img" aria-label="Monthly recruitment activity chart">
            {monthly.length ? <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly} margin={{ top: 18, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid stroke={truhyrePalette.grid} vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend />
                <Line name="Roles" type="monotone" dataKey="roles" stroke={truhyrePalette.brand500} strokeWidth={2} dot={{ r: 3 }}>
                  <LabelList dataKey="roles" position="top" fill={truhyrePalette.brand500} fontSize={10} />
                </Line>
                <Line name="Candidates" type="monotone" dataKey="candidates" stroke={truhyrePalette.ink} strokeWidth={2} dot={{ r: 3 }}>
                  <LabelList dataKey="candidates" position="bottom" fill={truhyrePalette.ink} fontSize={10} />
                </Line>
                <Line name="Filled" type="monotone" dataKey="filled" stroke={truhyrePalette.brand600} strokeWidth={2} dot={{ r: 3 }}>
                  <LabelList dataKey="filled" position="top" fill={truhyrePalette.brand600} fontSize={10} />
                </Line>
              </LineChart>
            </ResponsiveContainer> : <ChartEmptyState message="No monthly activity yet" />}
          </div>
          <ChartValueSummary items={monthlyTotals} />
        </div>

        <div className="glass-panel min-w-0 p-5">
          <h2 className="mb-4 font-semibold">Candidates by Status</h2>
          <div className="h-72" role="img" aria-label="Candidates by status chart">
            {candidatesByStatus.some((entry) => entry.value > 0) ? <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                <Pie data={candidatesByStatus.filter((entry) => entry.value > 0)} dataKey="value" nameKey="name" innerRadius="42%" outerRadius="58%" paddingAngle={3} label={renderCandidateStatusLabel} labelLine={{ stroke: truhyrePalette.muted, strokeWidth: 1.5 }}>
                  {candidatesByStatus.filter((entry) => entry.value > 0).map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer> : <ChartEmptyState message="No candidate status data yet" />}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{candidatesByStatus.map((entry) => <div key={entry.name} aria-label={`${entry.name}: ${entry.value}`} className="rounded-md bg-slate-50 p-2 text-center"><div className="text-lg font-semibold" style={{ color: entry.color }}>{entry.value}</div><div className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500" title={entry.name}>{entry.name}</div></div>)}</div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="glass-panel min-w-0 p-5">
          <h2 className="mb-4 font-semibold">Roles by Status</h2>
          <div className="h-64" role="img" aria-label="Roles by status chart">
            {rolesByStatus.some((entry) => entry.value > 0) ? <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rolesByStatus}>
                <CartesianGrid stroke={truhyrePalette.grid} vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {rolesByStatusWithColor.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                  <LabelList dataKey="value" position="top" fill={truhyrePalette.ink} fontSize={11} />
                </Bar>
              </BarChart>
            </ResponsiveContainer> : <ChartEmptyState message="No role status data yet" />}
          </div>
          <ChartValueSummary items={rolesByStatusWithColor} />
        </div>
        <div className="glass-panel min-w-0 p-5">
          <h2 className="mb-4 font-semibold">Role Aging Distribution</h2>
          <div className="h-64" role="img" aria-label="Role aging distribution chart">
            {agingDistribution.some((entry) => entry.value > 0) ? <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agingDistribution}>
                <CartesianGrid stroke={truhyrePalette.grid} vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {agingDistribution.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                  <LabelList dataKey="value" position="top" fill={truhyrePalette.ink} fontSize={11} />
                </Bar>
              </BarChart>
            </ResponsiveContainer> : <ChartEmptyState message="No active role aging data yet" />}
          </div>
          <ChartValueSummary items={agingDistribution} />
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <div className="glass-panel overflow-hidden xl:col-span-1">
          <div className="border-b border-slate-100 p-5 font-semibold">Oldest Active Roles</div>
          {oldestActive.map((role) => (
            <div key={role.id} className="border-b border-slate-100 p-4 last:border-0">
              <div className="font-semibold">{role.job_title}</div>
              <div className="mt-1 text-sm text-slate-500">{clientName(role.client_id, clients)}</div>
              <div className="mt-3 flex items-center gap-2">
                <AgingBadge days={roleAging(role)} />
                <Badge label={role.role_status} />
              </div>
            </div>
          ))}
        </div>
        <div className="glass-panel overflow-hidden xl:col-span-2">
          <div className="border-b border-slate-100 p-5 font-semibold">Recent Activity</div>
          <div className="grid md:grid-cols-2">
            <div className="border-b border-slate-100 md:border-b-0 md:border-r">
              {recentCandidates.map((candidate) => {
                const role = roles.find((item) => item.id === candidate.role_id);
                return (
                  <div key={candidate.id} className="border-b border-slate-100 p-4 last:border-0">
                    <div className="font-semibold">{candidate.candidate_name}</div>
                    <div className="mt-1 text-sm text-slate-500">
                      {role?.job_title ?? 'Unknown role'} · {formatDate(candidate.date_shared)}
                    </div>
                    <div className="mt-2">
                      <Badge label={candidate.status} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div>
              {recentRoles.map((role) => (
                <div key={role.id} className="border-b border-slate-100 p-4 last:border-0">
                  <div className="font-semibold">{role.job_title}</div>
                  <div className="mt-1 text-sm text-slate-500">
                    {clientName(role.client_id, clients)} · {formatDate(role.role_received_date)}
                  </div>
                  <div className="mt-2">
                    <Badge label={role.role_status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
