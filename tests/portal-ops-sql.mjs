// Local PostgreSQL WASM instance; no real student or production writes.
import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {springQuestions} from '../data/spring-quiz.js';
const db=new PGlite();
const id1='11111111-1111-4111-8111-111111111111',id2='22222222-2222-4222-8222-222222222222',id3='33333333-3333-4333-8333-333333333333',admin='44444444-4444-4444-8444-444444444444';
const token='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sql=(f)=>readFileSync(new URL('../supabase/migrations/'+f,import.meta.url),'utf8');
const run=q=>db.exec(q),query=async(q,args=[]) => (await db.query(q,args)).rows;
async function role(id){await run("reset role; set role authenticated; select set_config('request.jwt.claim.sub','"+id+"',false);");}
async function fails(q,args=[]){await assert.rejects(()=>query(q,args));}
try{
 await run(`create role anon; create role authenticated; create schema auth; create schema private;
 grant usage on schema public,auth,private to authenticated,anon;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table public.profiles(user_id uuid primary key,full_name text,academic_year integer,signup_type text,approval_status text,enrollment_status text);
 insert into public.profiles values ('${id1}','일학년',1,'student','approved','enrolled'),('${id2}','이학년',2,'student','approved','enrolled'),('${id3}','조기취업',2,'student','approved','early_employment'),('${admin}','관리자',null,'staff','approved','enrolled');
 create function private.portal_read_allowed() returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.profiles where user_id=auth.uid() and approval_status='approved')$$;
 create function private.portal_write_allowed() returns boolean language sql stable security definer set search_path='' as $$select private.portal_read_allowed()$$;
 create function public.portal_super_admin_allowed() returns boolean language sql stable as $$select auth.uid()='${admin}'::uuid$$;`);
 await run(sql('20261202060251_job_apply.sql'));
 await run("insert into public.job_applications(user_id,company,position,site,job_url,applied_date) values ('"+id2+"','이전 기업','개발','채용','https://old.example', '2025-08-01')");
 await run(sql('20261203010000_job_apply_season.sql'));await run(sql('20261203010100_major_quiz_learning.sql'));
 const dates=[['2026-06-30',2026,false],['2026-07-01',2026,true],['2027-01-01',2026,true],['2027-02-28',2026,true],['2027-03-01',2027,false],['2028-02-29',2027,true]];
 for(const [day,year,operating] of dates){const [r]=await query('select private.job_apply_season($1::date) as year,private.job_apply_in_season($1::date,$2) as operating',[day,year]);assert.equal(r.year,year);assert.equal(r.operating,operating);}
 const actual=await query('select question_id, correct_index from private.major_quiz_questions order by question_id');
 assert.deepEqual(actual,springQuestions.map(q=>({question_id:q.id,correct_index:q.correct_index})));
 const insert="insert into public.job_applications(company,position,site,job_url,applied_date) values ('기업','직무','서비스',$1,$2::date) returning id";
 await role(id1);await fails(insert,['https://new.example','2026-12-02']);assert.equal((await query('select * from public.job_applications')).length,0);
 await role(id3);await fails(insert,['https://new.example','2026-12-02']);
 await role(id2);await fails(insert,['https://invalid.example','2026-06-30']);
 const [today]=await query("select (now() at time zone 'Asia/Seoul')::date::text as d");
 const operating=Number(today.d.slice(5,7))>=7||Number(today.d.slice(5,7))<=2;
 if(operating){await query(insert,['https://new.example',today.d]);assert.equal((await query('select * from public.job_applications')).length,2);const old=await query("update public.job_applications set company='변경' where job_url='https://old.example' returning id");assert.equal(old.length,0);}
 else await fails(insert,['https://new.example',today.d]);
 const submit='select public.portal_major_quiz_submit($1,$2,$3,$4,$5::uuid) as result';
 const params=['spring','SPRING-001',springQuestions[0].correct_index,8,token];
 const [first]=await query(submit,params),[same]=await query(submit,params);assert.equal(first.result.correct,true);assert.equal(first.result.id,same.result.id);
 await fails(submit,['spring','SPRING-001',(springQuestions[0].correct_index+1)%4,8,token]);
 await fails(submit,['spring','SPRING-033',0,8,'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb']);
 await fails("insert into public.major_quiz_attempts(user_id,subject,question_id,selected_index,correct,elapsed_seconds,client_attempt_id) values ($1,'spring','SPRING-001',0,true,1,$2)",[id2,token]);
 assert.equal((await query("select public.portal_major_quiz_progress('spring') as progress"))[0].progress.length,1);
 await role(id1);assert.equal((await query('select * from public.major_quiz_attempts')).length,0);await fails("select public.portal_major_quiz_summary('spring',null,now(),null)");
 await role(id3);await fails(submit,params);
 await role(admin);assert.equal((await query('select * from public.major_quiz_attempts')).length,1);
 const [summary]=await query("select public.portal_major_quiz_summary('spring',null,now()+interval '1 second',2) as data");
 assert.equal(summary.data.questionCount,41);assert.equal(summary.data.attempts,1);assert.equal(summary.data.participants,1);assert.equal(summary.data.correct,1);assert.equal(summary.data.students.length,1);
 assert.equal((await query("select company from public.job_applications where job_url='https://old.example'"))[0].company,'이전 기업');
 await run("reset role;set role anon;");await fails("select public.portal_major_quiz_progress('spring')");await fails("select * from public.major_quiz_attempts");
 console.log('PASS: real PostgreSQL policy, season date boundaries, historical records, role isolation, server grading, retry idempotency, admin aggregates and anon deny.');
}finally{await db.close();}
