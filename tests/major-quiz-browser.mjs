import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import {springQuestions} from '../data/spring-quiz.js';
assert.equal(springQuestions.length,55);
assert.equal(new Set(springQuestions.map(q=>q.id)).size,55);
for(const q of springQuestions){
 assert.deepEqual(Object.keys(q),['id','week','stem','options','correct_index']);
 assert.equal(q.options.length,4);
 assert.ok(Number.isInteger(q.correct_index)&&q.correct_index>=0&&q.correct_index<4);
}
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  await approvedStudent(context);
  const page=await context.newPage();
  await page.goto((process.env.PORTAL_BASE_URL||'http://127.0.0.1:8765')+'/major-quiz.html');
  await page.locator('#spring-subject').waitFor({state:'visible'});
  assert.equal(await page.locator('#spring').isVisible(),false);
  await page.locator('#spring-subject').click();
  await page.locator('.ncp-choice').first().waitFor();
  assert.equal(await page.locator('.ncp-choice').count(),4);
  assert.equal(await page.locator('#ncp-list button').count(),55);
  assert.equal(await page.locator('.ncp-answer').count(),0);
  assert.equal(await page.locator('.major-confirm').isDisabled(),true);
  await page.locator('.ncp-choice').nth(springQuestions[0].correct_index).click();
  assert.equal(await page.locator('.ncp-answer').count(),0);
  await page.locator('.major-confirm').click();
  assert.match(await page.locator('.ncp-answer').innerText(),/정답/);
  assert.match(await page.locator('#ncp-summary').innerText(),/풀이 1문항 · 정답 1문항/);
  await page.locator('#ncp-next').click();
  await page.locator('.ncp-choice').nth((springQuestions[1].correct_index+1)%4).click();
  await page.locator('.major-confirm').click();
  assert.match(await page.locator('.ncp-answer').innerText(),/오답/);
  await page.locator('#ncp-list button').last().click();
  assert.match(await page.locator('#ncp-status').innerText(),/55 \/ 55/);
  assert.equal(await page.locator('#ncp-next').isDisabled(),true);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await page.getByText(/힌트|해설/).count(),0);
  if(process.env.QA_SCREENSHOT_DIR)await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/spring-'+width+'.png',fullPage:true});
  await context.close();
 }
}finally{await browser.close();}
console.log('PASS: 55 questions, subject selection, scoring, navigation, no hints/explanations, responsive layout.');
