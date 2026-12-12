-- Admin-only campaign queue. Disabled by default; no mail sent by migration.
create table public.portal_mail_campaign_settings (
 id boolean primary key default true check(id), enabled boolean not null default false,
 updated_at timestamptz not null default now()
);
insert into public.portal_mail_campaign_settings(id) values(true);
create table public.portal_mail_campaigns (
 id uuid primary key default gen_random_uuid(), request_id uuid not null, subject text not null check(length(trim(subject)) between 1 and 150),
 body text not null check(length(trim(body)) between 1 and 4000),
 groups text[] not null check(cardinality(groups)>0 and groups <@ array['grade1','grade2','alumni']::text[]),
 certificate_filter text not null check(certificate_filter in ('all','neither','engineer','industrial')),
 category text not null check(category in ('academic','event')),
 graduation_year integer check(graduation_year between 1900 and 2200),
 event_id uuid references public.portal_events(id) on delete restrict,
 scheduled_at timestamptz not null,
 status text not null default 'scheduled' check(status in ('scheduled','running','sent','partial','blocked','cancelled','expired')),
 created_by uuid not null references public.profiles(user_id), created_at timestamptz not null default now(),
 running_at timestamptz, finished_at timestamptz, result_note text not null default '',
 unique(request_id,scheduled_at),
 check(category<>'academic' or not ('alumni'=any(groups)))
);
create index portal_mail_campaign_due_idx on public.portal_mail_campaigns(scheduled_at) where status='scheduled';
create table public.portal_mail_deliveries (
 campaign_id uuid not null references public.portal_mail_campaigns(id) on delete restrict,
 user_id uuid not null references public.profiles(user_id), recipient text not null,
 status text not null check(status in ('sending','sent','failed','unknown','skipped')),
 provider_id text, error_message text, created_at timestamptz not null default now(), sent_at timestamptz,
 primary key(campaign_id,user_id), unique(campaign_id,recipient)
);
alter table public.portal_mail_campaign_settings enable row level security;
alter table public.portal_mail_campaigns enable row level security;
alter table public.portal_mail_deliveries enable row level security;
revoke all on public.portal_mail_campaign_settings,public.portal_mail_campaigns,public.portal_mail_deliveries from public,anon,authenticated;
grant select,insert,update,delete on public.portal_mail_campaign_settings,public.portal_mail_campaigns,public.portal_mail_deliveries to service_role;

create function public.portal_mail_campaign_recipients(p_groups text[],p_filter text,p_category text,p_graduation_year integer)
returns table(user_id uuid,email text,full_name text) language sql stable security definer set search_path='' as $$
 select distinct on(lower(trim(u.email))) p.user_id,lower(trim(u.email)),p.full_name
 from public.profiles p join auth.users u on u.id=p.user_id
 left join public.portal_event_preferences pref on pref.user_id=p.user_id
 where p.approval_status='approved' and u.email_confirmed_at is not null
 and u.email is not null and trim(u.email)<>'' and (u.banned_until is null or u.banned_until<=now())
 and ((p.signup_type='student' and p.enrollment_status='enrolled' and ('grade'||p.academic_year::text)=any(p_groups))
 or ('alumni'=any(p_groups) and p.signup_type in ('student','alumni') and (p.enrollment_status='graduated' or (p.enrollment_status='early_employment' and p.alumni_source_id is not null)) and (p_graduation_year is null or p.graduation_year=p_graduation_year)))
 and (p_category='academic' and p.enrollment_status='enrolled' or p_category='event' and pref.enabled is true)
 and (p_filter='all' or not exists(select 1 from public.student_certifications c where c.user_id=p.user_id and c.pass_status='final' and c.verification_status is distinct from 'rejected' and (p_filter='neither' and c.certificate_code in ('engineer','industrial') or c.certificate_code=p_filter)))
 order by lower(trim(u.email)),p.user_id;
$$;
revoke all on function public.portal_mail_campaign_recipients(text[],text,text,integer) from public,anon,authenticated;
grant execute on function public.portal_mail_campaign_recipients(text[],text,text,integer) to service_role;

create function public.portal_mail_admin(p_action text,p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare g text[]; f text; cat text; gy integer; start_at timestamptz; stop_at timestamptz; step interval; event_key uuid; e public.portal_events%rowtype; cnt integer; inserted integer; item timestamptz; request_key uuid; affected integer;
begin
 if auth.uid() is null or not coalesce(public.portal_super_admin_allowed(),false) then raise exception 'ADMIN_REQUIRED'; end if;
 if p_action='list' then
 return jsonb_build_object('enabled',(select enabled from public.portal_mail_campaign_settings where id),
 'campaigns',coalesce((select jsonb_agg(to_jsonb(x) order by x.scheduled_at desc) from (select c.id,c.subject,c.groups,c.certificate_filter,c.scheduled_at,c.status,c.result_note,c.event_id,(select count(*) from public.portal_mail_deliveries d where d.campaign_id=c.id and d.status='sent') sent_count,(select count(*) from public.portal_mail_deliveries d where d.campaign_id=c.id and d.status in ('failed','unknown')) failed_count from public.portal_mail_campaigns c order by c.scheduled_at desc limit 200) x),'[]'::jsonb),
 'events',coalesce((select jsonb_agg(to_jsonb(v) order by v.starts_at) from (select id,title,starts_at,venue from public.portal_events where status='published' and starts_at>now() order by starts_at limit 200) v),'[]'::jsonb));
 elsif p_action='pause' then
 update public.portal_mail_campaign_settings set enabled=false,updated_at=now() where id; return '{"paused":true}'::jsonb;
 elsif p_action='resume' then
 if not coalesce(public.portal_owner_allowed(),false) then raise exception 'OWNER_REQUIRED';end if;
 update public.portal_mail_campaign_settings set enabled=true,updated_at=now() where id; return '{"enabled":true}'::jsonb;
 elsif p_action='cancel' then
 update public.portal_mail_campaigns set status='cancelled',finished_at=now() where id=(p_data->>'id')::uuid and status in ('scheduled','blocked');
 return jsonb_build_object('cancelled',found);
 elsif p_action not in ('preview','schedule') then raise exception 'INVALID_ACTION'; end if;
 select array_agg(x) into g from jsonb_array_elements_text(p_data->'groups') x;
 f:=coalesce(p_data->>'certificate_filter','all');cat:=coalesce(p_data->>'category','event');gy:=nullif(p_data->>'graduation_year','')::integer;
 if g is null or cardinality(g)=0 or not(g <@ array['grade1','grade2','alumni']::text[]) or f not in ('all','neither','engineer','industrial') or cat not in ('academic','event') or (cat='academic' and 'alumni'=any(g)) then raise exception 'INVALID_AUDIENCE';end if;
 select count(*) into cnt from public.portal_mail_campaign_recipients(g,f,cat,gy);
 if p_action='preview' then return jsonb_build_object('count',cnt); end if;
 request_key:=(p_data->>'request_id')::uuid;
 if request_key is null then raise exception 'REQUEST_ID_REQUIRED';end if;
 perform pg_advisory_xact_lock(hashtextextended(request_key::text,0));
 if exists(select 1 from public.portal_mail_campaigns where request_id=request_key) then return jsonb_build_object('scheduled',0,'recipient_count',cnt,'duplicate',true);end if;
 if cnt=0 then raise exception 'NO_RECIPIENTS';end if;
 if p_data->>'subject' is null or p_data->>'body' is null then raise exception 'INVALID_CONTENT';end if;
 event_key:=nullif(p_data->>'event_id','')::uuid;
 if event_key is not null then
 select * into e from public.portal_events where id=event_key and status='published' and starts_at>now();
 if not found then raise exception 'EVENT_UNAVAILABLE';end if;
 start_at:=(((e.starts_at at time zone 'Asia/Seoul')::date-1)+time '10:00') at time zone 'Asia/Seoul';
 stop_at:=start_at;step:=interval '1 day';
 else
 if coalesce(p_data->>'repeat','none') not in ('none','daily','weekly') then raise exception 'INVALID_REPEAT';end if;
 if coalesce(p_data->>'repeat','none')<>'none' and nullif(p_data->>'until','') is null then raise exception 'END_REQUIRED';end if;
 start_at:=nullif(p_data->>'scheduled_at','')::timestamptz;
 stop_at:=coalesce(nullif(p_data->>'until','')::timestamptz,start_at);
 step:=case p_data->>'repeat' when 'daily' then interval '1 day' when 'weekly' then interval '7 days' else interval '1 day' end;
 if coalesce(p_data->>'repeat','none')='none' then stop_at:=start_at;end if;
 end if;
 if start_at is null or start_at<now()-interval '1 minute' or stop_at<start_at or stop_at>start_at+interval '90 days' then raise exception 'INVALID_SCHEDULE';end if;
 inserted:=0;
 for item in select generate_series(start_at,stop_at,step) loop
 insert into public.portal_mail_campaigns(request_id,subject,body,groups,certificate_filter,category,graduation_year,event_id,scheduled_at,created_by)
 values(request_key,trim(p_data->>'subject'),trim(p_data->>'body'),g,f,cat,gy,event_key,item,auth.uid()) on conflict(request_id,scheduled_at) do nothing;
 get diagnostics affected=row_count;
 inserted:=inserted+affected;
 end loop;
 return jsonb_build_object('scheduled',inserted,'recipient_count',cnt,'duplicate',inserted=0);
end;$$;
revoke all on function public.portal_mail_admin(text,jsonb) from public,anon;
grant execute on function public.portal_mail_admin(text,jsonb) to authenticated;
