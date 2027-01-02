import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {
  TODAY_TASKS,koreaDay,
  completedPracticalCount,makeDailyPlan
} from "../js/home-engagement-core.mjs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const day="2026-10-20";
const ts=time=>Date.parse(time);
assert.equal(koreaDay(ts("2026-10-20T14:59:59Z")),"2026-10-20","KST day boundary before midnight");
assert.equal(koreaDay(ts("2026-10-20T15:00:00Z")),"2026-10-21","KST day boundary after midnight");
assert.equal(Object.keys(TODAY_TASKS).length,2,"two independent grades");
assert.equal(TODAY_TASKS["1"].length,3);
assert.equal(TODAY_TASKS["2"].length,3);
assert.equal(TODAY_TASKS["1"][0].id,"practical");
assert.equal(TODAY_TASKS["2"][0].id,"recruit");

const attempts=[
  {questionId:"A",submittedAt:ts("2026-10-20T04:00:00Z"),viewedExplanation:true,autoRevealed:false,correct:false},
  {questionId:"A",submittedAt:ts("2026-10-20T05:00:00Z"),viewedExplanation:true,autoRevealed:false,correct:true},
  {questionId:"B",submittedAt:ts("2026-10-20T09:00:00Z"),viewedExplanation:true,autoRevealed:false,correct:true},
  {questionId:"C",submittedAt:ts("2026-10-20T10:00:00Z"),viewedExplanation:true,autoRevealed:true},
  {questionId:"D",submittedAt:ts("2026-10-20T10:00:00Z"),viewedExplanation:false},
  {questionId:"E",submittedAt:ts("2026-10-19T10:00:00Z"),viewedExplanation:true,autoRevealed:false}
];
assert.equal(completedPracticalCount(attempts,day),2,"only distinct, finished, manually submitted questions from today");
assert.equal(completedPracticalCount(null,day),0);
assert.equal(completedPracticalCount([],day),0);
const first=makeDailyPlan("1",attempts,day);
assert.equal(first.count,2);assert.equal(first.total,2);
assert.equal(first.next.id,"docs","completed practice recommends relevant grade activity");
const second=makeDailyPlan("2",attempts,day);
assert.equal(second.count,2);assert.equal(second.next.id,"recruit");
assert.equal(makeDailyPlan("2",[],day).next.id,"practical");
assert.equal(makeDailyPlan("2",[],day).count,0);
assert.equal(makeDailyPlan("1",attempts,"2026-10-21").count,0);
assert.equal(first.tasks.filter(t=>t.automatic).length,1);
const html=read("index.html"),css=read("css/home-engagement.css"),ui=read("js/home-engagement.js");
for(const id of ["home-today","home-today-subtitle","home-today-primary","home-today-progress","home-today-list","home-today-status"])
  assert.ok(html.includes('id="'+id+'"'),id+" is mounted");
assert.ok(html.indexOf('id="home-today"')<html.indexOf('id="home-alerts-title"'));
assert.ok(html.indexOf('class="dashboard-action-grid"')<html.indexOf('id="home-today"'));
assert.match(html,/js\/home-engagement\.js\?v=\d{8}-[\w-]+/);
assert.match(html,/css\/home-engagement\.css\?v=[^"']+/);
assert.ok(ui.includes('kbigdata:home-gradechange'),"grade changes refresh the checklist");
assert.ok(ui.includes('visibilitychange'),"practice progress refreshes on return");
assert.doesNotMatch(ui,/daily_task_checks|personal_tasks|data-daily-task|home-custom-task-form/);
assert.doesNotMatch(ui,/from\("learning_attempts"\)/);
assert.match(ui,/portal_practice_round_daily/);
assert.equal(TODAY_TASKS["1"][0].url,"practical-rounds.html");
assert.match(html,/max="2" aria-label="오늘의 실기 학습 진도"/);
assert.ok(css.includes('@media(max-width:767px)'),"mobile layout is present");
assert.ok(css.includes('min-width:0'),"dashboard supports narrow screens");
console.log("PASS: grade-specific daily goals, authentic practical count, round-only read-only RPC, daily reset and integration contracts.");
