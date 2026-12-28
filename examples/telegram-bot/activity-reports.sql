alter table public.ustoz_quiz_assignments add column if not exists published_at timestamptz;
create or replace function public.ustoz_quiz_activity_report(
 p_owner bigint, p_teacher bigint default null, p_class text default null,
 p_from timestamptz default null, p_mode text default 'overview', p_offset integer default 0, p_limit integer default 8
) returns jsonb language sql stable security invoker set search_path=public,pg_temp as $$
with teachers as (
 select p_owner as id,'Mirzaqulov Qobiljon'::text as name,'Informatika'::text as subject,'owner'::text as status
 union all select user_id,display_name,subject,status from public.ustoz_quiz_teachers where user_id<>p_owner
),
drafts as (
 select d.id,d.owner_id from public.ustoz_quiz_drafts d
 where (p_teacher is null or d.owner_id=p_teacher) and (p_from is null or d.created_at>=p_from)
),
a as (
 select q.code,q.class_code,q.chat_id,q.quiz_draft_id,coalesce(d.owner_id,p_owner) as teacher_id,
 coalesce(q.teacher_name,t.name,'Mirzaqulov Qobiljon') as teacher_name,
 coalesce(q.teacher_subject,t.subject,'Informatika') as teacher_subject,
 coalesce(q.quiz_title,'Informatika testi (tayyor)') as title,
 coalesce(q.published_at,q.created_at) as sent_at,(q.published_at is null) as historical,
 coalesce(jsonb_array_length(q.questions),10) as question_count
 from public.ustoz_quiz_assignments q
 left join public.ustoz_quiz_drafts d on d.id=q.quiz_draft_id
 left join teachers t on t.id=coalesce(d.owner_id,p_owner)
 where q.message_id is not null
 and (p_teacher is null or coalesce(d.owner_id,p_owner)=p_teacher)
 and (p_class is null or q.class_code=p_class)
 and (p_from is null or coalesce(q.published_at,q.created_at)>=p_from)
),
x as (
 select a.code,a.class_code,a.teacher_id,z.user_id,z.state,z.score
 from a join public.ustoz_quiz_attempts z on z.code=a.code
),
asum as (
 select count(*) as publications,count(distinct coalesce(quiz_draft_id,'standard:'||class_code)) as tests,
 count(*) filter(where quiz_draft_id is null) as standard_posts,
 count(distinct quiz_draft_id) as published_drafts
 from a
),
xsum as (
 select count(distinct user_id) as students,count(distinct user_id) filter(where state='done') as finished_students,
 count(*) as started_attempts,count(*) filter(where state='done') as finished_attempts from x
),
td as (select owner_id,count(*) as created from drafts group by owner_id),
ta as (select teacher_id,count(*) as publications,count(distinct coalesce(quiz_draft_id,'standard:'||class_code)) as tests,
 count(*) filter(where quiz_draft_id is null) as standard_posts,count(distinct quiz_draft_id) as published_drafts from a group by teacher_id),
tx as (select teacher_id,count(distinct user_id) as students,count(distinct user_id) filter(where state='done') as finished_students,
 count(*) filter(where state='done') as finished_attempts from x group by teacher_id),
teacher_rows as (
 select t.id,t.name,t.subject,t.status,coalesce(td.created,0) as created,coalesce(ta.publications,0) as publications,
 coalesce(ta.tests,0) as tests,coalesce(ta.standard_posts,0) as standard_posts,coalesce(ta.published_drafts,0) as published_drafts,
 coalesce(tx.students,0) as students,coalesce(tx.finished_students,0) as finished_students,coalesce(tx.finished_attempts,0) as finished_attempts
 from teachers t left join td on td.owner_id=t.id left join ta on ta.teacher_id=t.id left join tx on tx.teacher_id=t.id
 where p_teacher is null or t.id=p_teacher
),
class_codes as (
 select distinct class_code from public.ustoz_quiz_groups where p_teacher is null and class_code is not null
 union select distinct class_code from a
),
ca as (select class_code,count(*) as publications,count(distinct coalesce(quiz_draft_id,'standard:'||class_code)) as tests from a group by class_code),
cx as (select class_code,count(distinct user_id) as students,count(distinct user_id) filter(where state='done') as finished_students,count(*) filter(where state='done') as finished_attempts from x group by class_code),
class_rows as (select c.class_code,coalesce(ca.publications,0) as publications,coalesce(ca.tests,0) as tests,
 coalesce(cx.students,0) as students,coalesce(cx.finished_students,0) as finished_students,coalesce(cx.finished_attempts,0) as finished_attempts
 from class_codes c left join ca using(class_code) left join cx using(class_code)
 where p_class is null or c.class_code=p_class),
ax as (select code,count(*) as started,count(*) filter(where state='done') as finished,round(avg(score) filter(where state='done'),1) as avg_score from x group by code),
assignment_rows as (select a.*,coalesce(ax.started,0) as started,coalesce(ax.finished,0) as finished,ax.avg_score from a left join ax using(code))
select jsonb_build_object(
 'summary',to_jsonb(asum)||to_jsonb(xsum)||jsonb_build_object('created',(select count(*) from drafts)),
 'teacher_total',(select count(*) from teacher_rows),
 'class_total',(select count(*) from class_rows),
 'teachers',case when p_mode in ('teachers','teacher') then coalesce((select jsonb_agg(to_jsonb(s)) from (select * from teacher_rows order by publications desc,created desc,name,id offset greatest(0,p_offset) limit greatest(1,least(50,p_limit))) s),'[]'::jsonb) else '[]'::jsonb end,
 'classes',case when p_mode='classes' then coalesce((select jsonb_agg(to_jsonb(s)) from (select * from class_rows order by substring(class_code from '^[0-9]+')::int,class_code offset greatest(0,p_offset) limit greatest(1,least(50,p_limit))) s),'[]'::jsonb) else '[]'::jsonb end,
 'assignments',case when p_mode='assignments' then coalesce((select jsonb_agg(to_jsonb(s)) from (select * from assignment_rows order by sent_at desc,code offset greatest(0,p_offset) limit greatest(1,least(20,p_limit))) s),'[]'::jsonb) else '[]'::jsonb end
) from asum cross join xsum;
$$;
revoke all on function public.ustoz_quiz_activity_report(bigint,bigint,text,timestamptz,text,integer,integer) from public,anon,authenticated;
grant execute on function public.ustoz_quiz_activity_report(bigint,bigint,text,timestamptz,text,integer,integer) to service_role;