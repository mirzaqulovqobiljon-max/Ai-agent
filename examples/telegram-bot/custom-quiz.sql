create table public.ustoz_quiz_drafts (
 id text primary key check(id ~ '^[a-f0-9]{32}$'),
 owner_id bigint not null check(owner_id>0),
 source_update_id bigint not null,
 title text not null check(char_length(title) between 1 and 160),
 questions jsonb not null check(jsonb_typeof(questions)='array' and jsonb_array_length(questions) between 1 and 50),
 issues jsonb not null default '[]'::jsonb check(jsonb_typeof(issues)='array'),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_id,source_update_id)
);
create index ustoz_quiz_drafts_owner_idx on public.ustoz_quiz_drafts(owner_id,updated_at desc);
alter table public.ustoz_quiz_drafts enable row level security;
revoke all on public.ustoz_quiz_drafts from public,anon,authenticated;
grant select,insert,update,delete on public.ustoz_quiz_drafts to service_role;
alter table public.ustoz_quiz_assignments add column quiz_draft_id text references public.ustoz_quiz_drafts(id),add column quiz_title text,add column questions jsonb;
alter table public.ustoz_quiz_assignments add constraint ustoz_quiz_assignments_custom_check check((quiz_draft_id is null and quiz_title is null and questions is null) or (quiz_draft_id is not null and quiz_title is not null and char_length(quiz_title) between 1 and 160 and jsonb_typeof(questions)='array' and jsonb_array_length(questions) between 1 and 50));
create unique index ustoz_quiz_assignment_draft_group_idx on public.ustoz_quiz_assignments(chat_id,quiz_draft_id) where quiz_draft_id is not null;
alter table public.ustoz_quiz_attempts drop constraint ustoz_quiz_attempts_idx_check,drop constraint ustoz_quiz_attempts_score_check;
alter table public.ustoz_quiz_attempts add constraint ustoz_quiz_attempts_idx_check check(idx between 0 and 50),add constraint ustoz_quiz_attempts_score_check check(score between 0 and 50);