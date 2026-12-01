import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import {springQuestions} from '../data/spring-quiz.js';
assert.equal(springQuestions.length,0);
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
  await page.locator('#spring-empty').waitFor({state:'visible'});
  assert.equal(await page.locator('.ncp-choice').count(),0);
  assert.equal(await page.locator('#spring .ncp-workspace').isVisible(),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(process.env.QA_SCREENSHOT_DIR)await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/spring-'+width+'.png',fullPage:true});
  await context.close();
 }
}finally{await browser.close();}
console.log('PASS: Empty spring bank, retained subject selection and responsive layout.');
