begin;
-- Default OFF. Enable only after TLS, private R2, Worker secrets and staged QA
-- are independently verified. No seed content, identifiers or media are included.
create table private.practice_video_setting (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false
);
insert into private.practice_video_setting(singleton,enabled) values(true,false);
create table private.practice_videos (
 exam_year smallint not null, round_number smallint not null, question_number smallint not null,
 version integer not null check(version between 1 and 99999),
 question_kind text not null check(question_kind in ('C','JAVA','PYTHON','SQL')),
 sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
 question_sha256 text not null check(question_sha256 ~ '^[0-9a-f]{64}$'),
 size_bytes bigint not null check(size_bytes between 1 and 104857600),
 duration_ms integer not null check(duration_ms between 1 and 600000),
 caption_sha256 text check(caption_sha256 ~ '^[0-9a-f]{64}$'),
 caption_bytes integer check(caption_bytes between 1 and 1048576),
 verified_at timestamptz not null,
 status text not null default 'draft' check(status in ('draft','approved','withdrawn')),
 approved_at timestamptz, approved_by uuid,
 primary key(exam_year,round_number,question_number,version),
 foreign key(exam_year,round_number,question_number) references private.practice_round_questions(exam_year,round_number,question_number) on delete restrict,
 check((caption_sha256 is null)=(caption_bytes is null)),
 check((status='approved' and approved_at is not null and approved_by is not null) or status<>'approved')
);
create unique index practice_videos_active_version on private.practice_videos(exam_year,round_number,question_number) where status='approved';
-- One temporary server-side exam state per user. No video-view tracking.
create table private.practice_video_mock (
 user_id uuid primary key references auth.users(id) on delete cascade, attempt_id uuid unique not null,
 exam_year smallint not null, round_number smallint not null,
 expires_at timestamptz not null
);
alter table private.practice_video_setting enable row level security;
alter table private.practice_videos enable row level security;
alter table private.practice_video_mock enable row level security;
revoke all on private.practice_video_setting,private.practice_videos,private.practice_video_mock from public,anon,authenticated;
create function private.practice_video_enabled() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce((select enabled from private.practice_video_setting where singleton),false)
$$;
create function private.practice_video_admin_allowed() returns boolean language sql stable security definer set search_path='' as $$
 select private.practice_round_access() is true and public.portal_super_admin_allowed() is true
$$;
create function private.practice_video_lock() returns void language sql volatile security definer set search_path='' as $$
 select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,20270102))
$$;
create function private.practice_video_active_mock() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.practice_video_mock where user_id=auth.uid() and expires_at>now())
$$;
create function private.practice_video_capabilities() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare s private.practice_video_mock%rowtype;
begin
 if private.practice_round_access() is not true then raise exception 'VIDEO_FORBIDDEN' using errcode='42501'; end if;
 if not private.practice_video_enabled() then return jsonb_build_object('enabled',false); end if;
 select * into s from private.practice_video_mock where user_id=auth.uid() and expires_at>now();
 return jsonb_build_object('enabled',true,'active_attempt_id',s.attempt_id,'expires_at',s.expires_at);
end $$;
create function private.practice_video_mock_start(p_year integer,p_round integer,p_attempt_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s private.practice_video_mock%rowtype;
begin
 if private.practice_round_access() is not true then raise exception 'VIDEO_FORBIDDEN' using errcode='42501'; end if;
 if not private.practice_video_enabled() then return jsonb_build_object('enabled',false); end if;
 if p_attempt_id is null or (select count(*) from private.practice_round_questions where exam_year=p_year and round_number=p_round)<>20 then raise exception 'INVALID_MOCK' using errcode='22023'; end if;
 perform private.practice_video_lock();
 select * into s from private.practice_video_mock where user_id=auth.uid();
 if found and s.expires_at>now() then
   if s.attempt_id is distinct from p_attempt_id or s.exam_year<>p_year or s.round_number<>p_round then raise exception 'MOCK_ACTIVE' using errcode='42501'; end if;
   return jsonb_build_object('enabled',true,'expires_at',s.expires_at);
 end if;
 if exists(select 1 from private.practice_round_attempts where user_id=auth.uid() and attempt_id=p_attempt_id) then raise exception 'ATTEMPT_ID_CONFLICT' using errcode='22023'; end if;
 insert into private.practice_video_mock(user_id,attempt_id,exam_year,round_number,expires_at) values(auth.uid(),p_attempt_id,p_year,p_round,now()+interval '150 minutes')
 on conflict(user_id) do update set attempt_id=excluded.attempt_id,exam_year=excluded.exam_year,round_number=excluded.round_number,expires_at=excluded.expires_at
 returning * into s;
 return jsonb_build_object('enabled',true,'expires_at',s.expires_at);
end $$;
create function private.practice_video_mock_cancel(p_attempt_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if private.practice_round_access() is not true then raise exception 'VIDEO_FORBIDDEN' using errcode='42501'; end if;
 perform private.practice_video_lock();
 delete from private.practice_video_mock where user_id=auth.uid() and attempt_id=p_attempt_id;
 return found;
end $$;
-- Delegates to the existing scoring function; no grades, correction logic or
-- attempt record format changed. The existing result remains idempotent.
create function private.practice_video_guarded_submit(p_year integer,p_round integer,p_mode text,p_attempt_id uuid,p_answers jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare s private.practice_video_mock%rowtype; r jsonb;
begin
 if private.practice_round_access() is not true then raise exception 'ROUND_FORBIDDEN' using errcode='42501'; end if;
 if not private.practice_video_enabled() then return private.practice_round_submit(p_year,p_round,p_mode,p_attempt_id,p_answers); end if;
 perform private.practice_video_lock();
 select * into s from private.practice_video_mock where user_id=auth.uid();
 if s.expires_at>now() and (p_mode is distinct from 'mock' or s.attempt_id is distinct from p_attempt_id or s.exam_year is distinct from p_year or s.round_number is distinct from p_round)
 then raise exception 'MOCK_ACTIVE' using errcode='42501'; end if;
 if p_mode='mock' and not (coalesce(s.attempt_id=p_attempt_id and s.exam_year=p_year and s.round_number=p_round,false)
  or exists(select 1 from private.practice_round_attempts where user_id=auth.uid() and attempt_id=p_attempt_id and mode='mock' and exam_year=p_year and round_number=p_round))
 then raise exception 'MOCK_NOT_STARTED' using errcode='42501'; end if;
 r:=private.practice_round_submit(p_year,p_round,p_mode,p_attempt_id,p_answers);
 if p_mode='mock' then delete from private.practice_video_mock where user_id=auth.uid() and attempt_id=p_attempt_id; end if;
 return r;
end $$;
-- Trusted ingest receives only a revision digest (no protected question/answer
-- content in the RPC response). A later question or grading correction
-- invalidates the old explanation until the new revision is re-verified.
create function private.practice_video_revision(p_year smallint,p_round smallint,p_number smallint) returns text language sql stable security definer set search_path='' as $$
 select encode(sha256(convert_to(jsonb_build_object('payload',payload,'answer',original_answer,'reviewed_answer',reviewed_answer,'grading_mode',grading_mode,'answer_variants',answer_variants,'explanation',answer_explanation)::text,'UTF8')),'hex')
 from private.practice_round_questions where exam_year=p_year and round_number=p_round and question_number=p_number
$$;
-- Match canonical ID, approved immutable media and a saved grading result.
-- Never return an answer, payload, source, storage key or audit identity.
create function private.practice_video_access(p_id text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v private.practice_videos%rowtype; m text[];
begin
 if private.practice_round_access() is not true or not private.practice_video_enabled() or private.practice_video_active_mock() then return null; end if;
 m:=regexp_match(p_id,'^IND-P-([0-9]{4})-R([1-4])-Q(00[1-9]|01[0-9]|020)$');
 if m is null then return null; end if;
 select a.* into v from private.practice_videos a join private.practice_round_questions q using(exam_year,round_number,question_number)
 where a.exam_year=m[1]::smallint and a.round_number=m[2]::smallint and a.question_number=m[3]::smallint
 and a.status='approved' and a.question_kind=q.question_kind
 and a.question_sha256=private.practice_video_revision(a.exam_year,a.round_number,a.question_number)
 and exists(select 1 from private.practice_round_attempts t cross join lateral jsonb_array_elements(t.result->'items') item
   where t.user_id=auth.uid() and t.exam_year=a.exam_year and t.round_number=a.round_number and item->>'number'=a.question_number::text);
 if not found then return null; end if;
 return jsonb_build_object('id',p_id,'version',v.version,'sha256',v.sha256,'size_bytes',v.size_bytes,'duration_ms',v.duration_ms,
  'caption_sha256',v.caption_sha256,'caption_bytes',v.caption_bytes);
end $$;
create function private.practice_video_available(p_ids text[]) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if private.practice_round_access() is not true then raise exception 'VIDEO_FORBIDDEN' using errcode='42501'; end if;
 if coalesce(cardinality(p_ids),0)>20 then raise exception 'INVALID_IDS' using errcode='22023'; end if;
 return coalesce((select jsonb_agg(id order by id) from (select distinct x as id from unnest(p_ids) x where private.practice_video_access(x) is not null) q),'[]'::jsonb);
end $$;
-- Trusted ingest only: operator verifies private object hash/length before
-- invoking this service-role RPC. Immutable version. No browser upload key.
create function private.practice_video_register_verified(p_year smallint,p_round smallint,p_number smallint,p_version integer,p_sha text,p_bytes bigint,p_ms integer,p_caption_sha text,p_caption_bytes integer,p_question_sha text)
returns boolean language plpgsql security definer set search_path='' as $$
declare k text;
begin
 select question_kind into k from private.practice_round_questions where exam_year=p_year and round_number=p_round and question_number=p_number;
 if k is null or k not in ('C','JAVA','PYTHON','SQL') then raise exception 'VIDEO_KIND_FORBIDDEN' using errcode='22023'; end if;
 if p_question_sha is null or private.practice_video_revision(p_year,p_round,p_number) is distinct from p_question_sha then raise exception 'VIDEO_QUESTION_CHANGED' using errcode='22023'; end if;
 insert into private.practice_videos(exam_year,round_number,question_number,version,question_kind,sha256,size_bytes,duration_ms,caption_sha256,caption_bytes,question_sha256,verified_at)
 values(p_year,p_round,p_number,p_version,k,p_sha,p_bytes,p_ms,p_caption_sha,p_caption_bytes,p_question_sha,now());
 return true;
end $$;
create function private.practice_video_admin_list() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not private.practice_video_admin_allowed() then raise exception 'VIDEO_FORBIDDEN' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('year',exam_year,'round',round_number,'number',question_number,'version',version,'kind',question_kind,'status',status,'size_bytes',size_bytes,'duration_ms',duration_ms,'verified_at',verified_at) order by exam_year desc,round_number desc,question_number,version desc) from private.practice_videos),'[]'::jsonb);
end $$;
create function private.practice_video_admin_set(p_year smallint,p_round smallint,p_number smallint,p_version integer,p_action text) returns boolean language plpgsql security definer set search_path='' as $$
declare v private.practice_videos%rowtype;
begin
 if not private.practice_video_admin_allowed() then raise exception 'VIDEO_FORBIDDEN' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_year::text||':'||p_round::text||':'||p_number::text,20270103));
 select * into v from private.practice_videos where exam_year=p_year and round_number=p_round and question_number=p_number and version=p_version for update;
 if not found then return false; end if;
 if p_action='approve' and v.status='draft' and exists(select 1 from private.practice_round_questions where exam_year=p_year and round_number=p_round and question_number=p_number and question_kind=v.question_kind) and v.question_sha256=private.practice_video_revision(p_year,p_round,p_number) then
   update private.practice_videos set status='withdrawn' where exam_year=p_year and round_number=p_round and question_number=p_number and status='approved';
   update private.practice_videos set status='approved',approved_at=now(),approved_by=auth.uid() where exam_year=p_year and round_number=p_round and question_number=p_number and version=p_version;
 elsif p_action='withdraw' and v.status='approved' then
   update private.practice_videos set status='withdrawn' where exam_year=p_year and round_number=p_round and question_number=p_number and version=p_version;
 else return false; end if;
 return true;
end $$;
-- Public wrappers are invokers; only checked private functions are definers.
create function public.portal_practice_video_capabilities() returns jsonb language sql stable set search_path='' as $$ select private.practice_video_capabilities() $$;
create function public.portal_practice_video_mock_start(p_year integer,p_round integer,p_attempt_id uuid) returns jsonb language sql set search_path='' as $$ select private.practice_video_mock_start(p_year,p_round,p_attempt_id) $$;
create function public.portal_practice_video_mock_cancel(p_attempt_id uuid) returns boolean language sql set search_path='' as $$ select private.practice_video_mock_cancel(p_attempt_id) $$;
create function public.portal_practice_video_access(p_id text) returns jsonb language sql stable set search_path='' as $$ select private.practice_video_access(p_id) $$;
create function public.portal_practice_video_available(p_ids text[]) returns jsonb language sql stable set search_path='' as $$ select private.practice_video_available(p_ids) $$;
create function public.portal_practice_video_admin_list() returns jsonb language sql stable set search_path='' as $$ select private.practice_video_admin_list() $$;
create function public.portal_practice_video_admin_set(p_year smallint,p_round smallint,p_number smallint,p_version integer,p_action text) returns boolean language sql set search_path='' as $$ select private.practice_video_admin_set(p_year,p_round,p_number,p_version,p_action) $$;
create function public.portal_practice_video_revision(p_year smallint,p_round smallint,p_number smallint) returns text language sql stable set search_path='' as $$ select private.practice_video_revision(p_year,p_round,p_number) $$;
create function public.portal_practice_video_register_verified(p_year smallint,p_round smallint,p_number smallint,p_version integer,p_sha text,p_bytes bigint,p_ms integer,p_caption_sha text,p_caption_bytes integer,p_question_sha text) returns boolean language sql set search_path='' as $$ select private.practice_video_register_verified(p_year,p_round,p_number,p_version,p_sha,p_bytes,p_ms,p_caption_sha,p_caption_bytes,p_question_sha) $$;
create or replace function public.portal_practice_round_submit(p_year integer,p_round integer,p_mode text,p_attempt_id uuid,p_answers jsonb) returns jsonb language sql set search_path='' as $$ select private.practice_video_guarded_submit(p_year,p_round,p_mode,p_attempt_id,p_answers) $$;
revoke execute on function private.practice_round_submit(integer,integer,text,uuid,jsonb) from public,anon,authenticated;
-- Explicitly revoke default PUBLIC grants on every added function.
do $$ declare r record; begin
 for r in select n.nspname, p.proname,pg_get_function_identity_arguments(p.oid) args from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where (n.nspname='private' and p.proname like 'practice_video_%') or (n.nspname='public' and p.proname like 'portal_practice_video_%')
 loop execute format('revoke all on function %I.%I(%s) from public,anon,authenticated,service_role',r.nspname,r.proname,r.args); end loop;
end $$;
grant execute on function private.practice_video_guarded_submit(integer,integer,text,uuid,jsonb),
 private.practice_video_capabilities(),private.practice_video_mock_start(integer,integer,uuid),private.practice_video_mock_cancel(uuid),
 private.practice_video_access(text),private.practice_video_available(text[]),private.practice_video_admin_list(),private.practice_video_admin_set(smallint,smallint,smallint,integer,text),
 public.portal_practice_video_capabilities(),public.portal_practice_video_mock_start(integer,integer,uuid),public.portal_practice_video_mock_cancel(uuid),
 public.portal_practice_video_access(text),public.portal_practice_video_available(text[]),public.portal_practice_video_admin_list(),public.portal_practice_video_admin_set(smallint,smallint,smallint,integer,text)
 to authenticated;
grant execute on function private.practice_video_revision(smallint,smallint,smallint),public.portal_practice_video_revision(smallint,smallint,smallint),private.practice_video_register_verified(smallint,smallint,smallint,integer,text,bigint,integer,text,integer,text),public.portal_practice_video_register_verified(smallint,smallint,smallint,integer,text,bigint,integer,text,integer,text) to service_role;
commit;
