alter table public.ustoz_bot_items add column if not exists task_state text check (task_state in ('queued','running','ready','error')), add column if not exists task_result jsonb, add column if not exists task_error text, add column if not exists task_updated_at timestamptz;
create index if not exists ustoz_bot_items_task_queue on public.ustoz_bot_items(owner_id,id) where kind='task' and task_state='queued';

alter table public.ustoz_bot_items add column if not exists task_attempts integer not null default 0 check(task_attempts >= 0);
