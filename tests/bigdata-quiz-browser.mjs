import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import {bigdataQuestions as b} from '../data/bigdata-quiz.js';
import {springQuestions as s} from '../data/spring-quiz.js';
assert.equal(b.length,60);
assert.equal(new Set([...b,...s].map(q=>q.id)).size,101);
const norm=v=>v.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
assert.equal(new Set([...b,...s].map(q=>norm(q.stem))).size,101);
for(const q of b){assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.ok(q.correct_index>=0&&q.correct_index<4)}
assert.deepEqual([0,1,2,3].map(i=>b.filter(q=>q.correct_index===i).length),[15,15,15,15]);
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const base=process.env.PORTAL_BASE_URL||'http://127.0.0.1:8765';
try {
 for(const width of [360,390,768,1280,1440]){
 const c=await browser.newContext({viewport:{width,height:900}});await approvedStudent(c,{academic_year:2});
 const p=await c.newPage();await p.goto(base+'/major-quiz.html');
 await p.locator('#bigdata-subject').click();
 await p.locator('.qb-list li button').first().waitFor();
 assert.equal(await p.locator('.qb-list header [role=status]').textContent(),'60문제');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.locator('.qb-list li button').first().click();
 assert.equal(await p.locator('.solve-question').textContent(),b[0].stem);
 assert.deepEqual(await p.locator('.written-choice span:last-child').allTextContents(),b[0].options);
 await p.locator('.written-choice').nth(b[0].correct_index).click();
 await p.locator('#submit-answer').click();
 await p.locator('#result-heading').waitFor();
 assert.ok(await p.locator('#answer-result').innerText().then(x=>x.includes('정답입니다')));
 await p.goto(base+'/major-quiz.html#spring');
 await p.locator('.qb-list li button').first().waitFor();
 assert.equal(await p.locator('.qb-list header [role=status]').textContent(),'41문제');
 await c.close();
 }
 console.log('Bigdata quiz: 5 viewport flows passed');
}finally{await browser.close()}
