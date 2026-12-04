-- v0.3: private textbook library. Apply AFTER schema.sql and lesson-prep.sql.
begin;
create table if not exists public.ustoz_books (
 owner_id bigint not null,
 book_id text not null,
 title text not null,
 subject text not null,
 grade integer not null check (grade between 1 and 11),
 kind text not null check (kind in ('textbook','methodology')),
 storage_path text not null,
 indexed boolean not null default false,
 primary key(owner_id,book_id)
);
create table if not exists public.ustoz_book_chunks (
 owner_id bigint not null, book_id text not null,
 page_no integer not null check(page_no>0), chunk_no integer not null check(chunk_no>0),
 body text not null check(char_length(body) between 1 and 3000),
 fts tsvector generated always as (to_tsvector('simple'::regconfig,regexp_replace(lower(body),'[‘’ʻʼ''`]', '', 'g'))) stored,
 primary key(owner_id,book_id,page_no,chunk_no),
 foreign key(owner_id,book_id) references public.ustoz_books(owner_id,book_id) on delete cascade
);
create index if not exists ustoz_books_subject_idx on public.ustoz_books(owner_id,grade,lower(subject),kind) where indexed;
create index if not exists ustoz_chunks_fts_idx on public.ustoz_book_chunks using gin(fts);
alter table public.ustoz_books enable row level security;
alter table public.ustoz_book_chunks enable row level security;
revoke all on public.ustoz_books,public.ustoz_book_chunks from public,anon,authenticated;
grant select,insert,update,delete on public.ustoz_books,public.ustoz_book_chunks to service_role;
-- Only trusted backend can search, always with explicit owner, grade and subject.
create or replace function public.ustoz_find_sources(p_owner bigint,p_grade integer,p_subject text,p_topic text)
returns table(title text,kind text,page_no integer,body text)
language sql stable security invoker set search_path = ''
as $fn$
 with words as (
  select distinct w from regexp_split_to_table(regexp_replace(lower(p_topic),'[‘’ʻʼ''`]', '', 'g'),'[^[:alnum:]]+') w
  where char_length(w)>=3 and w not in ('uchun','bilan','haqida','mavzu','dars','ning','va','ham')
 ), q as (
  select to_tsquery('simple'::regconfig,string_agg(quote_literal(w),' | ')) as query from words
 ), ranked as (
  select b.title,b.kind,c.page_no,c.body,
    ts_rank(c.fts,q.query) score,
    row_number() over(partition by b.kind order by ts_rank(c.fts,q.query) desc,b.book_id,c.page_no,c.chunk_no) n
  from public.ustoz_books b join public.ustoz_book_chunks c using(owner_id,book_id)
  cross join q
  where b.owner_id=p_owner and b.grade=p_grade and lower(b.subject)=lower(trim(p_subject))
    and b.indexed and c.fts @@ q.query
 )
 select ranked.title,ranked.kind,ranked.page_no,ranked.body from ranked
 where ranked.n<=case when ranked.kind='textbook' then 4 else 2 end
 order by case when ranked.kind='textbook' then 0 else 1 end,ranked.score desc;
$fn$;
revoke all on function public.ustoz_find_sources(bigint,integer,text,text) from public,anon,authenticated;
grant execute on function public.ustoz_find_sources(bigint,integer,text,text) to service_role;
commit;
-- Create private Storage bucket ustoz-library via Dashboard, not public.
-- Original PDFs and plans are uploaded by trusted local import helper.
-- No authenticated/anon Storage policy for this bucket is needed.
