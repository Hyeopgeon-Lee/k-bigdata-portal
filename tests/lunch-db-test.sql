\set ON_ERROR_STOP on
begin;
insert into auth.users values('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
insert into public.profiles values('11111111-1111-4111-8111-111111111111',1,'student','approved','enrolled'),('22222222-2222-4222-8222-222222222222',2,'student','approved','leave');
-- Current-week batch with distinct dates and idempotent repetition.
set local role service_role;
select public.lunch_sync(date_trunc('week',now() at time zone 'Asia/Seoul')::date,
 (select jsonb_agg(jsonb_build_object('date',(date_trunc('week',now() at time zone 'Asia/Seoul')::date+i)::text,'items',jsonb_build_array('쌀밥','김치(배추,고춧가루 국산)'),'allergy','계란')) from generate_series(0,4) i));
select public.lunch_sync(date_trunc('week',now() at time zone 'Asia/Seoul')::date,
 (select jsonb_agg(jsonb_build_object('date',(date_trunc('week',now() at time zone 'Asia/Seoul')::date+i)::text,'items',jsonb_build_array('쌀밥','김치(배추,고춧가루 국산)'),'allergy','계란')) from generate_series(0,4) i));
reset role;
do $$ begin
 if (select count(*) from public.lunch_menus)<>5 or (select count(*) from public.lunch_menu_items)<>10 then raise exception 'SYNC_IDEMPOTENCY'; end if;
 if (select count(*) from pg_class where relname in('lunch_menus','lunch_menu_items','lunch_daily_ratings','lunch_item_ratings','lunch_sync_logs') and relrowsecurity)<>5 then raise exception 'RLS_REQUIRED'; end if;
 if has_table_privilege('anon','private.lunch_daily_ratings','SELECT') or has_table_privilege('authenticated','private.lunch_item_ratings','SELECT') or has_function_privilege('anon','public.lunch_vote(uuid,uuid,integer,integer)','EXECUTE') or has_function_privilege('authenticated','public.lunch_sync(date,jsonb)','EXECUTE') then raise exception 'PRIVILEGE_LEAK'; end if;
end $$;
-- Seed today's isolated test menu even when CI runs on a weekend.
insert into public.lunch_menus(served_on,registered,sync_status) values((now() at time zone 'Asia/Seoul')::date,true,'success') on conflict(served_on) do update set registered=true;
insert into public.lunch_menu_items(menu_id,name,position) select id,'시험용 메뉴',99 from public.lunch_menus where served_on=(now() at time zone 'Asia/Seoul')::date;
set local role anon;
do $$ begin
 if (select count(*) from public.lunch_menus)<>1 then raise exception 'PUBLIC_DATE_SCOPE'; end if;
end $$;
reset role;
set local role authenticated;
select set_config('test.uid','11111111-1111-4111-8111-111111111111',true);
select set_config('test.session','true',true);
do $$ declare m record; v jsonb; begin
 select * into m from public.lunch_menus;
 v:=public.lunch_my_ratings(m.id);
 if not (v->>'eligible')::boolean then raise exception 'STUDENT_ELIGIBILITY'; end if;
 if (v->>'open')::boolean then
 perform public.lunch_vote(m.id,null,m.revision,1);
 perform public.lunch_vote(m.id,null,m.revision,-1);
 if (public.lunch_my_ratings(m.id)->>'overall')::int<>-1 then raise exception 'VOTE_UPDATE'; end if;
 perform public.lunch_vote(m.id,null,m.revision,0);
 if (public.lunch_my_ratings(m.id)->>'overall')::int<>0 then raise exception 'VOTE_CANCEL'; end if;
 else
 begin perform public.lunch_vote(m.id,null,m.revision,1);raise exception 'VOTE_SHOULD_BE_CLOSED'; exception when others then if sqlerrm<>'RATING_CLOSED_OR_MENU_CHANGED' then raise; end if; end;
 end if;
 begin perform public.lunch_stats(current_date,current_date,null);raise exception 'ADMIN_SHOULD_BE_DENIED'; exception when others then if sqlerrm<>'ADMIN_REQUIRED' then raise; end if; end;
end $$;
select set_config('test.uid','22222222-2222-4222-8222-222222222222',true);
do $$ declare m record; begin
 select * into m from public.lunch_menus;
 if (public.lunch_my_ratings(m.id)->>'eligible')::boolean then raise exception 'LEAVE_STUDENT_ALLOWED'; end if;
end $$;
select set_config('test.admin','true',true);
select public.lunch_stats((now() at time zone 'Asia/Seoul')::date,(now() at time zone 'Asia/Seoul')::date,null);
reset role;
select public.lunch_sync_error('fixture');
rollback;
