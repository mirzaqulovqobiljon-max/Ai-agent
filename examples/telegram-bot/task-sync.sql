-- Apply AFTER schema.sql and lesson-prep.sql (also reapply after rerunning schema.sql).
-- Existing Telegram items remain the single source of truth.
begin;
alter table public.ustoz_bot_items enable row level security;
revoke all on public.ustoz_bot_items from public,anon,authenticated;
grant select on public.ustoz_bot_items to authenticated;
grant select,insert,update on public.ustoz_bot_items to service_role;
drop policy if exists ustoz_items_read_own on public.ustoz_bot_items;
create policy ustoz_items_read_own on public.ustoz_bot_items
 for select to authenticated using (
  exists(select 1 from public.ustoz_lesson_accounts a
   where a.owner_id=ustoz_bot_items.owner_id and a.user_id=(select auth.uid()))
 );
-- A restrictive guard prevents any other permissive SELECT policy from bypassing ownership.
drop policy if exists ustoz_items_owner_guard on public.ustoz_bot_items;
create policy ustoz_items_owner_guard on public.ustoz_bot_items
 as restrictive for select to authenticated using (
  exists(select 1 from public.ustoz_lesson_accounts a
   where a.owner_id=ustoz_bot_items.owner_id and a.user_id=(select auth.uid()))
 );
commit;
-- Website/APK read only. Never grant client write access or expose service_role.
-- Owner mapping in ustoz_lesson_accounts must be established by a trusted administrator.
