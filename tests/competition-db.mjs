import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite(),migration=readFileSync(new URL('../supabase/migrations/20261203023000_competition_management.sql',import.meta.url),'utf8');
const q=async(sql,params=[])=> (await db.query(sql,params)).rows;
const call=async(name,args=[])=> (await q('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') as result',args))[0].result;
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const user=async(n,admin=false,role='authenticated')=>{await db.exec('reset role');await q("select set_config('test.uid',$1,false),set_config('test.admin',$2,false)",[n?id(n):'',String(admin)]);await db.exec('set role '+role)};
const reject=async(fn,pattern)=>assert.rejects(fn,pattern);
try{
 await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create schema private;
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
 create table public.profiles(user_id uuid primary key,full_name text,student_no text,approval_status text,signup_type text,enrollment_status text,academic_year smallint);
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,banned_until timestamptz);
 create function public.portal_super_admin_allowed() returns boolean language sql stable as $$ select current_setting('test.admin',true)='true' $$;
 create function private.portal_read_allowed() returns boolean language sql stable as $$ select auth.uid() is not null $$;
 create function private.portal_write_allowed() returns boolean language sql stable as $$ select auth.uid() is not null $$;
 `);
 await db.exec(migration);
 const date=(await q("select private.competition_today() as d"))[0].d.toISOString().slice(0,10);
 const dateParts=date.split('-').map(Number);const year=dateParts[0]-(dateParts[1]<3?1:0);
 const starts=year+'-03-01',ends=new Date(Date.UTC(year+1,2,0)).toISOString().slice(0,10);
 for(let n=1;n<=12;n++){let grade=[4,5,9,10].includes(n)?2:1;await q("insert into public.profiles values($1,$2,$3,'approved','student','enrolled',$4)",[id(n),'학생 '+n,String(n),grade]);await q("insert into auth.users values($1,$2,now(),null)",[id(n),'student'+n+'@example.test'])}
 const payload=(ns,leader=4)=>ns.map(n=>({user_id:id(n),role:'개발',leader:n===leader}));
 await user(1,true);
 const create=await call('competition_admin_mutate',['create',{name:'한이음 드림업',academic_year:year,starts_on:starts,ends_on:ends}]);const cid=create.id;
 let snap=await call('competition_admin_snapshot',[cid,null]);assert.equal(snap.roster.length,12);
 const mut=(a,p)=>call('competition_admin_mutate',[a,{competition_id:cid,...p}]);
 // Composition, duplicates, cross team isolation, 4 and 5 valid profiles.
 await reject(()=>mut('team',{name:'invalid',project_name:'검증',members:payload([1,2,4,5])}),/TEAM_COMPOSITION/);
 await mut('team',{name:'A팀',project_name:'A 개발',members:payload([1,2,3,4,5])});
 await reject(()=>mut('team',{name:'duplicate',project_name:'검증',members:payload([1,6,7,9],9)}),/ALREADY_ASSIGNED/);
 await mut('team',{name:'B팀',project_name:'B 개발',members:payload([6,7,8,9],9)});
 snap=await call('competition_admin_snapshot',[cid,null]);const a=snap.teams.find(t=>t.name==='A팀').id,b=snap.teams.find(t=>t.name==='B팀').id;
 assert.equal(snap.members.length,9);assert.equal(snap.targets.length,date<=new Date(Date.parse(snap.due_at)+32400000).toISOString().slice(0,10)?9:0);
 const dt=new Date(Date.now()-2*3600000+9*3600000),past=dt.toISOString().slice(0,10),day=dt.getUTCDay()||7,time=dt.toISOString().slice(11,16);
 await mut('settings',{name:'한이음 드림업',starts_on:starts,ends_on:ends,status:'active',due_weekday:day,due_time:time,reminder_enabled:true,reminder_first_hours:1,reminder_second_hours:30});
 await mut('schedule',{team_id:a,title:'A 팀 중간보고',starts_on:date,due_on:date,description:'검토',url:''});
 await mut('schedule',{title:'공통 중간보고',starts_on:date,due_on:date,description:'검토',url:''});
 await mut('milestone',{team_id:a,title:'API 개발',due_on:date,completed:false});
 snap=await call('competition_admin_snapshot',[cid,null]);
 const ms=snap.milestones[0];
 // Table access denied, admin RPC rejects other roles, anonymous execute denied.
 await user(1,false);await reject(()=>q('select * from public.competition_weekly_reports'),/permission denied/);
 await reject(()=>call('competition_admin_snapshot',[cid,null]),/ADMIN_NOT_AUTHORIZED/);
 await reject(()=>call('competition_admin_mutate',['team',{}]),/ADMIN_NOT_AUTHORIZED/);
 let student=await call('competition_student_snapshot',[cid]);assert.equal(student.schedules.length,2);assert.equal(student.members.length,5);
 const ownWeek=student.week;
 const mutate=(a,p)=>call('competition_student_mutate',[a,{competition_id:cid,...p}]);
 await reject(()=>mutate('report',{week_start:ownWeek,submit:true}),/REQUIRED_FIELDS/);
 await mutate('report',{week_start:ownWeek,work:'임시',submit:false});
 student=await call('competition_student_snapshot',[cid]);assert.equal(student.reports[0].submitted_at,null);
 await mutate('report',{week_start:ownWeek,work:'API',outcome:'완료',next_plan:'테스트',submit:true});
 await reject(()=>mutate('report',{week_start:ownWeek,work:'변경',submit:false}),/ALREADY_SUBMITTED/);
 await reject(()=>mutate('milestone',{id:ms.id,completed:true}),/NOT_AUTHORIZED/);
 const home=await call('competition_home');assert.equal(home.tasks.length,0);assert.equal(home.schedules.length,2);
 await user(4);student=await call('competition_student_snapshot',[cid]);assert.equal(student.team_reports.length,1);assert.ok(!Object.hasOwn(student.team_reports[0],'feedback'));await mutate('milestone',{id:ms.id,completed:true});
 await user(6);student=await call('competition_student_snapshot',[cid]);assert.equal(student.team.id,b);assert.equal(student.schedules.length,1);assert.equal(student.team_reports.length,0);await reject(()=>mutate('milestone',{id:ms.id,completed:true}),/NOT_AUTHORIZED/);
 await user(11);student=await call('competition_student_snapshot',[cid]);assert.equal(student.competitions.length,0);assert.equal((await call('competition_home')).schedules.length,0);await reject(()=>mutate('report',{week_start:ownWeek,submit:false}),/NOT_TEAM_MEMBER/);
 await user(null,false,'anon');await reject(()=>call('competition_student_snapshot',[cid]),/permission denied/);
 // Verify reminder candidates, race-safe unique claim, and service-only permission.
 await user(1,false);await reject(()=>q('select * from public.competition_reminder_candidates()'),/permission denied/);
 await user(null,false,'service_role');let candidates=await q('select * from public.competition_reminder_candidates()');
 // When date spans the current Monday, the reminder can refer to the preceding week.
 if(past>=starts&&past===date){assert.ok(candidates.length>=7);assert.ok(!candidates.some(x=>x.user_id===id(1)&&x.week_start.toISOString().slice(0,10)===ownWeek));}
 if(candidates.length){const c=candidates[0];const args=[c.competition_id,c.user_id,c.week_start.toISOString().slice(0,10),c.slot];const log=await call('competition_reminder_claim',args);assert.ok(log);assert.equal(await call('competition_reminder_claim',args),null);await call('competition_reminder_finish',[log,'sent','mock-provider',null]);}
 await user(1,true);snap=await call('competition_admin_snapshot',[cid,ownWeek]);const report=snap.reports.find(r=>r.user_id===id(1));await mut('feedback',{id:report.id,feedback:'잘했습니다.'});await mut('withdraw',{id:snap.members.find(m=>m.user_id===id(5)).id});
 await user(1);student=await call('competition_student_snapshot',[cid]);assert.equal(student.reports[0].feedback,'잘했습니다.');
 await user(5);assert.equal((await call('competition_student_snapshot',[cid])).writable,false);
 await user(1,true);await mut('settings',{name:'한이음 드림업',starts_on:starts,ends_on:ends,status:'closed',due_weekday:day,due_time:time,reminder_enabled:true,reminder_first_hours:1,reminder_second_hours:30});
 await user(4);await reject(()=>mutate('report',{week_start:ownWeek,submit:false}),/READ_ONLY/);
 await user(null,false,'service_role');assert.equal((await q('select * from public.competition_reminder_candidates()')).length,0);
 console.log('PASS competition SQL: migration, composition, duplicate prevention, RLS/role access, drafts/submission, peer isolation, schedule visibility, milestones, reminder claim/finish, feedback, withdrawals, closure');
}finally{await db.close()}
