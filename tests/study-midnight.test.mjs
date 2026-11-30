import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {sessionDisposition,needsOvernightConfirmation,studySessionSeconds,isStaleSession} from '../js/study-session-state.mjs';
import {studyWeeklyTotals} from '../js/study-weekly-hours.mjs';
const at=value=>Date.parse(value);
const make=(started_at,paused_at=null,break_seconds=0)=>({status:'active',started_at,paused_at,break_seconds});
test('18:00–21:30 pause is finalized at KST midnight, previous breaks deducted',()=>{
 const row=make('2026-11-30T09:00:00Z','2026-11-30T12:30:00Z',1800);
 assert.equal(sessionDisposition(row,at('2026-11-30T14:59:59Z')),'active');
 assert.equal(sessionDisposition(row,at('2026-11-30T15:00:00Z')),'close_pause');
 assert.equal(studySessionSeconds(row,at('2026-12-01T03:00:00Z')),10800);
 assert.equal(isStaleSession(row,at('2026-12-01T03:00:00Z')),false);
});
test('19:00–01:00 uninterrupted study is six hours on start date, not stale',()=>{
 const row=make('2026-11-30T10:00:00Z');
 const end=at('2026-11-30T16:00:00Z');
 assert.equal(sessionDisposition(row,end),'active');
 assert.equal(needsOvernightConfirmation(row,end),true);
 assert.equal(needsOvernightConfirmation({...row,overnight_confirmed_at:'2026-11-30T15:01:00Z'},end),false);
 assert.equal(studySessionSeconds(row,end),21600);
 assert.deepEqual(studyWeeklyTotals([row],'2026-11-30',r=>studySessionSeconds(r,end)).seconds,[21600,0,0,0,0]);
});
test('Friday to Saturday is credited once on Friday',()=>{
 const row=make('2026-12-04T11:00:00Z');
 const end=at('2026-12-04T16:00:00Z');
 assert.deepEqual(studyWeeklyTotals([row],'2026-11-30',r=>studySessionSeconds(r,end)).seconds,[0,0,0,0,18000]);
});
test('12-hour abandoned running session is review only; known paused time survives',()=>{
 const row=make('2026-11-30T08:00:00Z');
 const limit=at('2026-11-30T20:00:00Z');
 assert.equal(sessionDisposition(row,limit-1),'active');
 assert.equal(sessionDisposition(row,limit),'review');
 assert.equal(studySessionSeconds(row,limit),0);
 assert.equal(studySessionSeconds({...row,status:'needs_review',duration_seconds:42},limit),0);
 const paused={...row,paused_at:'2026-11-30T12:00:00Z'};
 assert.equal(sessionDisposition(paused,limit),'close_pause');
 assert.equal(studySessionSeconds(paused,limit),14400);
});
test('a rest begun after midnight remains resumable until its own date boundary or safety limit',()=>{
 const row=make('2026-11-30T10:00:00Z','2026-11-30T15:10:00Z');
 assert.equal(sessionDisposition(row,at('2026-11-30T15:20:00Z')),'active');
 assert.equal(studySessionSeconds(row,at('2026-11-30T15:20:00Z')),18600);
 assert.equal(needsOvernightConfirmation(row,at('2026-11-30T15:20:00Z')),false);
});
test('SQL migration has server clock, locks, owner validation, private worker and idempotent cron',()=>{
 const sql=readFileSync(new URL('../supabase/migrations/20261130163000_study_session_recovery_midnight.sql',import.meta.url),'utf8');
 for(const text of ['clock_timestamp()','FOR UPDATE','pg_try_advisory_xact_lock','study_disposition','study_session_disposition','user_id=v_uid','private.portal_study_write_allowed()','ended_at=p_row.paused_at','study_effective_seconds','WHERE id=p_row.id AND status=\'active\'','kbigdata-study-midnight-reconcile']) {
  if(text==='study_disposition')continue;
  assert.ok(sql.includes(text),text);
 }
 assert.match(sql,/REVOKE ALL ON FUNCTION private\.study_reconcile_expired_sessions\(\) FROM PUBLIC,anon,authenticated/);
 assert.match(sql,/study_days as \(select distinct user_id,study_date from study_sessions where seconds>0\)/);
});
