-- Annual competition management. Direct table access is intentionally denied.
create table public.competitions (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(trim(name)) between 1 and 120),
 academic_year int not null check(academic_year between 2026 and 2100),
 starts_on date not null, ends_on date not null,
 status text not null default 'draft' check(status in ('draft','active','closed')),
 due_weekday int not null default 5 check(due_weekday between 1 and 7),
 due_time time not null default '23:59',
 reminder_enabled boolean not null default false,
 reminder_first_hours int not null default 10 check(reminder_first_hours between 1 and 72),
 reminder_second_hours int not null default 58 check(reminder_second_hours between 2 and 120),
 created_at timestamptz not null default now(),
 unique(academic_year,name),
 check(starts_on >= make_date(academic_year,3,1) and ends_on < make_date(academic_year+1,3,1) and starts_on<=ends_on),
 check(reminder_first_hours<reminder_second_hours)
);
create table public.competition_teams (
 id uuid primary key default gen_random_uuid(), competition_id uuid not null references public.competitions(id),
 name text not null check(length(trim(name)) between 1 and 100),
 project_name text not null check(length(trim(project_name)) between 1 and 200),
 result text not null default '' check(length(result)<=1000),
 created_at timestamptz not null default now(),
 unique(competition_id,name),unique(competition_id,id)
);
create table public.competition_members (
 id uuid primary key default gen_random_uuid(), competition_id uuid not null, team_id uuid not null,
 user_id uuid references public.profiles(user_id) on delete set null,
 grade smallint not null check(grade in (1,2)), role text not null default '' check(length(role)<=100),
 leader boolean not null default false, joined_on date not null, left_on date,
 foreign key(competition_id,team_id) references public.competition_teams(competition_id,id),
 check(left_on is null or left_on>=joined_on)
);
create unique index competition_one_active_team on public.competition_members(competition_id,user_id) where left_on is null;
create unique index competition_one_leader on public.competition_members(team_id) where left_on is null and leader;
create index competition_member_team on public.competition_members(team_id,joined_on,left_on);
create index competition_member_user on public.competition_members(user_id,competition_id);
create table public.competition_weekly_reports (
 id uuid primary key default gen_random_uuid(), competition_id uuid not null references public.competitions(id),
 member_id uuid not null references public.competition_members(id),
 user_id uuid references public.profiles(user_id) on delete set null,
 week_start date not null check(extract(isodow from week_start)=1),
 work text not null default '' check(length(work)<=3000),
 outcome text not null default '' check(length(outcome)<=3000),
 blockers text not null default '' check(length(blockers)<=2000),
 next_plan text not null default '' check(length(next_plan)<=3000),
 evidence_url text not null default '' check(length(evidence_url)<=2048 and (evidence_url='' or evidence_url ~* '^https?://[^[:space:]]+$')),
 submitted_at timestamptz, due_at timestamptz not null, updated_at timestamptz not null default now(),
 feedback text not null default '' check(length(feedback)<=3000), reviewed_at timestamptz,
 unique(competition_id,user_id,week_start)
);
create index competition_report_week on public.competition_weekly_reports(competition_id,week_start);
create table public.competition_milestones (
 id uuid primary key default gen_random_uuid(), team_id uuid not null references public.competition_teams(id),
 title text not null check(length(trim(title)) between 1 and 140),
 due_on date not null, completed_at timestamptz, updated_at timestamptz not null default now()
);
create index competition_milestones_team on public.competition_milestones(team_id,due_on);
create table public.competition_schedules (
 id uuid primary key default gen_random_uuid(), competition_id uuid not null references public.competitions(id),
 team_id uuid, foreign key(competition_id,team_id) references public.competition_teams(competition_id,id),
 title text not null check(length(trim(title)) between 1 and 140),
 starts_on date not null, due_on date not null, check(due_on>=starts_on),
 description text not null default '' check(length(description)<=3000),
 url text not null default '' check(length(url)<=2048 and (url='' or url ~* '^https?://[^[:space:]]+$')),
 completed boolean not null default false, cancelled boolean not null default false
);
create index competition_schedule_date on public.competition_schedules(competition_id,due_on);
create table public.competition_reminder_logs (
 id uuid primary key default gen_random_uuid(),
 competition_id uuid not null references public.competitions(id),
 user_id uuid references public.profiles(user_id) on delete set null,
 week_start date not null, slot int not null check(slot in (1,2)),
 status text not null check(status in ('sending','sent','failed','uncertain','skipped')),
 created_at timestamptz not null default now(), finished_at timestamptz, provider_id text, error_code text,
 unique(competition_id,user_id,week_start,slot)
);
create index competition_reminder_cycle on public.competition_reminder_logs(competition_id,created_at desc);
alter table public.competitions enable row level security;
alter table public.competition_teams enable row level security;
alter table public.competition_members enable row level security;
alter table public.competition_weekly_reports enable row level security;
alter table public.competition_milestones enable row level security;
alter table public.competition_schedules enable row level security;
alter table public.competition_reminder_logs enable row level security;
revoke all on public.competitions,public.competition_teams,public.competition_members,public.competition_weekly_reports,public.competition_milestones,public.competition_schedules,public.competition_reminder_logs from public,anon,authenticated;
-- All mutations are serialized by competition row; browser does not receive service credentials.
create function private.competition_today() returns date language sql stable set search_path='' as $$ select (now() at time zone 'Asia/Seoul')::date $$;
create function private.competition_week(d date) returns date language sql immutable strict set search_path='' as $$ select d-(extract(isodow from d)::int-1) $$;
create function private.competition_due(c public.competitions,w date) returns timestamptz language sql stable set search_path='' as $$
 select (greatest(c.starts_on,least(w+c.due_weekday-1,c.ends_on))+c.due_time) at time zone 'Asia/Seoul'
$$;
create function private.competition_eligible(u uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select 1 from public.profiles p where p.user_id=u and p.approval_status='approved' and p.signup_type='student' and p.enrollment_status='enrolled' and p.academic_year in (1,2))
$$;
create function private.competition_week_members(c uuid,w date) returns setof public.competition_members language sql stable set search_path='' as $$
 select distinct on(m.user_id) m.* from public.competition_members m join public.competitions v on v.id=m.competition_id
 where m.competition_id=c and m.user_id is not null and (
   exists(select 1 from public.competition_weekly_reports r where r.member_id=m.id and r.week_start=w and r.submitted_at is not null)
   or (m.joined_on<=least((private.competition_due(v,w) at time zone 'Asia/Seoul')::date,private.competition_today())
   and (m.left_on is null or m.left_on>least((private.competition_due(v,w) at time zone 'Asia/Seoul')::date,private.competition_today())))
 )
 order by m.user_id,(exists(select 1 from public.competition_weekly_reports r where r.member_id=m.id and r.week_start=w and r.submitted_at is not null)) desc,m.joined_on desc,m.id desc
$$;
create function public.competition_admin_snapshot(p_id uuid default null,p_week date default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c public.competitions; w date; result jsonb;
begin
 if not coalesce(public.portal_super_admin_allowed(),false) then raise exception 'ADMIN_NOT_AUTHORIZED'; end if;
 select * into c from public.competitions v where p_id is null or v.id=p_id order by (v.status='active') desc,v.academic_year desc,v.created_at desc limit 1;
 result:=jsonb_build_object('competitions',coalesce((select jsonb_agg(to_jsonb(v) order by v.academic_year desc,v.name) from public.competitions v),'[]'::jsonb),
 'roster',coalesce((select jsonb_agg(jsonb_build_object('user_id',p.user_id,'full_name',p.full_name,'student_no',p.student_no,'grade',p.academic_year) order by p.academic_year,p.full_name) from public.profiles p where private.competition_eligible(p.user_id)),'[]'::jsonb));
 if c.id is null then return result; end if;
 w:=coalesce(p_week,private.competition_week(least(c.ends_on,greatest(c.starts_on,private.competition_today()))));
 if w<>private.competition_week(w) or w<private.competition_week(c.starts_on) or w>private.competition_week(c.ends_on) then raise exception 'INVALID_WEEK'; end if;
 return result||jsonb_build_object('selected',to_jsonb(c),'week',w,'due_at',private.competition_due(c,w),
 'teams',coalesce((select jsonb_agg(to_jsonb(t) order by t.name) from public.competition_teams t where t.competition_id=c.id),'[]'::jsonb),
 'members',coalesce((select jsonb_agg(to_jsonb(m)||jsonb_build_object('full_name',coalesce(p.full_name,'탈퇴 학생'),'eligible',private.competition_eligible(m.user_id)) order by m.grade,p.full_name,m.joined_on) from public.competition_members m left join public.profiles p on p.user_id=m.user_id where m.competition_id=c.id),'[]'::jsonb),
 'targets',coalesce((select jsonb_agg(to_jsonb(m)||jsonb_build_object('full_name',coalesce(p.full_name,'탈퇴 학생'),'eligible',case when w<private.competition_week(private.competition_today()) then true else private.competition_eligible(m.user_id) end)) from private.competition_week_members(c.id,w) m left join public.profiles p on p.user_id=m.user_id),'[]'::jsonb),
 'previous_targets',coalesce((select jsonb_agg(m.user_id) from private.competition_week_members(c.id,w-7) m where w-7>=private.competition_week(c.starts_on)),'[]'::jsonb),
 'reports',coalesce((select jsonb_agg(to_jsonb(r)) from public.competition_weekly_reports r where r.competition_id=c.id and r.week_start=w),'[]'::jsonb),
 'previous_submitted',coalesce((select jsonb_agg(r.user_id) from public.competition_weekly_reports r where r.competition_id=c.id and r.week_start=w-7 and r.submitted_at is not null),'[]'::jsonb),
 'milestones',coalesce((select jsonb_agg(to_jsonb(m) order by m.due_on,m.title) from public.competition_milestones m join public.competition_teams t on t.id=m.team_id where t.competition_id=c.id),'[]'::jsonb),
 'schedules',coalesce((select jsonb_agg(to_jsonb(s) order by s.due_on,s.title) from public.competition_schedules s where s.competition_id=c.id and not s.cancelled),'[]'::jsonb),
 'logs',coalesce((select jsonb_agg(to_jsonb(l)||jsonb_build_object('full_name',coalesce(p.full_name,'탈퇴 학생')) order by l.created_at desc) from public.competition_reminder_logs l left join public.profiles p on p.user_id=l.user_id where l.competition_id=c.id and l.week_start=w),'[]'::jsonb));
end $$;
create function public.competition_student_snapshot(p_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); c public.competitions; m public.competition_members; w date; result jsonb; active boolean; allowed boolean;
begin
 if u is null or not coalesce(private.portal_read_allowed(),false) then raise exception 'LOGIN_REQUIRED'; end if;
 result:=jsonb_build_object('competitions',coalesce((select jsonb_agg(to_jsonb(v) order by v.academic_year desc,v.name) from public.competitions v where exists(select 1 from public.competition_members x where x.competition_id=v.id and x.user_id=u)),'[]'::jsonb));
 select * into c from public.competitions v where (p_id is null or v.id=p_id) and exists(select 1 from public.competition_members x where x.competition_id=v.id and x.user_id=u) order by (v.status='active') desc,v.academic_year desc,v.created_at desc limit 1;
 if c.id is null then return result; end if;
 select * into m from public.competition_members x where x.competition_id=c.id and x.user_id=u order by (x.left_on is null) desc,x.joined_on desc,x.id desc limit 1;
 w:=private.competition_week(least(c.ends_on,greatest(c.starts_on,private.competition_today())));
 active:=m.left_on is null and private.competition_eligible(u);
 allowed:=active and c.status='active' and private.competition_today() between c.starts_on and c.ends_on and coalesce(private.portal_write_allowed(),false);
 return result||jsonb_build_object('selected',to_jsonb(c),'week',w,'due_at',private.competition_due(c,w),'writable',allowed,'member',to_jsonb(m),
 'team',(select to_jsonb(t) from public.competition_teams t where t.id=m.team_id),
 'members',coalesce((select jsonb_agg(jsonb_build_object('user_id',x.user_id,'grade',x.grade,'role',x.role,'leader',x.leader,'full_name',p.full_name) order by x.grade,p.full_name) from public.competition_members x join public.profiles p on p.user_id=x.user_id where x.team_id=m.team_id and x.left_on is null and active),'[]'::jsonb),
 'reports',coalesce((select jsonb_agg(to_jsonb(r) order by r.week_start desc) from public.competition_weekly_reports r where r.competition_id=c.id and r.user_id=u),'[]'::jsonb),
 'team_reports',coalesce((select jsonb_agg(jsonb_build_object('user_id',r.user_id,'week_start',r.week_start,'submitted_at',r.submitted_at,'work',r.work,'outcome',r.outcome,'next_plan',r.next_plan)) from public.competition_weekly_reports r join public.competition_members x on x.id=r.member_id where active and m.leader and x.team_id=m.team_id and r.week_start=w and r.submitted_at is not null),'[]'::jsonb),
 'milestones',coalesce((select jsonb_agg(to_jsonb(x) order by x.due_on,x.title) from public.competition_milestones x where x.team_id=m.team_id and active),'[]'::jsonb),
 'schedules',coalesce((select jsonb_agg(to_jsonb(s) order by s.due_on,s.title) from public.competition_schedules s where s.competition_id=c.id and (s.team_id is null or s.team_id=m.team_id) and not s.cancelled and active),'[]'::jsonb));
end $$;
create function public.competition_admin_mutate(p_action text,p jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.competitions; t public.competition_teams; m public.competition_members; cid uuid; tid uuid; rid uuid; d date; actual_grade smallint; n1 int; n2 int; n int; leaders int; item jsonb; ids uuid[]; old_start date; new_start date; new_end date;
begin
 if not coalesce(public.portal_super_admin_allowed(),false) then raise exception 'ADMIN_NOT_AUTHORIZED'; end if;
 if p_action='create' then
  insert into public.competitions(name,academic_year,starts_on,ends_on) values(trim(p->>'name'),(p->>'academic_year')::int,(p->>'starts_on')::date,(p->>'ends_on')::date) returning id into cid;
  return jsonb_build_object('id',cid);
 end if;
 cid:=(p->>'competition_id')::uuid;
 select * into c from public.competitions where id=cid for update;
 if not found then raise exception 'NOT_FOUND'; end if;
 if c.status='closed' then raise exception 'READ_ONLY'; end if;
 d:=greatest(c.starts_on,least(c.ends_on,private.competition_today()));
 if p_action='settings' then
  new_start:=(p->>'starts_on')::date;new_end:=(p->>'ends_on')::date;
  if exists(select 1 from public.competition_members where competition_id=cid) and new_start<>c.starts_on then raise exception 'START_LOCKED'; end if;
  if exists(select 1 from public.competition_schedules where competition_id=cid and (starts_on<new_start or due_on>new_end) and not cancelled) or exists(select 1 from public.competition_milestones x join public.competition_teams y on y.id=x.team_id where y.competition_id=cid and x.due_on not between new_start and new_end) or exists(select 1 from public.competition_weekly_reports where competition_id=cid and week_start>private.competition_week(new_end)) then raise exception 'DATE_CONFLICT'; end if;
  if exists(select 1 from public.competition_weekly_reports where competition_id=cid) and ((p->>'due_weekday')::int<>c.due_weekday or (p->>'due_time')::time<>c.due_time) then raise exception 'DEADLINE_LOCKED'; end if;
  update public.competitions set name=trim(p->>'name'),starts_on=new_start,ends_on=new_end,status=p->>'status',due_weekday=(p->>'due_weekday')::int,due_time=(p->>'due_time')::time,reminder_enabled=coalesce((p->>'reminder_enabled')::boolean,false) and p->>'status'='active',reminder_first_hours=(p->>'reminder_first_hours')::int,reminder_second_hours=(p->>'reminder_second_hours')::int where id=cid;
 elsif p_action='team' then
  if jsonb_typeof(p->'members') is distinct from 'array' or jsonb_array_length(p->'members') not between 4 and 5 then raise exception 'TEAM_COMPOSITION'; end if;
  select array_agg((a->>'user_id')::uuid),count(distinct a->>'user_id'),count(*) filter(where coalesce((a->>'leader')::boolean,false)) into ids,n,leaders from jsonb_array_elements(p->'members') a;
  if n<>cardinality(ids) or leaders<>1 or array_position(ids,null::uuid) is not null then raise exception 'TEAM_COMPOSITION'; end if;
  tid:=nullif(p->>'id','')::uuid;
  if tid is not null then select * into t from public.competition_teams where id=tid and competition_id=cid; if not found then raise exception 'NOT_FOUND'; end if; end if;
  n1:=0;n2:=0;
  for item in select value from jsonb_array_elements(p->'members') loop
   if not private.competition_eligible((item->>'user_id')::uuid) then raise exception 'STUDENT_NOT_ELIGIBLE'; end if;
   select grade into actual_grade from public.competition_members where competition_id=cid and user_id=(item->>'user_id')::uuid and left_on is null and team_id=tid;
   if not found then select academic_year into actual_grade from public.profiles where user_id=(item->>'user_id')::uuid; end if;
   if actual_grade=1 then n1:=n1+1; elsif actual_grade=2 then n2:=n2+1; end if;
   if exists(select 1 from public.competition_members x where x.competition_id=cid and x.user_id=(item->>'user_id')::uuid and x.left_on is null and x.team_id is distinct from tid) then raise exception 'ALREADY_ASSIGNED'; end if;
  end loop;
  if n1 not between 3 and 4 or n2 not between 1 and 2 or n1+n2<>n then raise exception 'TEAM_COMPOSITION'; end if;
  if tid is null then insert into public.competition_teams(competition_id,name,project_name,result) values(cid,trim(p->>'name'),trim(p->>'project_name'),coalesce(p->>'result','')) returning id into tid;
  else update public.competition_teams set name=trim(p->>'name'),project_name=trim(p->>'project_name'),result=coalesce(p->>'result','') where id=tid; end if;
  update public.competition_members set left_on=d where team_id=tid and left_on is null and (user_id is null or not(user_id=any(ids)));
  update public.competition_members set leader=false where team_id=tid and left_on is null;
  for item in select value from jsonb_array_elements(p->'members') loop
   update public.competition_members set role=coalesce(item->>'role',''),leader=coalesce((item->>'leader')::boolean,false) where team_id=tid and user_id=(item->>'user_id')::uuid and left_on is null;
   if not found then insert into public.competition_members(competition_id,team_id,user_id,grade,role,leader,joined_on) select cid,tid,pf.user_id,pf.academic_year,coalesce(item->>'role',''),coalesce((item->>'leader')::boolean,false),d from public.profiles pf where pf.user_id=(item->>'user_id')::uuid; end if;
  end loop;
 elsif p_action='withdraw' then
  update public.competition_members set left_on=d,leader=false where competition_id=cid and id=(p->>'id')::uuid and left_on is null;
  if not found then raise exception 'NOT_FOUND'; end if;
 elsif p_action='feedback' then
  update public.competition_weekly_reports set feedback=trim(coalesce(p->>'feedback','')),reviewed_at=now() where competition_id=cid and id=(p->>'id')::uuid and submitted_at is not null;
  if not found then raise exception 'NOT_FOUND'; end if;
 elsif p_action='milestone' then
  tid:=(p->>'team_id')::uuid; if not exists(select 1 from public.competition_teams where id=tid and competition_id=cid) then raise exception 'NOT_FOUND'; end if;
  if (p->>'due_on')::date not between c.starts_on and c.ends_on then raise exception 'DATE_CONFLICT'; end if;
  rid:=nullif(p->>'id','')::uuid;
  if rid is null then insert into public.competition_milestones(team_id,title,due_on,completed_at) values(tid,trim(p->>'title'),(p->>'due_on')::date,case when (p->>'completed')::boolean then now() end);
  else update public.competition_milestones set title=trim(p->>'title'),due_on=(p->>'due_on')::date,completed_at=case when (p->>'completed')::boolean then coalesce(completed_at,now()) end,updated_at=now() where id=rid and team_id=tid; if not found then raise exception 'NOT_FOUND'; end if; end if;
 elsif p_action='schedule' then
  tid:=nullif(p->>'team_id','')::uuid;rid:=nullif(p->>'id','')::uuid;
  if (p->>'starts_on')::date<c.starts_on or (p->>'due_on')::date>c.ends_on then raise exception 'DATE_CONFLICT'; end if;
  if rid is null then insert into public.competition_schedules(competition_id,team_id,title,starts_on,due_on,description,url,completed) values(cid,tid,trim(p->>'title'),(p->>'starts_on')::date,(p->>'due_on')::date,coalesce(p->>'description',''),coalesce(p->>'url',''),coalesce((p->>'completed')::boolean,false));
  else update public.competition_schedules set team_id=tid,title=trim(p->>'title'),starts_on=(p->>'starts_on')::date,due_on=(p->>'due_on')::date,description=coalesce(p->>'description',''),url=coalesce(p->>'url',''),completed=coalesce((p->>'completed')::boolean,false) where id=rid and competition_id=cid and not cancelled; if not found then raise exception 'NOT_FOUND'; end if; end if;
 elsif p_action='cancel_schedule' then
  update public.competition_schedules set cancelled=true where id=(p->>'id')::uuid and competition_id=cid;
  if not found then raise exception 'NOT_FOUND'; end if;
 else raise exception 'UNKNOWN_ACTION';
 end if;
 return jsonb_build_object('id',cid);
end $$;
create function public.competition_student_mutate(p_action text,p jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); c public.competitions; m public.competition_members; w date; due timestamptz; submit boolean; d date:=private.competition_today();
begin
 if u is null or not coalesce(private.portal_write_allowed(),false) or not private.competition_eligible(u) then raise exception 'READ_ONLY'; end if;
 select * into c from public.competitions where id=(p->>'competition_id')::uuid for update;
 if not found or c.status<>'active' or d not between c.starts_on and c.ends_on then raise exception 'READ_ONLY'; end if;
 select * into m from public.competition_members where competition_id=c.id and user_id=u and left_on is null and joined_on<=d;
 if not found then raise exception 'NOT_TEAM_MEMBER'; end if;
 if p_action='report' then
  w:=(p->>'week_start')::date; submit:=coalesce((p->>'submit')::boolean,false);
  if w<>private.competition_week(w) or w>private.competition_week(d) or w<private.competition_week(m.joined_on) or w<private.competition_week(c.starts_on) then raise exception 'INVALID_WEEK'; end if;
  due:=private.competition_due(c,w);
  if submit and (length(trim(coalesce(p->>'work','')))=0 or length(trim(coalesce(p->>'outcome','')))=0 or length(trim(coalesce(p->>'next_plan','')))=0) then raise exception 'REQUIRED_FIELDS'; end if;
  if exists(select 1 from public.competition_weekly_reports where competition_id=c.id and user_id=u and week_start=w and submitted_at is not null) then raise exception 'ALREADY_SUBMITTED'; end if;
  insert into public.competition_weekly_reports(competition_id,member_id,user_id,week_start,work,outcome,blockers,next_plan,evidence_url,submitted_at,due_at)
  values(c.id,m.id,u,w,coalesce(p->>'work',''),coalesce(p->>'outcome',''),coalesce(p->>'blockers',''),coalesce(p->>'next_plan',''),coalesce(p->>'evidence_url',''),case when submit then now() end,due)
  on conflict(competition_id,user_id,week_start) do update set member_id=excluded.member_id,work=excluded.work,outcome=excluded.outcome,blockers=excluded.blockers,next_plan=excluded.next_plan,evidence_url=excluded.evidence_url,submitted_at=excluded.submitted_at,updated_at=now(),due_at=excluded.due_at;
 elsif p_action='milestone' and m.leader then
  update public.competition_milestones set completed_at=case when (p->>'completed')::boolean then coalesce(completed_at,now()) end,updated_at=now() where id=(p->>'id')::uuid and team_id=m.team_id;
  if not found then raise exception 'NOT_FOUND'; end if;
 else raise exception 'NOT_AUTHORIZED';
 end if;
 return jsonb_build_object('ok',true);
end $$;
-- Service-only recipient calculation: current enrolled members, verified Auth email, missing submitted report.
-- Only the most recent due cycle is eligible; bounded 24h slot window avoids stale mail.
create function public.competition_reminder_candidates()
returns table(competition_id uuid,user_id uuid,week_start date,slot int,competition_name text,full_name text,email text,due_at timestamptz)
language sql stable security definer set search_path='' as $$
 with windows as (
  select c.id,c.name,w::date as week_start,s.slot,private.competition_due(c,w::date) as due_at
  from public.competitions c cross join lateral generate_series(private.competition_week(private.competition_today())-7,private.competition_week(private.competition_today()),interval '7 days') w
  cross join lateral (values(1,c.reminder_first_hours),(2,c.reminder_second_hours)) s(slot,h)
  where c.status='active' and c.reminder_enabled and private.competition_today() between c.starts_on and c.ends_on
  and w::date>=private.competition_week(c.starts_on)
  and now()>=private.competition_due(c,w::date)+make_interval(hours=>s.h)
  and now()<private.competition_due(c,w::date)+make_interval(hours=>s.h+24)
 )
 select distinct on(v.id,m.user_id,v.week_start,v.slot) v.id,m.user_id,v.week_start,v.slot,v.name,p.full_name,lower(trim(u.email)),v.due_at
 from windows v join public.competition_members m on m.competition_id=v.id and m.left_on is null and m.joined_on<= (v.due_at at time zone 'Asia/Seoul')::date
 join public.profiles p on p.user_id=m.user_id join auth.users u on u.id=m.user_id
 where private.competition_eligible(m.user_id) and u.email_confirmed_at is not null and coalesce(trim(u.email),'')<>'' and (u.banned_until is null or u.banned_until<=now())
 and not exists(select 1 from public.competition_weekly_reports r where r.competition_id=v.id and r.user_id=m.user_id and r.week_start=v.week_start and r.submitted_at is not null)
 and not exists(select 1 from public.competition_reminder_logs l where l.competition_id=v.id and l.user_id=m.user_id and l.week_start=v.week_start and l.slot=v.slot)
 order by v.id,m.user_id,v.week_start,v.slot
$$;
create function public.competition_reminder_claim(p_competition uuid,p_user uuid,p_week date,p_slot int)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 perform 1 from public.competitions where id=p_competition for update;
 if not exists(select 1 from public.competition_reminder_candidates() c where c.competition_id=p_competition and c.user_id=p_user and c.week_start=p_week and c.slot=p_slot) then return null; end if;
 insert into public.competition_reminder_logs(competition_id,user_id,week_start,slot,status) values(p_competition,p_user,p_week,p_slot,'sending') on conflict do nothing returning id into result;
 return result;
end $$;
create function public.competition_reminder_finish(p_id uuid,p_status text,p_provider text,p_error text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_status not in ('sent','failed','uncertain','skipped') then raise exception 'INVALID_STATUS'; end if;
 update public.competition_reminder_logs set status=p_status,finished_at=now(),provider_id=left(p_provider,200),error_code=left(p_error,100) where id=p_id and status='sending';
end $$;
revoke all on function private.competition_today(),private.competition_week(date),private.competition_due(public.competitions,date),private.competition_eligible(uuid),private.competition_week_members(uuid,date) from public,anon,authenticated;
revoke all on function public.competition_admin_snapshot(uuid,date),public.competition_student_snapshot(uuid),public.competition_admin_mutate(text,jsonb),public.competition_student_mutate(text,jsonb),public.competition_reminder_candidates(),public.competition_reminder_claim(uuid,uuid,date,int),public.competition_reminder_finish(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.competition_admin_snapshot(uuid,date),public.competition_student_snapshot(uuid),public.competition_admin_mutate(text,jsonb),public.competition_student_mutate(text,jsonb) to authenticated;
grant execute on function public.competition_reminder_candidates(),public.competition_reminder_claim(uuid,uuid,date,int),public.competition_reminder_finish(uuid,text,text,text) to service_role;
-- Private home/schedule projection: never enters the published calendar cache.
create function public.competition_home()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); d date:=private.competition_today(); w date:=private.competition_week(d);
begin
 if u is null or not coalesce(private.portal_read_allowed(),false) or not private.competition_eligible(u) then return '{"tasks":[],"schedules":[]}'::jsonb; end if;
 return jsonb_build_object('tasks',coalesce((select jsonb_agg(jsonb_build_object('competition_id',v.id,'name',v.name,'week_start',w,'due_at',private.competition_due(v,w))) from public.competitions v join public.competition_members m on m.competition_id=v.id and m.user_id=u and m.left_on is null where v.status='active' and d between v.starts_on and v.ends_on and m.joined_on<=d and not exists(select 1 from public.competition_weekly_reports r where r.competition_id=v.id and r.user_id=u and r.week_start=w and r.submitted_at is not null)),'[]'::jsonb),
 'schedules',coalesce((select jsonb_agg(jsonb_build_object('competition_id',s.competition_id,'title',s.title,'starts_on',s.starts_on,'due_on',s.due_on) order by s.due_on) from public.competition_schedules s join public.competitions v on v.id=s.competition_id join public.competition_members m on m.competition_id=v.id and m.user_id=u and m.left_on is null where v.status='active' and d between v.starts_on and v.ends_on and m.joined_on<=d and (s.team_id is null or s.team_id=m.team_id) and not s.completed and not s.cancelled and s.due_on>=d),'[]'::jsonb));
end $$;
revoke all on function public.competition_home() from public,anon,authenticated;
grant execute on function public.competition_home() to authenticated;
-- Recheck report/academic state and the verified email immediately before contacting the provider.
create function public.competition_reminder_recipient(p_id uuid) returns text
language sql stable security definer set search_path='' as $$
 select lower(trim(u.email)) from public.competition_reminder_logs l
 join public.competitions c on c.id=l.competition_id
 join public.competition_members m on m.competition_id=c.id and m.user_id=l.user_id and m.left_on is null
 join auth.users u on u.id=l.user_id
 where l.id=p_id and l.status='sending' and c.status='active' and c.reminder_enabled
 and private.competition_today() between c.starts_on and c.ends_on
 and private.competition_eligible(m.user_id) and u.email_confirmed_at is not null and coalesce(trim(u.email),'')<>''
 and (u.banned_until is null or u.banned_until<=now())
 and not exists(select 1 from public.competition_weekly_reports r where r.competition_id=c.id and r.user_id=l.user_id and r.week_start=l.week_start and r.submitted_at is not null)
$$;
revoke all on function public.competition_reminder_recipient(uuid) from public,anon,authenticated;
grant execute on function public.competition_reminder_recipient(uuid) to service_role;
