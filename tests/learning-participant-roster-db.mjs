import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const db=new PGlite();
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
try{
 await db.exec(`
 create schema private;
 create role anon; create role authenticated; create role service_role;
 create function public.portal_super_admin_allowed() returns boolean language sql stable as
 $$ select current_setting('qa.admin',true)='yes' $$;
 create table public.profiles(user_id uuid primary key,academic_year int,signup_type text,approval_status text,enrollment_status text,full_name text);
 create table public.learning_period_members(period_type text,period_start date,user_id uuid,grade smallint,primary key(period_type,period_start,user_id));
 create table public.learning_period_stats(period_type text,period_start date,grade int,cohort_size int);
 create table public.learning_attempts(id int primary key,user_id uuid,bank text,question_id text,result text,submitted_at timestamptz,grading_method text);
 create table public.written_learning_attempts(user_id uuid,exam_type text,question_id text,answer text,attempted_at bigint);
 create table public.written_question_bank(question_id text,exam_type text,payload jsonb);
 insert into public.profiles select ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,
 case when i<=3 then 1 else 2 end,'student','approved',case when i=7 then 'withdrawn' else 'enrolled' end,'학생 '||i from generate_series(1,7) i;
 `);
 const aggregate=read('supabase/migrations/20261201050100_sql_learning_metrics.sql').split('CREATE OR REPLACE FUNCTION public.learning_compute_interval')[0];
 await db.exec(aggregate);
 const migration=read('supabase/migrations/20261221090000_admin_learning_participant_roster.sql');
 await db.exec(migration);await db.exec(migration);
 const {rows:[clock]}=await db.query(`select (date_trunc('week',now() at time zone 'Asia/Seoul')::date-7)::text as start`);
 const start=clock.start;
 const uid=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0');
 await db.query(`insert into public.learning_period_members select 'week',$1::date,user_id,academic_year from profiles where enrollment_status='enrolled'`,[start]);
 await db.query(`insert into public.learning_period_stats values ('week',$1::date,0,6),('week',$1::date,1,3),('week',$1::date,2,3)`,[start]);
 for(const [id,user,question,result,offset] of [[1,1,'JAVA-001','incorrect',1],[2,1,'JAVA-001','correct',2],[3,1,'JAVA-001','ungraded',3],[4,2,'JAVA-001','incorrect',4],[5,4,'JAVA-001','ungraded',5],[6,4,'PY-001','correct',6],[7,7,'JAVA-001','correct',7],[8,1,'SQL-001','correct',8]]){
  await db.query(`insert into learning_attempts values($1,$2::uuid,'coding',$3,$4,($5::date::timestamp at time zone 'Asia/Seoul')+$6::int*interval '1 hour','self')`,[id,uid(user),question,result,start,offset]);
 }
 await db.exec(`insert into written_question_bank values ('IND-W-001','industrial','{"answer":"2"}')`);
 await db.query(`insert into written_learning_attempts values($1::uuid,'industrial','IND-W-001','2',(extract(epoch from ($2::date::timestamp at time zone 'Asia/Seoul')+interval '1 hour')*1000)::bigint)`,[uid(5),start]);
 const {rows:[{metrics}]}=await db.query(`select private.learning_chart_metrics($1::date::timestamp at time zone 'Asia/Seoul',($1::date+7)::timestamp at time zone 'Asia/Seoul',0::smallint,'snapshot','week',$1::date) metrics`,[start]);
 const call=async({status='active',grade=0,target=0,subject=null,day=null,question=null,expected}={})=>(await db.query(
  'select public.admin_learning_participant_roster($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) result',
  ['week',start,grade,null,target,subject,day,question,status,expected])).rows[0].result;
 await db.exec("set role anon");
 await assert.rejects(call({expected:4}),/permission denied/i);
 await db.exec("reset role; set role authenticated; set qa.admin='no'");
 await assert.rejects(call({expected:4}),/ADMIN_REQUIRED/);
 await db.exec("set qa.admin='yes'");
 const active=await call({expected:metrics.activeStudents});assert.deepEqual(active.rows.map(r=>r.student),['학생 1','학생 2','학생 4','학생 5']);
 assert.equal((await call({status:'inactive',expected:metrics.cohortSize-metrics.activeStudents})).rows.length,2);
 for(const [subject,v] of Object.entries(metrics.subjects))assert.equal((await call({subject,expected:v.participants})).count,v.participants);
 const q=metrics.questions.find(q=>q.question==='JAVA-001');
 for(const [status,expected] of [['active',q.participants],['correct',q.correctStudents],['incorrect',q.incorrectStudents],['ungraded',q.ungradedStudents]]){
  const res=await call({subject:'JAVA',question:q.question,status,expected});assert.equal(res.count,expected);
  if(status==='correct')assert.equal(res.rows[0].student,'학생 1');
 }
 assert.equal((await call({day:start,target:1,expected:metrics.daily[0].grade1})).count,metrics.daily[0].grade1);
 assert.equal((await call({grade:1,subject:'JAVA',question:q.question,status:'correct',expected:1})).status,'unavailable');
 const mismatch=await call({expected:99});assert.equal(mismatch.status,'mismatch');assert.equal(mismatch.rows,undefined);
 await db.exec('reset role; update profiles set academic_year=2 where full_name=\'학생 1\'; set role authenticated; set qa.admin=\'yes\'');
 assert.equal((await call({grade:1,expected:2})).rows.find(r=>r.student==='학생 1').grade,1);
 await db.exec('reset role');
 const {rows:[live]}=await db.query("select date_trunc('week',now() at time zone 'Asia/Seoul')::date::text as start,now()::text as cutoff");
 await db.query("insert into learning_attempts values(9,$1::uuid,'coding','JAVA-002','correct',now()-interval '1 microsecond','self')",[uid(1)]);
 const {rows:[{cutoff}]}=await db.query('select now() as cutoff');
 await db.exec("set role authenticated; set qa.admin='yes'");
 const {rows:[{result:liveResult}]}=await db.query('select public.admin_learning_participant_roster($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) result',
 ['week',live.start,2,cutoff,0,null,null,null,'active',1]);
 assert.equal(liveResult.status,'ok');assert.equal(liveResult.rows[0].grade,2);
 console.log('PASS: PostgreSQL roster SQL, role isolation, historical roster, chart count agreement, written/Python/SQL, latest judged answer, small-cohort and mismatch guards');
}finally{await db.close();}
