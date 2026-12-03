-- USTOZ AI personal Telegram bot starter. Run in a dedicated project.
begin;
create table if not exists public.ustoz_bot_items (
  id bigint generated always as identity primary key,
  owner_id bigint not null check (owner_id > 0),
  source_update_id bigint not null,
  kind text not null check (kind in ('task','plan','service','rule')),
  body text not null check (char_length(body) between 1 and 1000),
  plan_date date,
  status text not null default 'pending' check (status in ('pending','done')),
  created_at timestamptz not null default now(),
  unique(owner_id, source_update_id),
  check ((kind = 'plan') = (plan_date is not null))
);
alter table public.ustoz_bot_items enable row level security;
revoke all on table public.ustoz_bot_items from public, anon, authenticated;
grant select, insert, update on table public.ustoz_bot_items to service_role;
revoke all on sequence public.ustoz_bot_items_id_seq from public, anon, authenticated;
grant usage, select on sequence public.ustoz_bot_items_id_seq to service_role;
create index if not exists ustoz_bot_items_owner_kind_idx
on public.ustoz_bot_items(owner_id, kind, id desc);
commit;
-- No client policies by design. Only the server uses service_role.
-- Future website/APK integration requires separate Auth ownership mapping.
