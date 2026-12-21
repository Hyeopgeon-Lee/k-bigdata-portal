import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {filterRoster,rosterArgs} from '../js/learning-participant-roster.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sql=read('supabase/migrations/20261221090000_admin_learning_participant_roster.sql');
const aggregate=read('supabase/migrations/20261201050100_sql_learning_metrics.sql');
test('exact scope including date, latest-result and displayed count',()=>{
 const context={period:'month',start:'2026-12-01',grade:'1',cutoff:'2026-12-21T07:00:00Z'};
 assert.deepEqual(rosterArgs(context,{status:'incorrect',subject:'PYTHON',question:'PY-001',count:2}),{
  p_period:'month',p_start:'2026-12-01',p_grade:1,p_cutoff:'2026-12-21T07:00:00Z',p_target_grade:0,
  p_subject:'PYTHON',p_day:null,p_question:'PY-001',p_status:'incorrect',p_expected:2});
 assert.equal(rosterArgs({...context,grade:''},{status:'active',day:'2026-12-05',grade:2,count:0}).p_target_grade,2);
});
test('search and sort without mutating fetched data',()=>{
 const rows=[{student:'학생 C',grade:1,attempts:0,judged:0,correct:0},{student:'학생 B',grade:2,attempts:5,judged:5,correct:5},{student:'학생 A',grade:1,attempts:10,judged:10,correct:6}];
 assert.deepEqual(filterRoster(rows,'','most').map(x=>x.student),['학생 A','학생 B','학생 C']);
 assert.deepEqual(filterRoster(rows,'','least').map(x=>x.student),['학생 C','학생 B','학생 A']);
 assert.deepEqual(filterRoster(rows,'','accuracy').map(x=>x.student),['학생 B','학생 A','학생 C']);
 assert.equal(filterRoster(rows,'학생 b','name').length,1);
 assert.equal(rows[0].student,'학생 C');
});
test('admin server gate, historical roster, small cohort, mismatch and latest judged rule',()=>{
 assert.match(sql,/security definer set search_path=''/i);
 assert.match(sql,/portal_super_admin_allowed\(\) is not true/);
 assert.match(sql,/revoke all on function .* from public,anon,authenticated/);
 assert.match(sql,/actual_size<>saved_size/);
 assert.match(sql,/jsonb_array_length\(rows_json\)<>p_expected/);
 assert.match(sql,/actual_size between 1 and 4/);
 assert.match(sql,/p_question is not null and \(p_target_grade<>0/);
 for(const rule of ["when 'PY' then 'PYTHON'","(result in ('correct','incorrect')) desc nulls last,at desc,tie desc","a.attempted_at>=extract(epoch from","p.signup_type='student'","p.enrollment_status='enrolled'"]){
  assert.ok(sql.includes(rule)&&aggregate.includes(rule),rule);
 }
 assert.doesNotMatch(sql,/\b(?:insert into|delete from|update public\.)\b/i);
});
