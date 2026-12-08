-- Owner-only one-time Telegram device pairing. No anonymous data access.
create table if not exists public.ustoz_web_devices (
 code_hash text primary key check(code_hash ~ '^[a-f0-9]{64}$'),
 owner_id bigint not null,
 code_expires timestamptz not null,
 session_hash text unique check(session_hash ~ '^[a-f0-9]{64}$'),
 session_expires timestamptz,
 revoked boolean not null default false,
 check ((session_hash is null) = (session_expires is null))
);
alter table public.ustoz_web_devices enable row level security;
revoke all on public.ustoz_web_devices from public,anon,authenticated;
grant select,insert,update,delete on public.ustoz_web_devices to service_role;
create index if not exists ustoz_web_devices_owner on public.ustoz_web_devices(owner_id);
