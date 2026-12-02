import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {allInterviewQuestions} from "../js/interview.js";
import {renderInterviewQuestion,interviewShareText} from "../js/interview-ui.js";
import {learningReportUrl} from "../js/learning-report.js";
globalThis.location={origin:"https://portal.k-bigdata.kr"};
const root=new URL("../",import.meta.url);
const ui=readFileSync(new URL("js/interview-ui.js",root),"utf8"),css=readFileSync(new URL("css/interview.css",root),"utf8"),html=readFileSync(new URL("interview.html",root),"utf8");
for(const q of allInterviewQuestions){
 const card=interviewShareText(q);
 assert.ok(card.includes(q.question)&&card.includes(q.group)&&card.includes(q.difficulty),q.id);
 assert.ok(!card.includes(q.shortAnswer),q.id);
 const practice=renderInterviewQuestion(q,true),browse=renderInterviewQuestion(q,false);
 assert.ok(practice.includes("문제 공유")&&practice.includes("링크 복사"),q.id);
 assert.ok(!browse.includes('quiz-actions'),q.id);
 const report=new URL(learningReportUrl("interview",q,q.group));
 assert.equal(report.origin,"https://portal.k-bigdata.kr");
 assert.equal(report.pathname,"/help.html");
 assert.equal(report.searchParams.get("source"),"interview");
 assert.equal(report.searchParams.get("id"),q.id);
 assert.deepEqual([...report.searchParams.keys()],["source","id"]);
 assert.ok(report.href.length<120);
 assert.ok(!report.href.includes(encodeURIComponent(q.shortAnswer)),q.id);

}
assert.match(ui,/function shareInterviewQuestion\(q\)/);
assert.match(ui,/function copyInterviewQuestionLink\(q\)/);
assert.ok(ui.includes('learningReportUrl("interview",q,q.group)'));
assert.ok(ui.includes('learningReportUrl("interview"'));
assert.match(ui,/navigator\.share/);
assert.match(ui,/navigator\.clipboard\?\.writeText/);
assert.match(ui,/url\.searchParams\.set\("id",q\.id\)/);
assert.ok(ui.includes("quizHeading({")&&html.includes("css/quiz-unified.css?v="));
assert.ok(ui.includes('class="interview-list-actions"'),"browse card has a grouped action row");
assert.ok(ui.includes('class="button button-primary quiz-action quiz-action--open" data-action="select"'),"practice is the primary button");
assert.ok(ui.includes('class="button button-secondary question-permalink quiz-action"'),"problem URL is a styled link, not plain text");
assert.ok(ui.includes("const report='<a class=\"button button-secondary quiz-action quiz-action--report\""),"report navigation uses href");
assert.ok(css.includes('grid-template-columns:repeat(3,minmax(0,1fr))'),"three columns prevent uneven mobile action alignment");
assert.ok(css.includes('.interview-action-compact'),"mobile text fits inside its button");

assert.ok(html.includes("js/learning-ui.js?v="));
const sample=new URL(learningReportUrl("practical",{id:"R-IND-JAVA-0006",question:"배열 출력"},"산업기사"));
assert.equal(sample.searchParams.get("source"),"practical");
assert.deepEqual([...sample.searchParams.keys()],["source","id"]);
assert.equal(learningReportUrl("unknown",{id:"DS-001"}),"");
console.log("PASS: 186 interview and practical report links preserve IDs without exposing model answers.");
