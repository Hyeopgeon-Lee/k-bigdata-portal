// Isolated PostgreSQL integration test: no production accounts or records.
import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const db=new PGlite();
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const sql=n=>readFileSync(new URL('../supabase/migrations/'+n,import.meta.url),'utf8');
const run=q=>db.exec(q),query=async(q,args=[]) => (await db.query(q,args)).rows;
const member=async(n)=>run("reset role; set role authenticated; select set_config('request.jwt.claim.sub','"+id(n)+"',false)");
try{
 await run(`create role anon; create role authenticated; create schema auth; create schema private;
 grant usage on schema public,auth,private to anon,authenticated;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table public.profiles(user_id uuid primary key, full_name text,student_no text, academic_year smallint,graduation_year integer,signup_type text,approval_status text,enrollment_status text);
 create table public.alumni_profiles(user_id uuid primary key,bachelor_school text,bachelor_major text);
 create function private.portal_write_allowed() returns boolean language sql stable as $$select true$$;
 create function public.portal_super_admin_allowed() returns boolean language sql stable as $$select auth.uid()='${id(99)}'::uuid$$;`);
 const fixtures=[
  [1,1,'enrolled','student','approved'],[2,2,'enrolled','student','approved'],[3,2,'early_employment','student','approved'],[4,1,'early_employment','student','approved'],[5,2,'leave','student','approved'],[6,2,'withdrawn','student','approved'],[7,null,'graduated','alumni','approved'],[8,null,'graduated','student','approved'],[9,2,'enrolled','student','pending'],[99,null,'enrolled','admin','approved']
 ];
 for(const [n,grade,enrollment,type,status] of fixtures)await query('insert into public.profiles values($1,$2,$3,$4,$5,$6,$7,$8)',[id(n),'학생 '+n,'TEST'+n,grade,enrollment==='graduated'?2025:null,type,status,enrollment]);
 await run(sql('20261128090918_private_university_transfer_registration.sql'));
 await member(4);await query("select public.set_my_university_transfer('none')"); // old data remains intact
 await member(2);await query("select public.set_my_university_transfer('accepted','테스트 대학교','테스트 학과')");
 await run('reset role');await run(sql('20261203030000_transfer_second_year_scope.sql'));
 for(const n of [1,4,5,6,9,99]){await member(n);await assert.rejects(()=>query('select public.my_university_transfer()'));await assert.rejects(()=>query("select public.set_my_university_transfer('none')"));}
 for(const n of [2,3,7,8]){await member(n);await query('select public.my_university_transfer()');if(n!==2)await query("select public.set_my_university_transfer('preparing')");await assert.rejects(()=>query('select public.admin_university_transfers()'));await assert.rejects(()=>query('select * from private.portal_university_transfers'));}
 await member(99);
 const report=async(cohort)=> (await query('select public.admin_university_transfers($1) as result',[cohort]))[0].result;
 assert.deepEqual((await report('second')).rows.map(r=>r.user_id),[id(2),id(3)]);
 assert.deepEqual((await report('graduated')).rows.map(r=>r.user_id),[id(7),id(8)]);
 assert.equal((await report('all')).total,4);
 assert.equal((await report('second')).rows[0].university,'테스트 대학교');
 await run('reset role');assert.equal((await query('select count(*)::int as n from private.portal_university_transfers')).at(0).n,5);
 await run('set role anon');await assert.rejects(()=>query('select public.admin_university_transfers()'));
 console.log('PASS transfer: grade 2 enrolled/early and both graduate types, no first year/leave/withdrawn/pending, owner permissions, administrative cohort filter, preserves old records.');
}finally{await db.close()}
