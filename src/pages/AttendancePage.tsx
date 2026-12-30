import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CheckCircle2,
  FileCheck2,
  FileClock,
  Info,
  Palmtree,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  approveAttendanceBatch,
  fetchAttendanceReview,
  fetchSelfAttendance,
  saveSelfAttendance,
  type AttendanceCalendarEntry,
  type AttendanceReviewMember,
  type AuthProfile,
} from '../lib/apiClient';
import { holidays } from '../data/holidays';
import type { AttendanceStatus } from '../types/recruitment';

const statuses: AttendanceStatus[] = ['Present', 'Absent', 'Half day - first half', 'Half day - second half', 'Leave'];
const pad = (value: number) => String(value).padStart(2, '0');
const key = (year: number, month: number, day: number) => `${year}-${pad(month)}-${pad(day)}`;
const count = (year: number, month: number) => new Date(year, month, 0).getDate();
const monthName = (month: number, year?: number) => new Date(year ?? 2020, month - 1, 1).toLocaleString(undefined, { month: 'long' });

const statusClasses: Record<string, string> = {
  Present: 'border-brand-200 bg-brand-50 text-brand-800',
  Absent: 'border-slate-300 bg-slate-200 text-slate-800',
  Leave: 'border-brand-300 bg-brand-100 text-brand-900',
  'Half day - first half': 'border-brand-200 bg-brand-50 text-brand-700',
  'Half day - second half': 'border-slate-200 bg-slate-100 text-slate-700',
};

function statusTone(status?: string) {
  if (status === 'Present') return 'bg-brand-500';
  if (status === 'Absent') return 'bg-slate-500';
  if (status === 'Leave') return 'bg-brand-600';
  if (status === 'Half day - first half') return 'bg-brand-300';
  if (status === 'Half day - second half') return 'bg-slate-400';
  return 'bg-slate-300';
}

function isRestrictedHoliday(value?: string | null) {
  return Boolean(value?.endsWith('(RH)'));
}

function initials(name?: string) {
  return (name || 'Team member').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

function approvalLabel(record?: AttendanceCalendarEntry) {
  if (!record) return 'Not submitted';
  if (record.approval_status === 'approved') return 'Approved';
  if (record.approval_status === 'rejected') return 'Needs update';
  return 'Awaiting approval';
}

function MonthPicker({ year, month, setYear, setMonth }: { year: number; month: number; setYear: (value: number) => void; setMonth: (value: number) => void }) {
  const currentYear = new Date().getFullYear();
  const years = Array.from(new Set([currentYear - 1, currentYear, currentYear + 1, currentYear + 2, 2027])).sort((left, right) => left - right);
  return <div className="flex flex-nowrap items-center gap-2"><label className="sr-only" htmlFor="attendance-year">Attendance year</label><select id="attendance-year" aria-label="Attendance year" className="field w-[92px] bg-white px-2 text-xs sm:w-[104px]" value={year} onChange={(event) => setYear(Number(event.target.value))}>{years.map((value) => <option key={value} value={value}>{value}</option>)}</select><label className="sr-only" htmlFor="attendance-month">Attendance month</label><select id="attendance-month" aria-label="Attendance month" className="field w-[122px] bg-white px-2 text-xs sm:w-[138px]" value={month} onChange={(event) => setMonth(Number(event.target.value))}>{Array.from({ length: 12 }, (_, index) => index + 1).map((value) => <option key={value} value={value}>{monthName(value)}</option>)}</select></div>;
}

function Legend() {
  const items: Array<[string, string, string]> = [['Unmarked', 'border-slate-200 bg-slate-50 text-slate-500', 'bg-slate-300'], ['Present', statusClasses.Present, statusTone('Present')], ['Absent', statusClasses.Absent, statusTone('Absent')], ['Leave', statusClasses.Leave, statusTone('Leave')], ['1st half', statusClasses['Half day - first half'], statusTone('Half day - first half')], ['2nd half', statusClasses['Half day - second half'], statusTone('Half day - second half')], ['Holiday', 'border-brand-100 bg-brand-50/60 text-brand-700', 'bg-brand-500'], ['Restricted holiday', 'border-brand-300 bg-brand-100 text-brand-900', 'bg-brand-700']];
  return <div className="attendance-legend flex flex-wrap gap-2" aria-label="Attendance legend">{items.map(([label, classes, dot]) => <span key={label} className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${classes}`}><span className={`h-1.5 w-1.5 rounded-full ${dot}`} />{label}</span>)}</div>;
}

function CalendarGrid({ year, month, records, onSelect, selected, labelledBy, memberName }: { year: number; month: number; records: Map<string, AttendanceCalendarEntry>; onSelect?: (day: number) => void; selected?: string; labelledBy?: string; memberName?: string }) {
  const firstDay = new Date(year, month - 1, 1).getDay();
  const days = count(year, month);
  const cells = Array.from({ length: Math.ceil((firstDay + days) / 7) * 7 }, (_, index) => index - firstDay + 1);
  const today = new Date();
  const todayKey = key(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (
    <div className="overflow-x-auto" role="grid" aria-label={`${monthName(month, year)} ${year} attendance calendar`} aria-labelledby={labelledBy}>
      <div className="attendance-calendar min-w-[520px] rounded-2xl border border-slate-200 bg-slate-50/70 p-2 sm:min-w-0 sm:p-3">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {weekdays.map((day) => <div key={day} role="columnheader" className="px-1.5 py-1.5 text-left text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400 sm:px-2 sm:text-[10px] sm:tracking-[0.14em]">{day}</div>)}
          {cells.map((day, index) => {
            const dateKey = day > 0 && day <= days ? key(year, month, day) : '';
            const holiday = holidays[dateKey];
            const record = records.get(dateKey);
            const isToday = dateKey === todayKey;
            const isSelected = dateKey === selected;
            const weekday = dateKey ? new Date(year, month - 1, day).getDay() : -1;
            const weekend = weekday === 0 || weekday === 6;
            const statusLabel = record?.status || (holiday ? 'Holiday' : 'Not marked');
            const approval = record?.approval_status === 'pending' ? 'Awaiting approval' : record?.approval_status === 'approved' ? 'Approved' : record?.approval_status === 'rejected' ? 'Needs update' : '';
            const accessibleLabel = dateKey
              ? `${memberName ? `${memberName} ` : ''}${day} ${monthName(month, year)} ${year} · ${statusLabel}${approval ? ` · ${approval}` : ''}`
              : 'empty';
            const classes = !dateKey
              ? 'border-transparent bg-transparent'
              : record
                ? statusClasses[record.status] || 'border-slate-200 bg-white text-slate-700 shadow-sm'
                : holiday
                  ? isRestrictedHoliday(holiday)
                    ? 'border-brand-300 bg-brand-100 text-brand-900'
                    : 'border-brand-100 bg-brand-50/60 text-brand-700'
                  : weekend
                    ? 'border-slate-100 bg-slate-100/70 text-slate-400'
                    : 'border-white bg-white text-slate-500 shadow-sm hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md';
            return <div key={`${dateKey || 'empty'}-${index}`} role="gridcell" aria-selected={dateKey ? isSelected : undefined} className="min-w-0">
              <button type="button" disabled={!dateKey} onClick={() => dateKey && onSelect?.(day)} aria-label={accessibleLabel} aria-current={isToday ? 'date' : undefined} aria-pressed={isSelected} title={dateKey ? `${statusLabel}${approval ? ` · ${approval}` : ''}` : undefined} data-calendar-day={dateKey || undefined} data-status={record?.status || (holiday ? 'Holiday' : 'Unmarked')} data-holiday-type={holiday ? (isRestrictedHoliday(holiday) ? 'restricted' : 'regular') : undefined} className={`attendance-day group relative flex min-h-[72px] w-full flex-col rounded-xl border p-1.5 text-left transition hover:-translate-y-0.5 sm:min-h-[104px] sm:p-2.5 ${classes} ${isSelected ? 'z-10 ring-2 ring-brand-500 ring-offset-2' : ''}`}>
              {dateKey && <><div className="flex items-start justify-between gap-1"><span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold sm:h-8 sm:w-8 sm:text-sm ${isToday ? 'bg-brand-600 text-white shadow-sm' : 'bg-white/70'}`}>{day}</span>{isToday && <span className="hidden rounded-full bg-brand-100 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-brand-700 sm:inline">Today</span>}</div>{holiday && <span className="mt-1 line-clamp-1 text-[8px] font-semibold leading-tight sm:mt-2 sm:text-[9px]">{holiday}</span>}{record ? <div className="mt-auto space-y-0.5 sm:space-y-1"><span className="inline-flex max-w-full items-center gap-1 text-[9px] font-bold sm:gap-1.5 sm:text-[10px]"><span className={`h-1.5 w-1.5 shrink-0 rounded-full sm:h-2 sm:w-2 ${statusTone(record.status)}`} aria-hidden="true" /><span className="truncate">{statusLabel}</span></span>{approval && <span className="hidden truncate text-[9px] font-medium opacity-70 sm:block">{approval}</span>}</div> : <span className="mt-auto truncate text-[9px] font-medium opacity-60 sm:text-[10px]">{statusLabel}</span>}{isSelected && <span className="hidden mt-1 text-[8px] font-bold uppercase tracking-wider text-brand-700 sm:block">Selected</span>}</>}
              </button>
            </div>;
          })}
        </div>
      </div>
    </div>
  );
}

function CalendarLoading() {
  return <div className="attendance-calendar-loading" role="status" aria-label="Loading attendance calendar"><span className="attendance-loading-dot" aria-hidden="true" />Loading attendance…</div>;
}

function StatCard({ icon: Icon, label, value, detail, tone = 'brand' }: { icon: typeof CalendarCheck; label: string; value: string | number; detail: string; tone?: 'brand' | 'ink' }) {
  return <div className="attendance-stat relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><span className={`absolute inset-y-0 left-0 w-1 ${tone === 'ink' ? 'bg-slate-400' : 'bg-brand-500'}`} /><div className="flex items-start justify-between gap-3 pl-1"><div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div><span className={`brand-icon-tile h-10 w-10 ${tone === 'ink' ? 'border-slate-200 bg-slate-100 text-ink' : ''}`}><Icon size={17} /></span></div></div>;
}

function PageFrame({ title, eyebrow, subtitle, year, month, setYear, setMonth, error, message, onToday, onRetry, children }: { title: string; eyebrow: string; subtitle: string; year: number; month: number; setYear: (value: number) => void; setMonth: (value: number) => void; error?: string | null; message?: string | null; onToday?: () => void; onRetry?: () => void; children: ReactNode }) {
  const shift = (offset: number) => { const next = new Date(year, month - 1 + offset, 1); setYear(next.getFullYear()); setMonth(next.getMonth() + 1); };
  return <div className="attendance-page space-y-5 pb-10"><section className="attendance-hero overflow-hidden rounded-3xl shadow-soft"><div className="flex flex-col gap-5 px-5 py-5 sm:px-7 sm:py-6 md:flex-row md:items-center md:justify-between"><div className="flex min-w-0 items-start gap-3"><span className="attendance-hero-icon mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"><CalendarCheck size={21} /></span><div className="min-w-0"><p className="attendance-hero-eyebrow">{eyebrow}</p><h2 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-[1.75rem]">{title}</h2><p className="mt-1.5 max-w-2xl text-sm leading-5 text-white/75">{subtitle}</p></div></div><div className="attendance-period flex shrink-0 items-center justify-between gap-2 rounded-2xl p-2 md:ml-4 md:justify-end"><button type="button" className="attendance-period-button h-9 px-3 text-xs" aria-label="Go to current month" onClick={onToday ?? (() => { const today = new Date(); setYear(today.getFullYear()); setMonth(today.getMonth() + 1); })}><Sun size={14} />Today</button><button type="button" className="attendance-period-button h-9 w-9 p-0" aria-label="Previous month" onClick={() => shift(-1)}><ChevronLeft size={17} /></button><div><p className="mb-1 px-1 text-[9px] font-bold uppercase tracking-[0.16em] text-white/60">Viewing period</p><MonthPicker {...{ year, month, setYear, setMonth }} /></div><button type="button" className="attendance-period-button h-9 w-9 p-0" aria-label="Next month" onClick={() => shift(1)}><ChevronRight size={17} /></button></div></div></section>{error && <div role="alert" className="attendance-alert flex flex-wrap items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800"><CircleAlert size={16} /><span className="min-w-0 flex-1">{error}</span>{onRetry && <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={onRetry}>Retry loading attendance</button>}</div>}{message && <div role="status" className="attendance-alert flex items-center gap-2 rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-700"><CheckCircle2 size={16} />{message}</div>}{children}</div>;
}

function MonthToolbar({ year, month, countLabel }: { year: number; month: number; countLabel: string }) {
  return <div className="attendance-calendar-toolbar flex flex-col gap-3 border-b border-slate-100 pb-4"><div className="flex items-start gap-3"><span className="attendance-section-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><CalendarDays size={17} /></span><div><p className="text-base font-semibold text-ink">{monthName(month, year)} {year}</p><p className="mt-0.5 text-xs text-slate-500">{countLabel}</p></div></div><Legend /> </div>;
}

function StatusChoices({ value, onChange }: { value: AttendanceStatus; onChange: (value: AttendanceStatus) => void }) {
  const choices: Array<{ value: AttendanceStatus; label: string; tone: string }> = [
    { value: 'Present', label: 'Present', tone: statusClasses.Present },
    { value: 'Absent', label: 'Absent', tone: statusClasses.Absent },
    { value: 'Half day - first half', label: '1st half', tone: statusClasses['Half day - first half'] },
    { value: 'Half day - second half', label: '2nd half', tone: statusClasses['Half day - second half'] },
    { value: 'Leave', label: 'Leave', tone: statusClasses.Leave },
  ];
  return <div className="attendance-status-grid grid grid-cols-2 gap-2 sm:grid-cols-5" role="group" aria-label="Attendance status choices">{choices.map((choice) => <button key={choice.value} type="button" aria-pressed={value === choice.value} onClick={() => onChange(choice.value)} className={`attendance-status-choice min-h-[54px] rounded-2xl border px-2 py-2 text-xs font-semibold transition hover:-translate-y-0.5 hover:shadow-sm ${choice.tone} ${value === choice.value ? 'scale-[1.02] ring-2 ring-brand-500 ring-offset-2 shadow-sm' : 'opacity-70 hover:opacity-100'}`}><span className={`mx-auto mb-1.5 block h-2 w-2 rounded-full ${statusTone(choice.value)}`} aria-hidden="true" />{choice.label}</button>)}</div>;
}

function Executive({ year, month, setYear, setMonth }: { year: number; month: number; setYear: (value: number) => void; setMonth: (value: number) => void }) {
  const [rows, setRows] = useState<AttendanceCalendarEntry[]>([]); const [day, setDay] = useState<number | null>(() => { const today = new Date(); return today.getFullYear() === year && today.getMonth() + 1 === month ? today.getDate() : null; }); const [status, setStatus] = useState<AttendanceStatus>('Present'); const [remark, setRemark] = useState(''); const [error, setError] = useState<string | null>(null); const [message, setMessage] = useState<string | null>(null); const [saving, setSaving] = useState(false); const [loading, setLoading] = useState(true);
  const load = useCallback(async () => { setLoading(true); try { setError(null); setRows((await fetchSelfAttendance(year, month)).attendance); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load attendance.'); } finally { setLoading(false); } }, [year, month]); useEffect(() => { void load(); }, [load]);
  const map = useMemo(() => new Map(rows.map((record) => [record.attendance_date, record])), [rows]); const selected = day ? map.get(key(year, month, day)) : undefined; const totals = useMemo(() => ({ submitted: rows.length, pending: rows.filter((record) => record.approval_status === 'pending').length, approved: rows.filter((record) => record.approval_status === 'approved').length, leave: rows.filter((record) => record.status === 'Leave').length }), [rows]);
  useEffect(() => { if (day && day > count(year, month)) setDay(null); }, [day, year, month]);
  useEffect(() => { if (selected) { setStatus(selected.status as AttendanceStatus); setRemark(selected.remark || ''); } }, [selected]);
  const selectDay = (value: number) => { const record = map.get(key(year, month, value)); setDay(value); setStatus((record?.status as AttendanceStatus) || 'Present'); setRemark(record?.remark || ''); setError(null); setMessage(null); };
  const openToday = () => { const today = new Date(); const todayYear = today.getFullYear(); const todayMonth = today.getMonth() + 1; const record = rows.find((item) => item.attendance_date === key(todayYear, todayMonth, today.getDate())); setYear(todayYear); setMonth(todayMonth); setDay(today.getDate()); setStatus((record?.status as AttendanceStatus) || 'Present'); setRemark(record?.remark || ''); setError(null); setMessage(null); };
  const save = async () => { if (!day) return; if (status === 'Leave' && !remark.trim()) { setError('A leave remark is required.'); return; } setSaving(true); setError(null); try { await saveSelfAttendance({ attendance_date: key(year, month, day), status, remark: remark.trim() || null }); await load(); setMessage('Attendance submitted for HR Lead approval.'); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to submit attendance.'); } finally { setSaving(false); } };
  return <PageFrame {...{ year, month, setYear, setMonth, error, message, onRetry: () => void load() }} eyebrow="My work record" title="My attendance" subtitle="A quick daily check-in. Choose today, select a status, and send it to your HR Lead for approval."><div className="attendance-stats grid grid-cols-2 gap-3 xl:grid-cols-4"><StatCard icon={CalendarCheck} label="Submitted" value={totals.submitted} detail="days marked this month" /><StatCard icon={FileClock} label="Awaiting review" value={totals.pending} detail="pending HR Lead approval" /><StatCard icon={FileCheck2} label="Approved" value={totals.approved} detail="cleared by your lead" /><StatCard icon={Palmtree} label="Leave days" value={totals.leave} detail="leave entries submitted" tone="ink" /></div><div className="attendance-workspace attendance-executive-layout grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]"><section className="attendance-calendar-panel attendance-calendar-card glass-panel p-5 sm:p-6" aria-labelledby="my-calendar-heading" aria-busy={loading}><div className="mb-4 flex items-center justify-between gap-3"><div><p className="eyebrow">Monthly view</p><h3 id="my-calendar-heading" className="mt-1 text-lg font-semibold text-ink">Your attendance</h3></div><button type="button" className="btn-secondary px-3 py-2 text-xs" onClick={openToday}><Sun size={14} />Today</button></div><MonthToolbar year={year} month={month} countLabel="Select a day to update your status." /><div className="attendance-calendar-stage mt-5"><CalendarGrid {...{ year, month, records: map, selected: day ? key(year, month, day) : undefined, onSelect: selectDay, labelledBy: 'my-calendar-heading' }} />{loading && <CalendarLoading />}</div></section><aside className="attendance-action-panel attendance-checkin-card glass-panel overflow-hidden" aria-label="Attendance update panel"><div className="attendance-action-header border-b border-brand-100 p-5 sm:p-6"><div className="flex items-start justify-between gap-3"><div><p className="eyebrow">Daily check-in</p><h3 className="mt-1 text-xl font-semibold text-ink">{day ? `${monthName(month)} ${day}` : 'Start with a day'}</h3></div><span className="brand-icon-tile h-10 w-10"><UserCheck size={18} /></span></div><p className="mt-2 text-xs leading-5 text-slate-500">One update per day · HR Lead approval required</p></div>{day ? <div className="p-5 sm:p-6"><div className="attendance-current rounded-2xl p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Current submission</p><p className="mt-1 font-semibold text-ink">{selected ? `${selected.status} · ${approvalLabel(selected)}` : 'No attendance marked yet'}</p></div><div className="mt-5"><p className="label mb-2">Choose your status</p><StatusChoices value={status} onChange={setStatus} /><label className="sr-only" htmlFor="my-attendance-status">My attendance status</label><select id="my-attendance-status" aria-label="My attendance status" className="sr-only" tabIndex={-1} value={status} onChange={(event) => setStatus(event.target.value as AttendanceStatus)}>{statuses.map((value) => <option key={value} value={value}>{value}</option>)}</select><label className="label mt-5 block" htmlFor="my-attendance-remark">Remark {status === 'Leave' ? '(required)' : '(optional)'}</label><textarea id="my-attendance-remark" aria-label="My attendance remark" className="field mt-2 min-h-[88px] resize-none" placeholder={status === 'Leave' ? 'Tell your HR Lead why you are on leave.' : 'Add context for your HR Lead if needed.'} value={remark} onChange={(event) => setRemark(event.target.value)} /></div><button type="button" className="btn-primary mt-5 w-full justify-center py-3" disabled={saving} onClick={() => void save()}>{saving ? 'Submitting...' : 'Submit for approval'}<Check size={16} /></button>{selected?.approval_status === 'approved' && <p className="mt-3 flex items-center gap-2 text-xs text-brand-700"><FileCheck2 size={14} />This day is already approved. You can submit an update if needed.</p>}</div> : <div className="p-5 sm:p-6"><div className="rounded-2xl border border-dashed border-brand-200 bg-brand-50/60 p-6 text-center"><CalendarDays className="mx-auto text-brand-600" size={27} /><p className="mt-3 text-sm font-semibold text-ink">Pick a day to check in</p><p className="mt-1 text-xs leading-5 text-slate-500">Today is the fastest option, or choose another date from the calendar.</p><button type="button" className="btn-primary mt-4 w-full justify-center" onClick={openToday}><Sun size={15} />Open today</button></div></div>}<div className="border-t border-slate-100 px-5 py-4 sm:px-6"><p className="flex items-start gap-2 text-xs leading-5 text-slate-500"><Info className="mt-0.5 shrink-0 text-brand-600" size={14} />Leave remarks are mandatory. Weekends and holidays are shown for reference.</p></div></aside></div></PageFrame>;
}

/* Kept as a rollback reference while the redesigned lead workspace is validated.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function LegacyLead({ year, month, setYear, setMonth }: { year: number; month: number; setYear: (value: number) => void; setMonth: (value: number) => void }) {
  const [members, setMembers] = useState<AttendanceReviewMember[]>([]); const [rows, setRows] = useState<AttendanceCalendarEntry[]>([]); const [selected, setSelected] = useState<AttendanceCalendarEntry | null>(null); const [error, setError] = useState<string | null>(null); const [message, setMessage] = useState<string | null>(null); const [saving, setSaving] = useState(false);
  const load = useCallback(async () => { try { setError(null); const result = await fetchAttendanceReview(year, month); setMembers(result.members); setRows(result.attendance); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load review calendar.'); } }, [year, month]); useEffect(() => { void load(); }, [load]);
  const map = useMemo(() => new Map(rows.map((record) => [`${record.user_id}:${record.attendance_date}`, record])), [rows]); const pending = rows.filter((record) => record.approval_status === 'pending'); const approved = rows.filter((record) => record.approval_status === 'approved').length; const present = rows.filter((record) => record.status === 'Present').length;
  const decide = async (value: 'approved' | 'rejected') => { if (!selected) return; setSaving(true); try { await approveAttendanceBatch([{ user_id: selected.user_id, attendance_date: selected.attendance_date, approval_status: value, approval_remark: null }]); setSelected(null); setMessage(value === 'approved' ? 'Attendance approved.' : 'Attendance rejected.'); await load(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to update approval.'); } finally { setSaving(false); } };
  const days = count(year, month);
  return <PageFrame {...{ year, month, setYear, setMonth, error, message }} eyebrow="Team control" title="Attendance approvals" subtitle="Review your team’s daily submissions, resolve exceptions and approve them in one place."><div className="grid grid-cols-2 gap-3 xl:grid-cols-4"><StatCard icon={Users} label="Team" value={members.length} detail="people in this review" /><StatCard icon={FileClock} label="Pending" value={pending.length} detail="submissions needing action" /><StatCard icon={FileCheck2} label="Approved" value={approved} detail="cleared this month" /><StatCard icon={CalendarCheck} label="Present" value={present} detail="days recorded" tone="ink" /></div><div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]"><section className="glass-panel overflow-hidden" aria-labelledby="team-calendar-heading"><div className="p-5 sm:p-6"><MonthToolbar year={year} month={month} countLabel={`${members.length} team member${members.length === 1 ? '' : 's'} · click a marked day to review it`} /></div><div className="border-y border-slate-100 bg-slate-50/70 px-5 py-3"><div className="flex items-center gap-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-brand-500" />Pending cells have a red outline <span className="ml-auto hidden sm:inline">Scroll horizontally to see the full month</span></div></div><div className="overflow-x-auto px-5 pb-5"><table className="min-w-[930px] border-separate border-spacing-y-2 text-sm"><caption className="sr-only">Team attendance for {monthName(month, year)} {year}</caption><thead><tr><th className="sticky left-0 z-10 min-w-[210px] bg-white px-3 pb-2 text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Team member</th>{Array.from({ length: days }, (_, index) => { const date = new Date(year, month - 1, index + 1); return <th key={index} className="px-1 pb-2 text-center text-[10px] font-bold text-slate-400"><span className="block text-[9px] font-medium text-slate-300">{date.toLocaleString(undefined, { weekday: 'narrow' })}</span>{index + 1}</th>; })}</tr></thead><tbody>{members.map((member) => <tr key={member.user_id}><th scope="row" className="sticky left-0 z-10 min-w-[210px] rounded-l-2xl border-y border-l border-slate-100 bg-white px-3 py-2 text-left"><span className="flex items-center gap-2.5"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[10px] font-bold text-brand-700 ring-1 ring-brand-100">{initials(member.full_name)}</span><span className="min-w-0"><span className="block truncate font-semibold text-ink">{member.full_name}</span><span className="mt-0.5 block text-[10px] font-medium uppercase tracking-wider text-slate-400">{member.role === 'hr_lead' ? 'HR Lead' : 'HR Executive'}</span></span></span></th>{Array.from({ length: days }, (_, index) => { const record = map.get(`${member.user_id}:${key(year, month, index + 1)}`); return <td key={index} className="border-y border-slate-100 bg-white px-0.5 py-2 last:rounded-r-2xl last:border-r"><button type="button" aria-label={`${member.full_name} ${index + 1}`} title={record ? `${record.status} · ${approvalLabel(record)}` : 'Unmarked'} onClick={() => record && setSelected(record)} className={`h-9 w-full min-w-5 rounded-lg border text-[10px] font-bold transition ${record ? statusClasses[record.status] || 'border-slate-200 bg-slate-50' : 'border-slate-100 bg-slate-50 text-slate-300'} ${record?.approval_status === 'pending' ? 'ring-2 ring-brand-300 ring-offset-1' : ''}`}>{statusShort(record?.status)}</button></td>; })}</tr>)}</tbody></table>{!members.length && <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">No team members found for attendance review.</div>}</div></section><aside className="glass-panel p-5 sm:p-6" aria-label="Attendance review panel"><div className="flex items-start justify-between gap-3"><div><p className="eyebrow">Review queue</p><h3 className="mt-1 text-lg font-semibold text-ink">{pending.length ? `${pending.length} waiting` : 'All caught up'}</h3></div><FileCheck2 className="text-brand-600" size={20} /></div>{pending.length ? <div className="mt-4 space-y-2">{pending.slice(0, 6).map((record) => { const member = members.find((item) => item.user_id === record.user_id); return <button key={`${record.user_id}-${record.attendance_date}`} type="button" onClick={() => setSelected(record)} className={`w-full rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-sm ${selected?.id === record.id ? 'border-brand-300 bg-brand-50' : 'border-slate-100 bg-slate-50/70'}`}><div className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[10px] font-bold text-brand-700">{initials(member?.full_name)}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink">{member?.full_name || 'Team member'}</span><span className="mt-1 block text-xs text-slate-500">{record.attendance_date} · {record.status}</span></span><span className="rounded-full bg-brand-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-700">Review</span></div></button>; })}{pending.length > 6 && <p className="px-1 pt-1 text-xs text-slate-500">+{pending.length - 6} more in the calendar</p>}</div> : <div className="mt-5 rounded-2xl border border-dashed border-brand-200 bg-brand-50/60 p-5 text-center"><Check className="mx-auto text-brand-600" size={27} /><p className="mt-3 text-sm font-semibold text-ink">No pending approvals</p><p className="mt-1 text-xs leading-5 text-slate-500">New executive submissions will appear here.</p></div>}{selected && <div className="mt-5 border-t border-slate-100 pt-5"><div className="flex items-start justify-between gap-3"><div><p className="eyebrow">Selected submission</p><h4 className="mt-1 text-base font-semibold text-ink">{selected.attendance_date}</h4></div><span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusClasses[selected.status] || 'border-slate-200 bg-slate-50'}`}>{selected.status}</span></div><p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{selected.remark || 'No remark added.'}</p>{selected.approval_status === 'pending' ? <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" className="btn-primary" disabled={saving} onClick={() => void decide('approved')}><Check size={15} />Approve</button><button type="button" className="btn-secondary" disabled={saving} onClick={() => void decide('rejected')}><X size={15} />Reject</button></div> : <p className="mt-3 text-xs font-medium text-slate-500">This record is already {approvalLabel(selected).toLowerCase()}.</p>}</div>}<div className="mt-6 border-t border-slate-100 pt-4"><p className="flex items-start gap-2 text-xs leading-5 text-slate-500"><Info className="mt-0.5 shrink-0 text-brand-600" size={14} />A ring around a day means it is waiting for your review. Click any marked day for details.</p></div></aside></div></PageFrame>;
}

*/

function Lead({ year, month, setYear, setMonth }: { year: number; month: number; setYear: (value: number) => void; setMonth: (value: number) => void }) {
  const [members, setMembers] = useState<AttendanceReviewMember[]>([]);
  const [rows, setRows] = useState<AttendanceCalendarEntry[]>([]);
  const [memberId, setMemberId] = useState<string>('');
  const [selected, setSelected] = useState<AttendanceCalendarEntry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError(null);
      const result = await fetchAttendanceReview(year, month);
      setMembers(result.members);
      setRows(result.attendance);
      setMemberId((current) => result.members.some((member) => member.user_id === current) ? current : result.members[0]?.user_id || '');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load review calendar.');
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { void load(); }, [load]);

  const teamRows = useMemo(() => rows.filter((record) => record.user_id === memberId), [rows, memberId]);
  const calendar = useMemo(() => new Map(teamRows.map((record) => [record.attendance_date, record])), [teamRows]);
  const pending = rows.filter((record) => record.approval_status === 'pending');
  const approved = rows.filter((record) => record.approval_status === 'approved').length;
  const present = rows.filter((record) => record.status === 'Present').length;
  const selectedMember = members.find((member) => member.user_id === memberId);
  const selectedPending = pending.filter((record) => record.user_id === memberId).length;
  const marked = teamRows.length;
  const days = count(year, month);

  useEffect(() => {
    if (selected && (selected.user_id !== memberId || !selected.attendance_date.startsWith(`${year}-${pad(month)}-`))) setSelected(null);
  }, [memberId, month, selected, year]);

  const openToday = () => {
    const today = new Date();
    setYear(today.getFullYear());
    setMonth(today.getMonth() + 1);
    setSelected(null);
  };

  const selectRecord = (day: number) => setSelected(calendar.get(key(year, month, day)) || null);
  const decide = async (record: AttendanceCalendarEntry | null, value: 'approved' | 'rejected') => {
    if (!record) return;
    setSaving(true);
    try {
      await approveAttendanceBatch([{ user_id: record.user_id, attendance_date: record.attendance_date, approval_status: value, approval_remark: null }]);
      setSelected(null);
      setMessage(value === 'approved' ? 'Attendance approved.' : 'Attendance returned for update.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update approval.');
    } finally { setSaving(false); }
  };

  const approveAll = async () => {
    if (!pending.length) return;
    setSaving(true);
    try {
      await approveAttendanceBatch(pending.map((record) => ({ user_id: record.user_id, attendance_date: record.attendance_date, approval_status: 'approved' as const, approval_remark: null })));
      setSelected(null);
      setMessage(`${pending.length} attendance ${pending.length === 1 ? 'submission' : 'submissions'} approved.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to approve attendance.');
    } finally { setSaving(false); }
  };

  return <PageFrame {...{ year, month, setYear, setMonth, error, message, onToday: openToday, onRetry: () => void load() }} eyebrow="Team control" title="Attendance approvals" subtitle="Review only what needs attention. Choose a person, inspect the month, and approve a submission in one clear flow.">
    <div className="attendance-stats grid grid-cols-2 gap-3 xl:grid-cols-4">
      <StatCard icon={FileClock} label="Needs review" value={pending.length} detail="submissions awaiting action" />
      <StatCard icon={Users} label="Team" value={members.length} detail="people in this review" />
      <StatCard icon={FileCheck2} label="Approved" value={approved} detail="cleared this month" />
      <StatCard icon={CalendarCheck} label="Present" value={present} detail="team days recorded" tone="ink" />
    </div>

    <div className="attendance-lead-overview">
    <section className="attendance-member-switcher attendance-team-roster glass-panel p-4 sm:p-5" aria-labelledby="team-selector-heading">
      <div className="attendance-team-roster-header flex flex-col gap-1">
        <p className="eyebrow">Monthly review workspace</p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h3 id="team-selector-heading" className="mt-1 text-lg font-semibold text-ink">Choose a team member</h3><p className="mt-1 text-xs text-slate-500">Open a calendar, inspect the marked days, and clear pending approvals.</p></div>
          {selectedMember && <span className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700">Reviewing {selectedMember.full_name}</span>}
        </div>
      </div>
      {!!members.length && <div className="attendance-team-members mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-2 xl:grid-cols-3" role="group" aria-label="Team members">{members.map((member) => { const memberPending = pending.filter((record) => record.user_id === member.user_id).length; const active = member.user_id === memberId; return <button key={member.user_id} type="button" aria-label={`Review ${member.full_name}`} aria-pressed={active} onClick={() => { setMemberId(member.user_id); setSelected(null); }} className={`attendance-member-card flex items-center gap-3 rounded-xl border p-3 text-left transition ${active ? 'border-brand-300 bg-brand-50 shadow-sm' : 'border-slate-100 bg-slate-50/60 hover:border-brand-200 hover:bg-white hover:shadow-sm'}`}><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold ${active ? 'bg-brand-600 text-white' : 'bg-white text-brand-700 ring-1 ring-brand-100'}`}>{initials(member.full_name)}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink">{member.full_name}</span><span className="mt-0.5 block text-[10px] uppercase tracking-wider text-slate-400">{member.role === 'hr_lead' ? 'HR Lead' : 'HR Executive'}</span></span><span className="flex shrink-0 flex-col items-end gap-1">{memberPending > 0 ? <span className="rounded-full bg-brand-600 px-2 py-1 text-[10px] font-bold text-white">{memberPending} pending</span> : <span className="text-[10px] font-semibold text-slate-400">Clear</span>}{active && <span className="text-[9px] font-bold uppercase tracking-wider text-brand-700">Selected</span>}</span></button>; })}</div>}
      {selectedMember && <div className="attendance-team-summary mt-4 border-t border-slate-100 pt-4"><div className="grid grid-cols-3 gap-2 sm:max-w-md"><div><p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Marked</p><p className="mt-1 text-lg font-semibold text-ink">{marked}<span className="text-xs font-normal text-slate-400">/{days}</span></p></div><div><p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Pending</p><p className="mt-1 text-lg font-semibold text-brand-700">{selectedPending}</p></div><div><p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Completion</p><p className="mt-1 text-lg font-semibold text-ink">{Math.round((marked / days) * 100)}%</p></div></div><div className="mt-3 h-1.5 max-w-md overflow-hidden rounded-full bg-slate-100" aria-label={`${Math.round((marked / days) * 100)} percent of the month marked`}><span className="block h-full rounded-full bg-brand-500 transition-all" style={{ width: `${Math.min(100, Math.round((marked / days) * 100))}%` }} /></div></div>}
      {!members.length && <div className="mt-4 rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">No team members found for attendance review.</div>}
    </section>

    <div className="attendance-workspace attendance-lead-layout grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="attendance-calendar-panel attendance-calendar-card glass-panel p-4 sm:p-5" aria-labelledby="team-calendar-heading" aria-busy={loading}>
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="eyebrow">Calendar</p><h3 id="team-calendar-heading" className="mt-1 text-lg font-semibold text-ink">{selectedMember?.full_name || 'Select a team member'}</h3><p className="mt-1 text-xs text-slate-500">Click a marked day to inspect the submission.</p></div><span className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700">{monthName(month, year)} {year}</span></div>
        <div className="mt-4"><Legend /></div>
        <div className="attendance-calendar-stage mt-4"><CalendarGrid year={year} month={month} records={calendar} selected={selected?.attendance_date} onSelect={selectRecord} labelledBy="team-calendar-heading" memberName={selectedMember?.full_name} />{loading && <CalendarLoading />}</div>
      </section>

      <aside className="attendance-action-panel attendance-queue glass-panel overflow-hidden" aria-label="Attendance review queue">
        <div className="border-b border-brand-100 bg-gradient-to-br from-brand-50 to-white p-5"><div className="flex items-start justify-between gap-3"><div><p className="eyebrow">Approval queue</p><h3 className="mt-1 text-xl font-semibold text-ink">{pending.length ? `${pending.length} waiting` : 'All caught up'}</h3><p className="mt-1 text-xs leading-5 text-slate-500">Approve the whole day’s queue together, or return an individual submission for correction.</p></div><span className="brand-icon-tile h-10 w-10"><FileCheck2 size={18} /></span></div>{pending.length > 0 && <button type="button" className="btn-primary mt-4 w-full justify-center" disabled={saving} onClick={() => void approveAll()} aria-label="Approve all pending attendance">Approve all pending <Check size={15} /></button>}</div>
        <div className="max-h-[420px] space-y-2 overflow-y-auto p-4">{pending.length ? pending.map((record) => { const member = members.find((item) => item.user_id === record.user_id); const active = selected?.id === record.id; const openRecord = () => { const [recordYear, recordMonth] = record.attendance_date.split('-').map(Number); setYear(recordYear); setMonth(recordMonth); setMemberId(record.user_id); setSelected(record); }; return <div key={`${record.user_id}-${record.attendance_date}`} className={`rounded-xl border p-3 transition ${active ? 'border-brand-300 bg-brand-50 shadow-sm' : 'border-slate-100 bg-slate-50/70 hover:border-brand-200 hover:bg-white hover:shadow-sm'}`}><button type="button" aria-pressed={active} onClick={openRecord} className="flex w-full items-center gap-3 text-left"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-[10px] font-bold text-brand-800">{initials(member?.full_name)}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink">{member?.full_name || 'Team member'}</span><span className="mt-1 block text-xs text-slate-500">{record.attendance_date} · {record.status}</span></span><ChevronRight size={15} className="text-brand-500" /></button><div className="mt-3 grid grid-cols-2 gap-2 border-t border-brand-100/70 pt-3"><button type="button" className="btn-primary justify-center px-2 py-2 text-[11px]" disabled={saving} onClick={() => void decide(record, 'approved')} aria-label={`Approve this submission for ${member?.full_name || 'team member'}`}><Check size={13} />Approve</button><button type="button" className="btn-secondary justify-center px-2 py-2 text-[11px]" disabled={saving} onClick={() => void decide(record, 'rejected')} aria-label={`Return this submission for ${member?.full_name || 'team member'}`}><X size={13} />Return</button></div></div>; }) : <div className="rounded-2xl border border-dashed border-brand-200 bg-brand-50/60 p-6 text-center"><Check className="mx-auto text-brand-600" size={28} /><p className="mt-3 text-sm font-semibold text-ink">No pending approvals</p><p className="mt-1 text-xs leading-5 text-slate-500">New executive submissions will appear here.</p></div>}
          {selected && <div className="mt-4 border-t border-slate-100 pt-4"><div className="flex items-start justify-between gap-3"><div><p className="eyebrow">Selected submission</p><h4 className="mt-1 text-base font-semibold text-ink">{selected.attendance_date}</h4></div><span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusClasses[selected.status] || 'border-slate-200 bg-slate-50'}`}>{selected.status}</span></div><p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm leading-5 text-slate-600">{selected.remark || 'No remark added.'}</p>{selected.approval_status === 'pending' ? <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" className="btn-primary" disabled={saving} onClick={() => void decide(selected, 'approved')}><Check size={15} />Approve</button><button type="button" className="btn-secondary" disabled={saving} onClick={() => void decide(selected, 'rejected')}><X size={15} />Return</button></div> : <p className="mt-3 text-xs font-medium text-slate-500">This record is already {approvalLabel(selected).toLowerCase()}.</p>}</div>}
        </div>
        <div className="border-t border-slate-100 px-5 py-4"><p className="flex items-start gap-2 text-xs leading-5 text-slate-500"><Info className="mt-0.5 shrink-0 text-brand-600" size={14} />Leave remarks are mandatory. Weekends and {year} holidays remain visible for planning.</p></div>
      </aside>
    </div>
    </div>
  </PageFrame>;
}

export function AttendancePage({ role }: { role?: AuthProfile['role'] }) { const now = new Date(); const [year, setYear] = useState(now.getFullYear()); const [month, setMonth] = useState(now.getMonth() + 1); return role === 'hr_executive' ? <Executive {...{ year, month, setYear, setMonth }} /> : <Lead {...{ year, month, setYear, setMonth }} />; }
