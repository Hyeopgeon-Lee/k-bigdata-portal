import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {facultyRecipients,sendFacultyMail,facultyIdempotency} from '../supabase/functions/_shared/faculty-mail.mjs';
const get=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const owner={email:'owner@example.test',is_owner:true,user_id:'a'},professor={email:'faculty@example.test',is_owner:false,user_id:'b'};
let targets=[owner,professor],locked=false,quotaUsed=0,sends=[];
const db={async rpc(name){if(name==='faculty_mail_recipients')return {data:targets,error:null};
 if(name==='portal_mail_lock'){if(locked)return {data:false};locked=true;return {data:true}}
 if(name==='portal_mail_unlock'){locked=false;return {data:true}}
 throw Error('unexpected RPC '+name)}};
const original=globalThis.fetch;
globalThis.fetch=async url=>{assert.equal(url,'https://api.resend.com/usage');return Response.json({emails:{daily:{used:quotaUsed,limit:100,resets_at:'2027-01-01T00:00:00Z'},monthly:{used:quotaUsed,limit:3000,resets_at:'2027-01-01T00:00:00Z'}}})};
try{
 const list=await facultyRecipients(db,'signup');assert.equal(list.length,2);
 for(const target of list)await sendFacultyMail(db,'test-key','signup',target,async()=>{sends.push(target.email);quotaUsed++;return 'sent'});
 assert.deepEqual(sends,[owner.email,professor.email]);assert.equal(locked,false);
 targets=[owner];assert.equal(await sendFacultyMail(db,'test-key','signup',professor,async()=>{throw Error('disabled faculty must not receive')}),'disabled');
 quotaUsed=100;await assert.rejects(()=>sendFacultyMail(db,'test-key','signup',owner,async()=>{throw Error('quota blocked')}),/무료 발송 한도/);assert.equal(locked,false);
 assert.equal(await facultyIdempotency('event',owner.email,true),'event');assert.notEqual(await facultyIdempotency('event',owner.email),await facultyIdempotency('event',professor.email));assert.equal(await facultyIdempotency('event',professor.email),await facultyIdempotency('event',professor.email));
 for(const [file,kind] of [['notify-signup-admin','signup'],['study-plan-reminder','study'],['weekly-learning-report','learning'],['ready-api','career'],['alumni-network-api','alumni']]){
  const s=get('supabase/functions/'+file+'/index.ts');assert.ok(s.includes('facultyRecipients'));assert.ok(s.includes('sendFacultyMail'));assert.ok(s.includes('"'+kind+'"'));assert.doesNotMatch(s,/[a-z0-9._+-]+@kopo[.]ac[.]kr/i);
 }
 assert.ok(get('supabase/functions/notify-signup-admin/index.ts').includes('.eq("user_id",member.user_id).eq("recipient_email",recipient)'));
 assert.ok(get('supabase/functions/study-plan-reminder/index.ts').includes('.eq("recipient_email",adminMail)'));
 assert.ok(get('supabase/functions/ready-api/index.ts').includes('.eq("recipient_email",recipient)'));
 console.log('PASS shared recipients, two individual mail envelopes, quota lock, disabled recipient recheck, idempotency and all five integration paths');
}finally{globalThis.fetch=original}
