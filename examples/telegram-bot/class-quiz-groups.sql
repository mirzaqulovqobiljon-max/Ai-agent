create table public.ustoz_quiz_groups (
 chat_id bigint primary key,
 class_code text check(class_code in ('6a','7a','7b','8a','9a','9b')),
 welcome_state text not null default 'new' check(welcome_state in ('new','sending','sent')),
 welcome_message_id bigint,
 publishing boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.ustoz_quiz_groups enable row level security;
revoke all on public.ustoz_quiz_groups from public, anon, authenticated;
grant select,insert,update,delete on public.ustoz_quiz_groups to service_role;