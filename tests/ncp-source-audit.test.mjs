import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ncpQuestions} from "../data/ncp-questions.js";
import {ncpResources} from "./fixtures/legacy-learning/ncp-resources.js";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const sourceLinks=[
 "https://notion2979.tistory.com/5",
 "https://notion2979.tistory.com/6",
 "https://notion2979.tistory.com/7",
 "https://notion2979.tistory.com/8",
 "https://notion2979.tistory.com/9",
 "https://notion2979.tistory.com/10"
];
const examCounts={ "NCP-200":19,"NCP-202":20,"NCP-207":36 };
assert.equal(ncpQuestions.length,75,"Only sourced reconstruction questions may be published.");
assert.equal(ncpResources.length,39,"Public source directory must match the visible count.");
assert.equal(new Set(ncpQuestions.map(item=>item.id)).size,ncpQuestions.length,"No duplicate problem IDs.");
assert.equal(new Set(ncpQuestions.map(item=>item.exam+"/"+item.originalNumber)).size,ncpQuestions.length,"Each reconstructed original number must be unique.");
for(const [exam,count] of Object.entries(examCounts))
 assert.equal(ncpQuestions.filter(item=>item.exam===exam).length,count,"Exam count "+exam);

function expectedSource(q){
 if(q.exam==="NCP-200")return q.originalNumber<=30?sourceLinks[0]:sourceLinks[1];
 if(q.exam==="NCP-202")return q.originalNumber<=50?sourceLinks[2]:sourceLinks[3];
 if(q.exam==="NCP-207")return q.originalNumber<=45?sourceLinks[4]:sourceLinks[5];
 throw new Error("Unknown examination "+q.exam);
}
for(const q of ncpQuestions){
 assert.ok(/^NCP-R[0-9]{3}$/.test(q.id),"All published questions must have reconstruction IDs.");
 assert.ok(Number.isInteger(q.originalNumber)&&q.originalNumber>0,"Every question has original source number.");
 assert.equal(q.sourceUrl,expectedSource(q),"Original problem number must map to the correct public source: "+q.id);
 assert.equal(q.type,"2025년 공개 복원문제 기반 재서술","Questions must not claim to be official released exam originals.");
 assert.ok(Array.isArray(q.options)&&q.options.length===4&&q.options.every(Boolean),"Four alternatives per question");
 assert.ok(["A","B","C","D"].includes(q.answer),"Answer key is a valid letter.");
 assert.ok(q.question&&q.explanation&&q.answerStatus,"Question and provenance are present.");
 assert.ok(ncpResources.some(r=>r.url===q.sourceUrl),"Source appears in the directory: "+q.id);
}
const html=read("ncp.html"),quiz=read("js/ncp-quiz.js"),services=read("js/services.js");
for(const url of sourceLinks)assert.ok(ncpResources.some(item=>item.url===url),"Source post is indexed in the data.");
assert.ok(html.includes("75문항")&&html.includes("id=\"ncp-question\""),"Question-first page is present.");
assert.ok(!html.includes("ncp-sources")&&!html.includes("ncp-originals"),"Avoid long source catalogs in quiz.");
assert.ok(quiz.includes("q.originalNumber")&&quiz.includes("q.sourceUrl"),"Each answer must cite its original problem.");
assert.ok(quiz.includes("originalReference")&&quiz.includes("문제·선택지 원문 확인"),"Every problem must visibly offer the source link as secondary material.");
// The NCP bank renders the shared quiz heading and a collapsible source
// disclosure: validate the actual concatenation order, not retired HTML literals.
const questionPosition=quiz.indexOf('quizHeading({title:"공개 복원자료 원문');
const choicesPosition=quiz.indexOf('class="ncp-options"');
const sourcePosition=quiz.lastIndexOf('+sourceDisclosure;');
const answerPosition=quiz.indexOf('class="study-open quiz-solve-action quiz-solve-action--answer"');
assert.ok(questionPosition>=0&&choicesPosition>questionPosition&&sourcePosition>choicesPosition,"NCP layout must show question and choices before the reconstruction source.");
assert.ok(answerPosition>choicesPosition&&sourcePosition>answerPosition,"Show the answer action before the secondary reconstruction source.");
assert.ok(html.includes("원문과 동일하지 않습니다"),"Visible disclaimer must distinguish reworded practice from the original source.");
assert.ok(!html.includes("학습용 자체 제작 문제 90개"),"Unattributed old questions must not be published.");
assert.ok(/공개 복원기출.{0,50}재서술 문항 75개/.test(services),"Home service card describes the source as reconstruction material.");
console.log("PASS: 75 source-linked NCP questions and question-first layout.");
