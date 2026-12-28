create table if not exists public.ustoz_quiz_teacher_signup (
 user_id bigint primary key,
 display_name text check (display_name is null or char_length(display_name) between 3 and 120),
 updated_at timestamptz not null default now()
);
alter table public.ustoz_quiz_teacher_signup enable row level security;
revoke all on public.ustoz_quiz_teacher_signup from anon, authenticated;
grant select, insert, update, delete on public.ustoz_quiz_teacher_signup to service_role;