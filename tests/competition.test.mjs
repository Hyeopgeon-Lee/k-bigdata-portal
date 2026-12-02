import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {monday,weekList,reportState,rate,esc} from '../js/competition-common.mjs';
import {sendCandidate,template} from '../supabase/functions/competition-report-reminder/send.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('KST week labels and submission states',()=>{
 assert.equal(monday('2027-03-01'),'2027-03-01');assert.equal(monday('2027-03-07'),'2027-03-01');
 assert.deepEqual(weekList({starts_on:'2027-03-01',ends_on:'2027-03-15'}),['2027-03-15','2027-03-08','2027-03-01']);
 assert.equal(reportState(null),'미제출');assert.equal(reportState({}),'임시저장');assert.equal(reportState({submitted_at:'2027-03-06T00:00:00Z',due_at:'2027-03-05T14:59:00Z'}),'지각 제출');
 assert.equal(rate(3,5),60);assert.equal(esc('<script>'),'&lt;script&gt;');
});
test('only verified claimed candidates are sent and ambiguous mail is not retried',async()=>{
 const c={competition_id:'id',full_name:'<script>학생',competition_name:'한이음',week_start:'2027-03-01',due_at:'2027-03-05T14:59:00Z',slot:1};
 const results=[];let sends=0;
 const finish=async(...args)=>results.push(args),send=async()=>{sends++;return {ok:true,id:'p1',status:200}};
 assert.equal(await sendCandidate(c,{claim:async()=>null,finish,send}),'skipped');assert.equal(sends,0);
 assert.equal(await sendCandidate(c,{claim:async()=> 'claimed',finish,send}),'sent');assert.equal(sends,1);
 assert.equal(await sendCandidate(c,{claim:async()=> 'claimed2',finish,send:async()=>{throw Error('timeout')}}),'uncertain');assert.equal(results.at(-1)[1],'uncertain');
 assert.equal(await sendCandidate(c,{claim:async()=> 'claimed3',finish,send:async()=>({skipped:true})}),'skipped');
 assert.ok(template(c).html.includes('&lt;script&gt;'));assert.ok(template(c).text.includes('&week=2027-03-01'));assert.ok(!template(c).html.includes('<script>'));
});
test('server access, private calendar and automatic mail safety contracts',()=>{
 const sql=read('supabase/migrations/20261203023000_competition_management.sql'),edge=read('supabase/functions/competition-report-reminder/index.ts'),workflow=read('.github/workflows/competition-report-reminder.yml');
 assert.equal((sql.match(/enable row level security/g)||[]).length,7);
 assert.match(sql,/unique index competition_one_active_team/);assert.match(sql,/for update/);
 assert.match(sql,/reminder_enabled boolean not null default false/);
 assert.match(sql,/grant execute on function public.competition_reminder_recipient\(uuid\) to service_role/);
 assert.match(edge,/withMailQuota/);assert.match(edge,/SCHEDULE_ONLY_SENDING/);assert.match(edge,/competition_reminder_recipient/);
 assert.match(workflow,/id-token: write/);assert.match(workflow,/EVENT_NAME.*schedule/);
 assert.match(read('js/competition-home.js'),/Private personalized schedule/);
 assert.doesNotMatch(read('js/competition-home.js'),/localStorage/);
 assert.match(read('admin/competition.html'),/id="admin-secure" hidden/);
 assert.match(read('competition.html'),/portal-auth.mjs/);
});
