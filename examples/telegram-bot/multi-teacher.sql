create table public.ustoz_quiz_teachers (
 user_id bigint primary key check(user_id>0),
 display_name text not null check(char_length(display_name) between 3 and 120),
 subject text not null default '' check(char_length(subject)<=80),
 status text not null default 'pending' check(status in ('pending','approved','blocked')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 approved_at timestamptz
);
create index ustoz_quiz_teachers_status_idx on public.ustoz_quiz_teachers(status,created_at desc);
alter table public.ustoz_quiz_teachers enable row level security;
revoke all on public.ustoz_quiz_teachers from public,anon,authenticated;
grant select,insert,update,delete on public.ustoz_quiz_teachers to service_role;
alter table public.ustoz_quiz_assignments add column teacher_name text check(teacher_name is null or char_length(teacher_name) between 3 and 120),add column teacher_subject text check(teacher_subject is null or char_length(teacher_subject)<=80);
alter table public.ustoz_quiz_groups drop constraint ustoz_quiz_groups_class_code_check, add constraint ustoz_quiz_groups_class_code_check check(class_code is null or class_code ~ '^(1[01]|[1-9])[a-z]$');
alter table public.ustoz_quiz_assignments drop constraint ustoz_quiz_assignments_class_code_check, add constraint ustoz_quiz_assignments_class_code_check check(class_code ~ '^(1[01]|[1-9])[a-z]$' and (quiz_draft_id is not null or class_code in ('6a','7a','7b','8a','9a','9b')));