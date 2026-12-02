import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import {springQuestions} from '../data/spring-quiz.js';
assert.equal(springQuestions.length,41);
assert.equal(new Set(springQuestions.map(q=>q.id)).size,41);
assert.deepEqual([0,1,2,3].map(i=>springQuestions.filter(q=>q.correct_index===i).length),[10,11,11,9]);
assert.deepEqual(springQuestions.slice(32).map(q=>q.id),Array.from({length:9},(_,i)=>'SPRING-'+String(i+34).padStart(3,'0')));
assert.ok(!springQuestions.some(q=>q.id==='SPRING-033'));
assert.equal(new Set(springQuestions.map(q=>q.stem)).size,41);
for(const q of springQuestions){
 assert.deepEqual(Object.keys(q).sort(),['correct_index','id','options','stem','week']);
 assert.equal(q.options.length,4);
 assert.equal(new Set(q.options).size,4);
 assert.ok(q.stem&&Number.isInteger(q.week));
}
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 for(const width of [360,390,768,1280,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  await approvedStudent(context);
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto((process.env.PORTAL_BASE_URL||'http://127.0.0.1:8765')+'/major-quiz.html');
  await page.locator('#spring-subject').waitFor({state:'visible'});
  assert.equal(await page.locator('#spring').isVisible(),false);
  await page.locator('#spring-subject').click();
  await page.locator('.ncp-choice').first().waitFor({state:'visible'});
  assert.equal(await page.locator('#spring-empty').isVisible(),false);
  assert.equal(await page.locator('#ncp-list button').count(),41);
  assert.equal(await page.locator('#ncp-progress').getAttribute('max'),'41');
  assert.equal(await page.locator('#ncp-prev').isDisabled(),true);
  for(let i=0;i<41;i++){
   await page.locator('#ncp-list button').nth(i).click();
   assert.equal(await page.locator('#ncp-question h2').textContent(),springQuestions[i].stem);
   assert.deepEqual(await page.locator('.ncp-choice span:last-child').allTextContents(),springQuestions[i].options);
   assert.equal(await page.locator('.ncp-choice').count(),4);
   assert.equal(await page.locator('.ncp-choice.is-answer, #major-feedback').count(),0);
   assert.equal(await page.locator('.major-confirm').isDisabled(),true);
   assert.ok(!/힌트|해설/.test(await page.locator('#ncp-question').innerText()));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow at '+width+' px question '+(i+1));
  }
  assert.equal(await page.locator('#ncp-next').isDisabled(),true);
  await page.locator('#ncp-list button').first().click();
  if(process.env.QA_SCREENSHOT_DIR)await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/spring-'+width+'.png',fullPage:true});
  await page.locator('.ncp-choice').nth(springQuestions[0].correct_index).click();
  assert.equal(await page.locator('#major-feedback').count(),0);
  await page.locator('.major-confirm').click();
  assert.match(await page.locator('#major-feedback').innerText(),/정답: ②/);
  assert.equal(await page.locator('.ncp-choice.is-answer').count(),1);
  await page.locator('#ncp-next').click();
  await page.locator('.ncp-choice').nth((springQuestions[1].correct_index+1)%4).click();
  await page.locator('.major-confirm').click();
  assert.match(await page.locator('#major-feedback').innerText(),/오답/);
  assert.equal(await page.locator('#ncp-summary').textContent(),'풀이 2문항 · 정답 1문항');
  assert.equal(await page.locator('#ncp-progress').getAttribute('value'),'2');
  await page.locator('#ncp-prev').click();
  assert.match(await page.locator('#major-feedback').innerText(),/정답/);
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#ncp-reset').click();
  assert.equal(await page.locator('#ncp-summary').textContent(),'풀이 0문항 · 정답 0문항');
  assert.equal(await page.locator('#major-feedback').count(),0);
  assert.deepEqual(errors,[]);
  await context.close();
 }
}finally{await browser.close();}
console.log('PASS: 41 questions, correct/incorrect submission, navigation, reset, no hints/explanations, five responsive widths.');
