create table public.ustoz_quiz_assignments (
 code text primary key check(code ~ '^[a-f0-9]{32}$'), class_code text not null check(class_code in ('6a','7a','7b','8a','9a','9b')),
 chat_id bigint not null, thread_id bigint, message_id bigint, created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '7 days'), source_update_id bigint unique
);
create table public.ustoz_quiz_attempts (
 code text references public.ustoz_quiz_assignments(code) on delete cascade, user_id bigint not null,
 idx int not null default 0 check(idx between 0 and 10), score int not null default 0 check(score between 0 and 10),
 state text not null default 'new' check(state in ('new','sending','waiting','done')),
 poll_id text unique, poll_message_id bigint, deadline timestamptz, updated_at timestamptz not null default now(),
 shared boolean not null default false, primary key(code,user_id)
);
create index ustoz_quiz_group_idx on public.ustoz_quiz_assignments(chat_id,created_at desc);
create index ustoz_quiz_user_idx on public.ustoz_quiz_attempts(user_id,updated_at desc);
alter table public.ustoz_quiz_assignments enable row level security;
alter table public.ustoz_quiz_attempts enable row level security;
revoke all on public.ustoz_quiz_assignments, public.ustoz_quiz_attempts from public, anon, authenticated;
grant select,insert,update,delete on public.ustoz_quiz_assignments, public.ustoz_quiz_attempts to service_role;