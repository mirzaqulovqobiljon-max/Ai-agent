-- Apply after existing lesson and task schema migrations.
-- Server-only functions: do not grant to anonymous or authenticated clients.
begin;
alter table public.ustoz_lesson_jobs add column if not exists generation_state jsonb, add column if not exists generation_error text, add column if not exists generation_attempts integer not null default 0;
CREATE OR REPLACE FUNCTION public.ustoz_enqueue_lesson(p_owner bigint, p_date date, p_lesson bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare l public.ustoz_lessons%rowtype; j public.ustoz_lesson_jobs%rowtype;
begin
select x.* into l from public.ustoz_lessons x join public.ustoz_lesson_days d using(owner_id,lesson_date) where x.owner_id=p_owner and x.lesson_date=p_date and x.id=p_lesson and d.confirmed;
if not found then raise exception 'Lesson not confirmed'; end if;
insert into public.ustoz_lesson_jobs(owner_id,lesson_date,lesson_id,input) values(p_owner,p_date,p_lesson,jsonb_build_object('period',l.period,'class_name',l.class_name,'subject',l.subject,'topic',l.topic,'source_excerpt',l.source_excerpt,'rules',coalesce((select jsonb_agg(body) from (select body from public.ustoz_bot_items where owner_id=p_owner and kind='rule' order by id desc limit 15)r),'[]'::jsonb))) on conflict(owner_id,lesson_date,lesson_id) do nothing;
select * into j from public.ustoz_lesson_jobs where owner_id=p_owner and lesson_date=p_date and lesson_id=p_lesson for update;
if j.status='error' or (j.status='ready' and coalesce(j.materials->>'pipeline','')<>'outline-scenes-v1') then
update public.ustoz_lesson_jobs set status='queued',generation_error=null,generation_attempts=0,generation_state=case when j.status='error' then j.generation_state else null end,updated_at=now() where owner_id=p_owner and lesson_date=p_date and lesson_id=p_lesson returning * into j;
end if;
return jsonb_build_object('lesson_id',j.lesson_id,'lesson_date',j.lesson_date,'status',j.status);
end $function$;
revoke all on function public.ustoz_enqueue_lesson(bigint,date,bigint) from public,anon,authenticated;
grant execute on function public.ustoz_enqueue_lesson(bigint,date,bigint) to service_role;

CREATE OR REPLACE FUNCTION public.ustoz_web_prepare_lesson(p_owner bigint, p_date date, p_lesson bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare r jsonb; l public.ustoz_lessons%rowtype; ref jsonb;
begin
r:=public.ustoz_enqueue_lesson(p_owner,p_date,p_lesson);
if r->>'status'='ready' then return r; end if;
select * into l from public.ustoz_lessons where owner_id=p_owner and lesson_date=p_date and id=p_lesson;
ref:=jsonb_build_object('kind','lesson_ref','lesson_id',p_lesson,'lesson_date',p_date);
update public.ustoz_bot_items set task_state='running',task_error=null,task_updated_at=now() where owner_id=p_owner and kind='task' and status='pending' and task_result=ref and task_state='error';
if not exists(select 1 from public.ustoz_bot_items where owner_id=p_owner and kind='task' and status='pending' and task_state='running' and task_result=ref) then
insert into public.ustoz_bot_items(owner_id,source_update_id,kind,body,task_state,task_result,task_updated_at)
values(p_owner,-1000000000000-p_lesson,'task',p_date::text||' '||l.class_name||' '||l.subject||': '||l.topic,'running',ref,now())
on conflict(owner_id,source_update_id) do update set status='pending',task_state='running',task_result=excluded.task_result,task_error=null,task_updated_at=now();
end if;
return r;
end $function$;
revoke all on function public.ustoz_web_prepare_lesson(bigint,date,bigint) from public,anon,authenticated;
grant execute on function public.ustoz_web_prepare_lesson(bigint,date,bigint) to service_role;

commit;
