-- Candidate pipeline, assignment, interview tracking, and daily team attendance.
alter table public.candidate_submissions add column if not exists candidate_email text;
alter table public.candidate_submissions add column if not exists candidate_phone text;
alter table public.candidate_submissions add column if not exists resume_url text;
alter table public.candidate_submissions add column if not exists source text not null default 'role_submission';
alter table public.candidate_submissions add column if not exists assigned_to uuid references public.profiles(id) on delete set null;
alter table public.candidate_submissions add column if not exists interview_comments text;
alter table public.candidate_submissions add column if not exists interview_date date;

alter table public.candidate_submissions drop constraint if exists candidate_submissions_status_check;
alter table public.candidate_submissions add constraint candidate_submissions_status_check check (status in ('New', 'Screening', 'Assigned', 'Interview Scheduled', 'Interviewed', 'Pending', 'Selected', 'Rejected', 'On Hold'));
alter table public.candidate_submissions add constraint candidate_submissions_source_check check (source in ('career_portal', 'hr_lead', 'role_submission'));
create index if not exists candidate_submissions_assigned_to_idx on public.candidate_submissions(assigned_to);
create index if not exists candidate_submissions_email_idx on public.candidate_submissions(lower(candidate_email));

create table if not exists public.staff_attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  attendance_date date not null,
  status text not null check (status in ('Present', 'Absent', 'Half day - first half', 'Half day - second half', 'Leave')),
  remark text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, attendance_date)
);

create index if not exists staff_attendance_date_idx on public.staff_attendance(attendance_date desc);
drop trigger if exists staff_attendance_updated_at on public.staff_attendance;
create trigger staff_attendance_updated_at before update on public.staff_attendance
for each row execute function public.set_updated_at();
