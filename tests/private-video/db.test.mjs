import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
const db=new PGlite();
const user='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',staff='00000000-0000-4000-8000-000000000003',inactive='00000000-0000-4000-8000-000000000004',pending='00000000-0000-4000-8000-000000000005';
const sessions=Object.fromEntries([user,other,staff,inactive,pending].map((u,i)=>[u,'10000000-0000-4000-8000-00000000000'+(i+1)]));
const attempt='20000000-0000-4000-8000-000000000001',mock='20000000-0000-4000-8000-000000000002',mock2='20000000-0000-4000-8000-000000000003',otherAttempt='20000000-0000-4000-8000-000000000004';
const pid='IND-P-2099-R1-Q001',theory='IND-P-2099-R1-Q020',sha='a'.repeat(64);
await db.exec(`
create schema auth; create schema private; create schema storage;
create role anon; create role authenticated; create role service_role;
grant usage on schema auth,private,storage to authenticated,service_role;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id integer primary key,bucket_id text);
alter table storage.objects enable row level security;
create policy fixture_broad_policy on storage.objects for all to authenticated using(true) with check(true);
grant select,insert,update,delete on storage.objects to authenticated;
create table auth.users(id uuid primary key);
create table auth.sessions(id uuid primary key,user_id uuid not null references auth.users(id),not_after timestamptz);
create table public.profiles(user_id uuid primary key,approval_status text,signup_type text,enrollment_status text,academic_year int,is_super boolean);
create table private.portal_faculty(user_id uuid,role text,enabled boolean,mail_verified boolean);
create table private.portal_sessions(user_id uuid,session_id uuid,revoked_at timestamptz,expires_at timestamptz);
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
create function auth.uid() returns uuid language sql stable as $$select nullif(auth.jwt()->>'sub','')::uuid$$;
create function private.portal_read_allowed() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.portal_sessions s join public.profiles p on p.user_id=s.user_id
 where s.user_id=(select auth.uid()) and s.session_id=nullif((select auth.jwt()->>'session_id'),'')::uuid
 and s.revoked_at is null and s.expires_at>now() and p.approval_status='approved'
 and (p.enrollment_status in ('enrolled','leave','early_employment') or (p.signup_type in ('student','alumni') and p.enrollment_status='graduated'))) $$;
create function public.portal_super_admin_allowed() returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.profiles where user_id=auth.uid() and is_super)$$;
create function public.portal_owner_allowed() returns boolean language sql stable security definer set search_path='' as $$select public.portal_super_admin_allowed() and exists(select 1 from private.portal_faculty where user_id=auth.uid() and role='owner' and enabled)$$;
`);
for(const [u,i] of Object.keys(sessions).map((x,i)=>[x,i])){
 await db.query('insert into auth.users values ($1)',[u]);
 await db.query('insert into public.profiles values ($1,$2,$3,$4,$5,$6)',[u,u===pending?'pending':'approved',(u===staff||u===user)?'staff':'student',u===inactive?'leave':'enrolled',2,(u===staff||u===user)]);
 await db.query("insert into private.portal_sessions values ($1,$2,null,now()+interval '4 hours')",[u,sessions[u]]);
 await db.query('insert into auth.sessions(id,user_id) values ($1,$2)',[sessions[u],u]);
}
await db.query("insert into private.portal_faculty values ($1,'owner',true,true),($2,'faculty',true,true)",[user,staff]);
const names=['20261226113345_private_practice_rounds.sql','20261226210346_practice_round_learning.sql','20261226213305_practice_answer_review.sql','20261226214115_practice_answer_explanation.sql','20261231005349_practice_answer_format.sql','20261231014351_practice_question_kind.sql','20270102035439_private_practice_video_pilot.sql'];
for(const name of names)await db.exec(readFileSync(resolve('supabase/migrations',name),'utf-8'));
for(let n=1;n<=20;n++){
 const parts=[{type:'text',lines:['Synthetic example only',n===20?'THEORY':'C']}];
 await db.query('insert into private.practice_round_questions(exam_year,round_number,question_number,payload,original_answer,source_metadata) values(2099,1,$1,$2::jsonb,$3,$4::jsonb)',[n,JSON.stringify(parts),'fixture-answer','{}']);
}
const role=async(r,u,session=sessions[u])=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify(u?{sub:u,session_id:session}:{})]);await db.exec('set role '+r);};
const query=async(q,params=[])=>{const r=await db.query(q,params);return r.rows[0]?.v};
const rpc=async(name,args=[])=>query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') v',args);
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const denied=async(fn)=>{await assert.rejects(fn);checks++};
const access=()=>rpc('portal_practice_video_access',[pid]);
const submit=(mode,id,answers)=>rpc('portal_practice_round_submit',[2099,1,mode,id,JSON.stringify(answers)]);
await db.query("insert into storage.objects values(1,'practice-video-pilot-private'),(2,'other-fixture')");
eq(await query("select public v from storage.buckets where id='practice-video-pilot-private'"),false);
await role('anon');await denied(()=>access());await denied(()=>rpc('portal_practice_video_reserve',[pid,1,'mp4']));await denied(()=>query('select count(*) v from private.practice_videos'));
await role('authenticated',user);eq((await rpc('portal_practice_video_capabilities')).enabled,false);eq(await access(),null);
eq(await query("select count(*)::int v from storage.objects where bucket_id='practice-video-pilot-private'"),0);eq(await query("select count(*)::int v from storage.objects where bucket_id='other-fixture'"),1);
await denied(()=>query("insert into storage.objects values(3,'practice-video-pilot-private') returning id v"));
await denied(()=>query('select count(*) v from private.practice_videos'));await denied(()=>query('select private.practice_round_submit(2099,1,\'study\',$1,$2::jsonb) v',[attempt,JSON.stringify({'1':'fixture-answer'})]));
await denied(()=>rpc('portal_practice_video_admin_list'));
await denied(()=>rpc('portal_practice_video_register_verified',[2099,1,1,1,sha,1200,20000,null,null,'0'.repeat(64)]));
eq((await submit('study',attempt,{'1':'fixture-answer'})).matched,1);
await role('service_role');const revision=await rpc('portal_practice_video_revision',[2099,1,1]);assert.match(revision,/^[0-9a-f]{64}$/);checks++;await denied(()=>rpc('portal_practice_video_register_verified',[2099,1,1,1,sha,1200,20000,null,null,'0'.repeat(64)]));eq(await rpc('portal_practice_video_register_verified',[2099,1,1,1,sha,1200,20000,null,null,revision]),true);
await denied(()=>rpc('portal_practice_video_register_verified',[2099,1,20,1,sha,1200,20000,null,null,revision]));
await denied(()=>rpc('portal_practice_video_register_verified',[2099,1,1,1,sha,1200,20000,null,null,revision]));
await role('authenticated',staff);await denied(()=>rpc('portal_practice_video_admin_list'));
await role('authenticated',user);await denied(()=>rpc('portal_practice_video_admin_list'));
await db.exec("reset role; update private.practice_video_setting set enabled=true");
await role('authenticated',user);eq((await rpc('portal_practice_video_capabilities')).enabled,false);eq(await access(),null);
await db.query("reset role;");await db.query("update private.practice_video_setting set enabled=false,pilot_user_id=$1",[user]);
await role('authenticated',user);eq((await rpc('portal_practice_video_admin_list'))[0].status,'draft');eq(await rpc('portal_practice_video_admin_set',[2099,1,1,1,'approve']),true);
await role('authenticated',user);eq(await access(),null); // feature OFF
await db.exec('reset role; update private.practice_video_setting set enabled=true');
await role('authenticated',user);
eq(await access(),null);
eq((await submit('study',attempt,{'1':'fixture-answer'})).matched,1);eq(await access(),null); // historical replay not backfilled
const newAttempt='20000000-0000-4000-8000-000000000005';
eq((await submit('study',newAttempt,{'1':'fixture-answer'})).matched,1);
eq((await access()).version,1);
eq(await rpc('portal_practice_video_reserve',[pid,1,'mp4']),null); // default zero budget
await db.exec("reset role; update private.practice_video_setting set monthly_bytes=2400,monthly_requests=2");
await role('authenticated',user);eq(await rpc('portal_practice_video_reserve',[pid,2,'mp4']),null);eq(await rpc('portal_practice_video_reserve',[pid,1,'vtt']),null);
eq(await rpc('portal_practice_video_reserve',[pid,1,'mp4']),{version:1,size_bytes:1200,sha256:sha});
eq(await rpc('portal_practice_video_reserve',[pid,1,'mp4']),{version:1,size_bytes:1200,sha256:sha});
eq(await rpc('portal_practice_video_reserve',[pid,1,'mp4']),null);
await denied(()=>query('select count(*) v from private.practice_video_usage'));
eq(await rpc('portal_practice_video_available',[[pid,theory]]),[pid]);eq(await rpc('portal_practice_video_access',['../bad']),null);
await denied(()=>rpc('portal_practice_video_available',[Array(21).fill(pid)]));
await role('authenticated',other);eq(await access(),null);eq(await rpc('portal_practice_video_reserve',[pid,1,'mp4']),null);eq(await rpc('portal_practice_video_available',[[pid]]),[]);eq((await rpc('portal_practice_video_capabilities')).enabled,false);eq((await rpc('portal_practice_video_mock_start',[2099,1,mock])).enabled,false);eq(await rpc('portal_practice_video_mock_cancel',[mock]),false);
const blankAttempt='20000000-0000-4000-8000-000000000008';
eq((await submit('study',blankAttempt,{'1':'  '})).matched,0);eq(await access(),null);
await denied(()=>query('select count(*) v from private.practice_video_receipt'));await denied(()=>query('select pilot_user_id v from private.practice_video_setting'));await denied(()=>query('update private.practice_video_setting set pilot_user_id=auth.uid() returning 1 v'));
await role('authenticated',inactive);eq(await access(),null);await role('authenticated',pending);eq(await access(),null);await role('authenticated',user,'90000000-0000-4000-8000-000000000001');eq(await access(),null);
await role('authenticated',user);eq((await rpc('portal_practice_video_mock_start',[2099,1,mock])).enabled,true);eq(await access(),null);eq(await rpc('portal_practice_video_reserve',[pid,1,'mp4']),null);
await denied(()=>submit('study',otherAttempt,{'1':'fixture-answer'}));await denied(()=>submit('mock',mock2,Object.fromEntries(Array.from({length:20},(_,i)=>[i+1,'fixture-answer']))));
await denied(()=>rpc('portal_practice_video_mock_start',[2099,1,mock2]));
eq(await rpc('portal_practice_video_mock_cancel',[mock2]),false);
const all=Object.fromEntries(Array.from({length:20},(_,i)=>[i+1,'fixture-answer']));
// During 30s automatic-submit grace, videos/other practice/new mock stay locked.
await db.exec("reset role; update private.practice_video_mock set expires_at=now()-interval '10 seconds'");
await role('authenticated',user);
eq(await access(),null);await denied(()=>submit('study',otherAttempt,{'1':'fixture-answer'}));
await denied(()=>rpc('portal_practice_video_mock_start',[2099,1,mock2]));
const result=await submit('mock',mock,all);eq(result.matched,20);eq((await access()).version,1);eq(await submit('mock',mock,all),result);
await denied(()=>submit('mock',mock2,all));
eq((await rpc('portal_practice_video_mock_start',[2099,1,mock2])).enabled,true);
await db.exec("reset role; update private.practice_video_mock set expires_at=now()-interval '31 seconds'");
await role('authenticated',user);eq((await access()).version,1);await denied(()=>submit('mock',mock2,all));
eq(await submit('mock',mock,all),result); // persisted exam remains idempotent
const cancelMock='20000000-0000-4000-8000-000000000006';
eq((await rpc('portal_practice_video_mock_start',[2099,1,cancelMock])).enabled,true);
eq(await access(),null);eq(await rpc('portal_practice_video_mock_cancel',[cancelMock]),true);
eq((await access()).version,1);await denied(()=>submit('mock',cancelMock,all));
await role('authenticated',other);eq((await submit('study',otherAttempt,{'1':'wrong'})).matched,0);eq(await access(),null);
eq((await submit('mock',mock,all)).matched,20);eq(await access(),null); // normal student mock unchanged
await role('authenticated',staff);eq((await rpc('portal_practice_video_capabilities')).enabled,false);eq(await access(),null);await denied(()=>rpc('portal_practice_video_admin_list'));await denied(()=>rpc('portal_practice_video_admin_set',[2099,1,1,1,'withdraw']));
await db.exec("reset role; update private.practice_video_setting set pilot_user_id='"+staff+"'");
await role('authenticated',staff);eq(await access(),null);eq((await rpc('portal_practice_video_capabilities')).enabled,false);await denied(()=>rpc('portal_practice_video_admin_list'));
await role('authenticated',user);eq(await access(),null);
await db.exec("reset role; update private.practice_video_setting set pilot_user_id='"+user+"'");
await role('authenticated',user);eq((await access()).version,1);
await db.exec("reset role; update private.practice_video_setting set pilot_user_id=null");await role('authenticated',user);eq(await access(),null);eq((await rpc('portal_practice_video_capabilities')).enabled,false);
await db.query("reset role");await db.query("update private.practice_video_setting set pilot_user_id=$1",[user]);await role('authenticated',user);eq((await access()).version,1);
await db.exec("reset role; update private.portal_faculty set enabled=false where user_id='"+user+"'");
await role('authenticated',user);eq(await access(),null);
await db.exec("reset role; update private.portal_faculty set enabled=true,mail_verified=false where user_id='"+user+"'");
await role('authenticated',user);eq(await access(),null);
await db.exec("reset role; update private.portal_faculty set mail_verified=true where user_id='"+user+"'");
await role('authenticated',user);eq((await access()).version,1);
await role('authenticated',user);eq(await rpc('portal_practice_video_admin_set',[2099,1,1,1,'withdraw']),true);
await role('authenticated',user);eq(await access(),null);
await role('service_role');eq(await rpc('portal_practice_video_register_verified',[2099,1,1,2,'b'.repeat(64),1200,20000,null,null,revision]),true);
await role('authenticated',user);eq(await rpc('portal_practice_video_admin_set',[2099,1,1,2,'approve']),true);
await role('authenticated',user);eq((await access()).version,2);await db.exec("reset role; update private.practice_round_questions set answer_explanation='updated fixture' where question_number=1");await role('authenticated',user);eq(await access(),null);
await role('service_role');const revision2=await rpc('portal_practice_video_revision',[2099,1,1]);
eq(await rpc('portal_practice_video_register_verified',[2099,1,1,3,'c'.repeat(64),1200,20000,null,null,revision2]),true);
await role('authenticated',user);eq(await rpc('portal_practice_video_admin_set',[2099,1,1,3,'approve']),true);
await role('authenticated',user);eq(await access(),null);eq(await submit('mock',mock,all),result);eq(await access(),null);
const revisedAttempt='20000000-0000-4000-8000-000000000007';
eq((await submit('study',revisedAttempt,{'1':'fixture-answer'})).matched,1);eq((await access()).version,3);
await db.exec("reset role; update auth.sessions set not_after=now()-interval '1 second' where id='"+sessions[user]+"'");
await role('authenticated',user);eq(await access(),null);
await db.exec("reset role; update auth.sessions set not_after=null where id='"+sessions[user]+"'");
await role('authenticated',user);eq((await access()).version,3);
await db.exec("reset role; delete from auth.sessions where id='"+sessions[user]+"'");
await role('authenticated',user);eq(await access(),null); // stale JWT, portal session still valid
await db.exec("reset role; insert into auth.sessions(id,user_id) values ('"+sessions[user]+"','"+user+"')");
await role('authenticated',user);eq((await access()).version,3);
await db.exec("reset role; update private.portal_sessions set revoked_at=now() where user_id='"+user+"'");
await role('authenticated',user);eq(await access(),null); // auth session exists but portal independently revoked
await db.exec("reset role; update private.portal_sessions set revoked_at=null where user_id='"+user+"'");
await role('authenticated',user);eq((await access()).version,3);
await db.exec("reset role; update auth.sessions set user_id='"+other+"' where id='"+sessions[user]+"'");
await role('authenticated',user);eq(await access(),null);
await db.exec("reset role; update auth.sessions set user_id='"+user+"' where id='"+sessions[user]+"'");
await role('authenticated',user);eq((await access()).version,3);
await db.exec("reset role; update private.practice_round_questions set source_metadata=jsonb_build_object('scope','synthetic changed') where question_number=1");
await role('authenticated',user);eq(await access(),null);
await db.exec('reset role; update private.portal_sessions set revoked_at=now() where user_id=\''+user+'\'');
await role('authenticated',user);eq(await access(),null);
console.log('PASS SQL migration, genuine engine role/feature/approval/membership/attempt/mock/revoke tests',checks);
await db.close();
