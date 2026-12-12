import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {isStaleSession,studyActionButton,describeStudyError,formatStudyTimer} from '../js/study-session-state.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const session=(started_at)=>({status:'active',started_at});
test('stale detection allows an overnight session without cutting off at midnight',()=>{
 const started='2026-11-15T14:30:00Z'; // 23:30 in Seoul
 assert.equal(isStaleSession(session(started),Date.parse('2026-11-15T17:00:00Z')),false);
 assert.equal(isStaleSession(session(started),Date.parse('2026-11-15T20:31:00Z')),false);
 assert.equal(isStaleSession(session(started),Date.parse('2026-11-16T02:30:00Z')),true);
 assert.equal(isStaleSession(session('2026-11-16T00:00:00Z'),Date.parse('2026-11-16T12:01:00Z')),true);
 assert.equal(isStaleSession({...session(started),status:'completed'},Date.now()),false);
});
test('start and resume both target the same primary control',()=>{
 assert.equal(studyActionButton('start'),'study-session-primary');
 assert.equal(studyActionButton('restart'),'study-session-primary');
 assert.equal(studyActionButton('resume'),'study-session-primary');
 assert.equal(studyActionButton('pause'),'study-pause');
});
test('display precise common errors without disclosing backend details',()=>{
 assert.match(describeStudyError({code:'42501',status:403}).message,/권한/);
 assert.match(describeStudyError({message:'Failed to fetch'}).message,/인터넷/);
 assert.match(describeStudyError({code:'STUDY_TIMEOUT'}).message,/지연/);
});
test('study UI reconciles server state and never silently reuses abandoned timers',()=>{
 const src=read('js/study.js'),html=read('study.html'),auth=read('js/portal-auth.mjs');
 assert.match(src,/study_session_transition/);
 assert.match(src,/isStaleSession\(active\)/);
 assert.match(src,/await load\(\)/);
 assert.match(src,/sessionBusy/);
 assert.match(src,/study_report_client_error/);
 assert.match(src,/Promise\.race/);
 assert.match(html,/id="study-action-note"/);
 assert.match(auth,/if\(error\)\{console\.warn\("Portal access recheck deferred"/);
 assert.doesNotMatch(auth,/checkLearning\(\)\.catch\(resetLearning\)/);
});
test('faculty dashboard has review controls and server-side protected diagnostics',()=>{
 const html=read('admin/learning.html'),js=read('js/study-diagnostics.js');
 const migration=read('supabase/migrations/20261116095000_study_session_recovery_and_admin_diagnostics.sql');
 for(const id of ['study-diagnostics-status','study-diagnostics-stale','study-diagnostics-reviews','study-diagnostics-errors'])
  assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(js,/study_admin_diagnostics/);
 assert.match(js,/study_admin_review_session/);
 assert.match(js,/study_admin_flag_stale_session/);
 assert.match(migration,/private\.portal_study_write_allowed\(\)/);
 assert.match(migration,/public\.portal_super_admin_allowed\(\)/);
 assert.match(migration,/ENABLE ROW LEVEL SECURITY/);
 assert.match(migration,/REVOKE ALL ON FUNCTION public\.study_admin_review_session/);
});

test('live student timer updates in seconds without changing weekly minute totals',()=>{
 assert.equal(formatStudyTimer(0),'0시간 00분 00초');
 assert.equal(formatStudyTimer(1),'0시간 00분 01초');
 assert.equal(formatStudyTimer(59),'0시간 00분 59초');
 assert.equal(formatStudyTimer(60),'0시간 01분 00초');
 assert.equal(formatStudyTimer(3661),'1시간 01분 01초');
 assert.equal(formatStudyTimer(-10),'0시간 00분 00초');
 const study=read('js/study.js'),html=read('study.html');
 assert.equal(study.split('textContent=formatStudyTimer(').length-1,2,'render and one-second tick both update live time');
 assert.ok(study.includes('setInterval(tick,1000)'));
 assert.ok(html.includes('study-count study-live-count'));
 assert.ok(html.includes('role="timer"'));
});

import {makeFinishIntent,finishArgs,isFinishReceipt,retryDelay,permanentFinishError,sendFinish} from '../js/study-finish-outbox.mjs';
const sample={id:'session-a',user_id:'student-a',status:'active',started_at:'2026-12-12T09:00:00Z',paused_at:null,break_seconds:900};
const click=Date.parse('2026-12-12T12:00:00Z');
const intent=makeFinishIntent('student-a',sample,click,'request-a');
test('finish intent preserves account, exact click time, pause and immutable session ID',()=>{
 assert.equal(intent.key,'student-a:session-a');
 assert.equal(intent.clickedAt,'2026-12-12T12:00:00.000Z');
 assert.deepEqual(finishArgs(intent),{p_session_id:'session-a',p_request_id:'request-a',p_clicked_at:intent.clickedAt,p_started_at:sample.started_at,p_paused_at:null,p_break_seconds:900});
 assert.throws(()=>makeFinishIntent('student-a',{...sample,status:'completed'},click,'request-a'));
});
test('finish receipts never acknowledge another account, another session or active record',()=>{
 assert.ok(isFinishReceipt(intent,{...sample,status:'completed'}));
 assert.ok(!isFinishReceipt(intent,{...sample,status:'completed',user_id:'student-b'}));
 assert.ok(!isFinishReceipt(intent,{...sample,status:'completed',id:'session-b'}));
 assert.ok(!isFinishReceipt(intent,sample));
 assert.ok(!isFinishReceipt(intent,{...sample,status:'needs_review'}));
 assert.ok(isFinishReceipt(intent,{...sample,status:'needs_review',finish_request_id:'request-a'}));
});
test('retry backoff and permanent errors are bounded',()=>{
 assert.deepEqual([1,2,3,4,5,6,99].map(retryDelay),[5000,15000,30000,60000,120000,300000,300000]);
 assert.equal(permanentFinishError({code:'22023'}),true);
 assert.equal(permanentFinishError({code:'42501'}),true);
 assert.equal(permanentFinishError({code:'STUDY_TIMEOUT'}),false);
});
test('RPC returns only confirmed terminal receipt; rejects transport and ambiguous responses',async()=>{
 let actual;
 const db={rpc:(name,args)=>{actual={name,args};return {abortSignal:async()=>({data:{...sample,status:'completed'},error:null})};}};
 assert.equal((await sendFinish(db,intent)).status,'completed');
 assert.deepEqual(actual,{name:'study_finish_recover',args:finishArgs(intent)});
 await assert.rejects(()=>sendFinish({rpc:()=>({abortSignal:async()=>({data:sample,error:null})})},intent),/STUDY_FINISH_UNCONFIRMED/);
 await assert.rejects(()=>sendFinish({rpc:()=>({abortSignal:async()=>({error:new Error('network')})})},intent),/network/);
});
test('durable enqueue precedes RPC and only verified receipts remove it',()=>{
 const ui=read('js/study.js'),q=read('js/study-finish-outbox.mjs'),sql=read('supabase/migrations/20261212030000_study_finish_outbox.sql');
 assert.match(ui,/pending=await enqueueFinish\(intent\)/);
 assert.match(ui,/const receipt=await sendFinish\(db,intent\)[\s\S]*await acknowledgeFinish\(intent\)/);
 assert.match(q,/t\.oncomplete=\(\)=>resolve\(result\)/);
 assert.match(q,/q\.result\?\.requestId===intent\.requestId/);
 assert.match(sql,/WHERE id=p_session_id AND user_id=v_uid FOR UPDATE/);
 assert.match(sql,/pg_advisory_xact_lock/);
 assert.match(sql,/v_row\.status='completed' OR v_row\.review_outcome IS NOT NULL OR v_row\.finish_request_id IS NOT NULL/);
 assert.match(sql,/v_now-p_clicked_at>interval '5 minutes'/);
 assert.match(sql,/p_paused_at IS DISTINCT FROM v_row\.paused_at/);
 assert.match(sql,/REVOKE ALL ON FUNCTION public\.study_finish_recover/);
});
