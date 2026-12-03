-- v0.2 extension. Run AFTER schema.sql in the dedicated personal project.
begin;
create table if not exists public.ustoz_lesson_days (
 owner_id bigint not null, lesson_date date not null,
 confirmed boolean not null default false, expected_count integer not null check(expected_count between 0 and 12),
 primary key(owner_id,lesson_date)
);
create table if not exists public.ustoz_lessons (
 id bigint generated always as identity primary key,
 owner_id bigint not null, lesson_date date not null, period integer not null check(period between 1 and 12),
 class_name text not null, subject text not null, topic text not null,
 source_excerpt text not null default '',
 unique(owner_id,lesson_date,period),
 foreign key(owner_id,lesson_date) references public.ustoz_lesson_days(owner_id,lesson_date)
);
create table if not exists public.ustoz_lesson_jobs (
 owner_id bigint not null, lesson_date date not null, lesson_id bigint not null references public.ustoz_lessons(id),
 input jsonb not null, status text not null default 'queued' check(status in ('queued','running','ready','error')),
 materials jsonb, started_at timestamptz, updated_at timestamptz not null default now(),
 primary key(owner_id,lesson_date,lesson_id),
 check(status <> 'ready' or materials is not null)
);
create table if not exists public.ustoz_lesson_reports (
 owner_id bigint not null, lesson_date date not null, sent_at timestamptz,
 primary key(owner_id,lesson_date)
);
-- Explicitly link the personal Telegram owner to a verified Supabase Auth UUID.
create table if not exists public.ustoz_lesson_accounts (
 owner_id bigint primary key, user_id uuid not null unique references auth.users(id) on delete cascade
);
alter table public.ustoz_lesson_days enable row level security;
alter table public.ustoz_lessons enable row level security;
alter table public.ustoz_lesson_jobs enable row level security;
alter table public.ustoz_lesson_reports enable row level security;
alter table public.ustoz_lesson_accounts enable row level security;
revoke all on public.ustoz_lesson_days,public.ustoz_lessons,public.ustoz_lesson_jobs,public.ustoz_lesson_reports,public.ustoz_lesson_accounts from public,anon,authenticated;
grant select,insert,update on public.ustoz_lesson_days,public.ustoz_lessons,public.ustoz_lesson_jobs,public.ustoz_lesson_reports,public.ustoz_lesson_accounts to service_role;
grant usage,select on sequence public.ustoz_lessons_id_seq to service_role;
grant select on public.ustoz_lesson_accounts,public.ustoz_lesson_jobs to authenticated;
drop policy if exists ustoz_account_self on public.ustoz_lesson_accounts;
create policy ustoz_account_self on public.ustoz_lesson_accounts for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists ustoz_job_self on public.ustoz_lesson_jobs;
create policy ustoz_job_self on public.ustoz_lesson_jobs for select to authenticated using(
 exists(select 1 from public.ustoz_lesson_accounts a where a.owner_id=ustoz_lesson_jobs.owner_id and a.user_id=(select auth.uid()))
);
commit;
-- Import confirmed dated lessons from teacher's schedule + curriculum.
-- No student names in source_excerpt or lesson metadata.
-- Example only; substitute actual values after teacher confirmation:
-- insert into public.ustoz_lesson_days(owner_id,lesson_date,expected_count,confirmed) values (...,'YYYY-MM-DD',2,false);
-- insert into public.ustoz_lessons(owner_id,lesson_date,period,class_name,subject,topic,source_excerpt) values (...,'YYYY-MM-DD',1,'7-A','Informatika','Mavzu','Tasdiqlangan darslik parchasi');
-- After validating ALL periods and dates: update public.ustoz_lesson_days set confirmed=true where owner_id=... and lesson_date='YYYY-MM-DD';
-- insert into public.ustoz_lesson_accounts(owner_id,user_id) values (...,'AUTH_USER_UUID');
-- Once preparation starts, treat imported day/lessons as immutable until a future revision/reset feature is added.
