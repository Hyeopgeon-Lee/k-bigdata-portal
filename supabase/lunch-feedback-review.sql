
-- Additive schema; review and test before applying to production.
create table public.lunch_menus (
 id uuid primary key default gen_random_uuid(), served_on date not null unique,
 revision integer not null default 1 check(revision>0), registered boolean not null default false,
 checked_at timestamptz not null default now(),
 allergy text not null default '' check(length(allergy)<=1500),
 sync_status text not null default 'empty' check(sync_status in ('success','empty','error'))
);
create table public.lunch_menu_items (
 id uuid primary key default gen_random_uuid(), menu_id uuid not null references public.lunch_menus(id),
 name text not null check(length(name) between 1 and 300), position integer not null check(position>=0),
 active boolean not null default true, unique(menu_id,name,position)
);
create table private.lunch_daily_ratings (
 user_id uuid not null references auth.users(id) on delete cascade,
 menu_id uuid not null references public.lunch_menus(id), revision integer not null,
 grade smallint not null check(grade in (1,2)), rating smallint not null check(rating in (-1,1)),
 updated_at timestamptz not null default now(), primary key(user_id,menu_id,revision)
);
create table private.lunch_item_ratings (
 user_id uuid not null references auth.users(id) on delete cascade,
 item_id uuid not null references public.lunch_menu_items(id), grade smallint not null check(grade in (1,2)),
 rating smallint not null check(rating in (-1,1)), updated_at timestamptz not null default now(),
 primary key(user_id,item_id)
);
create table private.lunch_sync_logs (
 id bigint generated always as identity primary key, checked_at timestamptz not null default now(),
 status text not null check(status in ('success','empty','error')), detail text not null default ''
);
create index lunch_daily_menu_idx on private.lunch_daily_ratings(menu_id);
create index lunch_item_rating_idx on private.lunch_item_ratings(item_id);
alter table public.lunch_menus enable row level security;
alter table public.lunch_menu_items enable row level security;
alter table private.lunch_daily_ratings enable row level security;
alter table private.lunch_item_ratings enable row level security;
alter table private.lunch_sync_logs enable row level security;
revoke all on public.lunch_menus, public.lunch_menu_items from public,anon,authenticated;
revoke all on private.lunch_daily_ratings,private.lunch_item_ratings,private.lunch_sync_logs from public,anon,authenticated;
grant select on public.lunch_menus,public.lunch_menu_items to anon,authenticated;
create policy lunch_menu_today on public.lunch_menus for select to anon,authenticated using(served_on=(now() at time zone 'Asia/Seoul')::date);
create policy lunch_items_today on public.lunch_menu_items for select to anon,authenticated using(active and exists(select 1 from public.lunch_menus m where m.id=menu_id and m.registered and m.served_on=(now() at time zone 'Asia/Seoul')::date));

create function private.lunch_grade() returns smallint language sql stable security definer set search_path='' as $$
 select p.academic_year from public.profiles p where p.user_id=auth.uid() and p.signup_type='student'
 and p.approval_status='approved' and p.enrollment_status='enrolled' and p.academic_year in (1,2)
 and (private.portal_access_flags()->>'write')::boolean
$$;
revoke all on function private.lunch_grade() from public,anon,authenticated;
create function private.lunch_vote(p_menu uuid,p_item uuid,p_revision integer,p_value integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare g smallint; m public.lunch_menus%rowtype;
begin
 g:=private.lunch_grade();
 if auth.uid() is null or g is null then raise exception 'STUDENT_REQUIRED'; end if;
 if p_value is null or p_value not in(-1,0,1) then raise exception 'INVALID_RATING'; end if;
 select * into m from public.lunch_menus where id=p_menu for share;
 if not found or p_revision is null or not m.registered or m.served_on<>(now() at time zone 'Asia/Seoul')::date
 or (now() at time zone 'Asia/Seoul')::time < time '11:40' or m.revision<>p_revision
 then raise exception 'RATING_CLOSED_OR_MENU_CHANGED'; end if;
 if p_item is null then
  if p_value=0 then delete from private.lunch_daily_ratings where user_id=auth.uid() and menu_id=p_menu and revision=m.revision;
  else insert into private.lunch_daily_ratings(user_id,menu_id,revision,grade,rating) values(auth.uid(),p_menu,m.revision,g,p_value)
  on conflict(user_id,menu_id,revision) do update set rating=excluded.rating,updated_at=now(); end if;
 else
  if not exists(select 1 from public.lunch_menu_items where id=p_item and menu_id=p_menu and active) then raise exception 'INVALID_ITEM'; end if;
  if p_value=0 then delete from private.lunch_item_ratings where user_id=auth.uid() and item_id=p_item;
  else insert into private.lunch_item_ratings(user_id,item_id,grade,rating) values(auth.uid(),p_item,g,p_value)
  on conflict(user_id,item_id) do update set rating=excluded.rating,updated_at=now(); end if;
 end if;
 return jsonb_build_object('value',p_value);
end; $$;
create function public.lunch_vote(p_menu uuid,p_item uuid,p_revision integer,p_value integer)
returns jsonb language sql set search_path='' as $$ select private.lunch_vote(p_menu,p_item,p_revision,p_value) $$;
create function private.lunch_my_ratings(p_menu uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare m public.lunch_menus%rowtype;
begin
 if private.lunch_grade() is null then return jsonb_build_object('eligible',false); end if;
 select * into m from public.lunch_menus where id=p_menu and served_on=(now() at time zone 'Asia/Seoul')::date;
 if not found then return jsonb_build_object('eligible',false); end if;
 return jsonb_build_object('eligible',true,'open',m.registered and (now() at time zone 'Asia/Seoul')::time>=time '11:40',
 'overall',coalesce((select rating from private.lunch_daily_ratings where user_id=auth.uid() and menu_id=m.id and revision=m.revision),0),
 'items',coalesce((select jsonb_object_agg(r.item_id,r.rating) from private.lunch_item_ratings r join public.lunch_menu_items i on i.id=r.item_id where r.user_id=auth.uid() and i.menu_id=m.id and i.active),'{}'::jsonb));
end; $$;
create function public.lunch_my_ratings(p_menu uuid) returns jsonb language sql stable set search_path='' as $$ select private.lunch_my_ratings(p_menu) $$;
create function private.lunch_stats(p_from date,p_to date,p_grade integer) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not coalesce(public.portal_super_admin_allowed(),false) then raise exception 'ADMIN_REQUIRED'; end if;
 if p_from is null or p_to is null or p_to<p_from or p_to-p_from>366 or (p_grade is not null and p_grade not in(1,2)) then raise exception 'INVALID_FILTER'; end if;
 return jsonb_build_object(
 'days',coalesce((select jsonb_agg(x order by x.served_on) from (
 select m.served_on,m.registered,m.revision,coalesce((select jsonb_agg(i.name order by i.position) from public.lunch_menu_items i where i.menu_id=m.id and i.active),'[]'::jsonb) menu,
 (select count(*) from private.lunch_daily_ratings r where r.menu_id=m.id and r.revision=m.revision and r.rating=1 and (p_grade is null or r.grade=p_grade)) likes,
 (select count(*) from private.lunch_daily_ratings r where r.menu_id=m.id and r.revision=m.revision and r.rating=-1 and (p_grade is null or r.grade=p_grade)) dislikes
 from public.lunch_menus m where m.served_on between p_from and p_to) x),'[]'::jsonb),
 'foods',coalesce((select jsonb_agg(x order by x.name) from (
 select i.name,count(*) filter(where r.rating=1) likes,count(*) filter(where r.rating=-1) dislikes
 from public.lunch_menu_items i join public.lunch_menus m on m.id=i.menu_id
 left join private.lunch_item_ratings r on r.item_id=i.id and (p_grade is null or r.grade=p_grade)
 where m.served_on between p_from and p_to and i.active group by i.name) x),'[]'::jsonb),
 'logs',coalesce((select jsonb_agg(x order by x.checked_at desc) from (select checked_at,status,detail from private.lunch_sync_logs order by checked_at desc limit 30) x),'[]'::jsonb));
end; $$;
create function public.lunch_stats(p_from date,p_to date,p_grade integer default null) returns jsonb language sql stable set search_path='' as $$ select private.lunch_stats(p_from,p_to,p_grade) $$;
-- Batch accepts only a validated Monday-to-Friday payload; it retains old item rows and votes.
create function private.lunch_sync(p_week date,p_days jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare d jsonb; served date; m public.lunch_menus%rowtype; incoming jsonb; previous jsonb; item jsonb; pos integer; populated integer:=0;
begin
 if p_week is null or extract(isodow from p_week)<>1 or p_week<>date_trunc('week',now() at time zone 'Asia/Seoul')::date then raise exception 'INVALID_WEEK'; end if;
 if jsonb_typeof(p_days) is distinct from 'array' or jsonb_array_length(p_days)<>5 then raise exception 'INVALID_PAYLOAD'; end if;
 perform pg_advisory_xact_lock(719262);
 for d in select value from jsonb_array_elements(p_days) loop
  served:=(d->>'date')::date; incoming:=d->'items';
  if d->>'date' is distinct from to_char(served,'YYYY-MM-DD') then raise exception 'NONCANONICAL_DATE'; end if;
  if served is null or served not between p_week and p_week+4 or jsonb_typeof(incoming) is distinct from 'array' or jsonb_array_length(incoming)>30
  or exists(select 1 from jsonb_array_elements(incoming) a where jsonb_typeof(a)<>'string' or length(a#>>'{}') not between 1 and 300) then raise exception 'INVALID_DAY'; end if;
  if coalesce(length(d->>'allergy'),0)>1500 then raise exception 'INVALID_ALLERGY'; end if;
  if (select count(*) from jsonb_array_elements(p_days) e where e->>'date'=d->>'date')<>1 then raise exception 'DUPLICATE_DAY'; end if;
  if jsonb_array_length(incoming)>0 then populated:=populated+1; end if;
  insert into public.lunch_menus(served_on) values(served) on conflict(served_on) do nothing;
  select * into m from public.lunch_menus where served_on=served for update;
  -- Do not rewrite a historical published menu during subsequent daily sync.
  if served<(now() at time zone 'Asia/Seoul')::date and m.registered then continue; end if;
  select coalesce(jsonb_agg(name order by position),'[]'::jsonb) into previous from public.lunch_menu_items where menu_id=m.id and active;
  -- Revisions retain previous ratings; an empty official response disables current voting.
  if previous<>incoming then
   update public.lunch_menus set revision=revision+1 where id=m.id;
   update public.lunch_menu_items set active=false where menu_id=m.id;
   pos:=0;
   for item in select value from jsonb_array_elements(incoming) loop
    insert into public.lunch_menu_items(menu_id,name,position,active) values(m.id,item#>>'{}',pos,true)
    on conflict(menu_id,name,position) do update set active=true;
    pos:=pos+1;
   end loop;
  end if;
  update public.lunch_menus set registered=jsonb_array_length(incoming)>0,checked_at=now(),allergy=coalesce(d->>'allergy',''),sync_status=case when jsonb_array_length(incoming)>0 then 'success' else 'empty' end where id=m.id;
 end loop;
 insert into private.lunch_sync_logs(status,detail) values(case when populated=0 then 'empty' else 'success' end,'days='||populated);
 return jsonb_build_object('registered_days',populated);
end; $$;
create function public.lunch_sync(p_week date,p_days jsonb) returns jsonb language sql set search_path='' as $$ select private.lunch_sync(p_week,p_days) $$;
create function private.lunch_sync_error(p_detail text) returns void language plpgsql security definer set search_path='' as $$
declare today date:=(now() at time zone 'Asia/Seoul')::date;
begin
 perform pg_advisory_xact_lock(719262);
 insert into private.lunch_sync_logs(status,detail) values('error',left(coalesce(p_detail,'unknown'),300));
 if extract(isodow from today)<6 then
 insert into public.lunch_menus(served_on,sync_status) values(today,'error') on conflict(served_on) do update set sync_status='error';
 end if;
end; $$;
create function public.lunch_sync_error(p_detail text) returns void language sql set search_path='' as $$ select private.lunch_sync_error(p_detail) $$;
revoke all on function private.lunch_vote(uuid,uuid,integer,integer),public.lunch_vote(uuid,uuid,integer,integer),private.lunch_my_ratings(uuid),public.lunch_my_ratings(uuid),private.lunch_stats(date,date,integer),public.lunch_stats(date,date,integer),private.lunch_sync(date,jsonb),public.lunch_sync(date,jsonb),private.lunch_sync_error(text),public.lunch_sync_error(text) from public,anon,authenticated,service_role;
-- Both roles already have private-schema usage in the existing portal.
grant execute on function private.lunch_vote(uuid,uuid,integer,integer),public.lunch_vote(uuid,uuid,integer,integer),private.lunch_my_ratings(uuid),public.lunch_my_ratings(uuid),private.lunch_stats(date,date,integer),public.lunch_stats(date,date,integer) to authenticated;
grant execute on function private.lunch_sync(date,jsonb),public.lunch_sync(date,jsonb),private.lunch_sync_error(text),public.lunch_sync_error(text) to service_role;
