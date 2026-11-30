import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
const base=process.env.QA_ORIGIN||'http://127.0.0.1:8765';
const artifacts=process.env.QA_SCREENSHOTS||'ui-screenshots/python-judge';
fs.mkdirSync(artifacts,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
try{
 for(const width of [360,390,768,1280,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900}});
  await approvedStudent(ctx,{academic_year:1},false,true,true);
  const page=await ctx.newPage();
  await page.goto(base+'/admin/learning.html',{waitUntil:'domcontentloaded'});
  const panel=page.locator('.learn-python-summary');
  await panel.locator('.learn-stat').first().waitFor({timeout:20000});
  assert.match(await panel.innerText(),/Python 자동 채점.*연습용/s);
  assert.match(await panel.innerText(),/75%/);
  for(const label of ['자기 해결','힌트 활용 해결','정답 참고 해결','참고 여부 미확인'])assert.match(await panel.innerText(),new RegExp(label));
  assert.match(await panel.innerText(),/기존 자가평가 1회/);
  assert.match(await panel.innerText(),/실행 오류 1회/);
  const bounds=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(bounds.scroll<=bounds.width+2,JSON.stringify(bounds));
  await panel.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(artifacts,'admin-'+width+'.png')});
  const python=page.locator('.lv-subject').filter({hasText:'Python'});
  await python.locator('button').click();
  await page.locator('.lv-answer-panel').getByText(/Python 자동 채점 \(연습용\)/).waitFor();
  assert.match(await page.locator('.lv-answer-panel').innerText(),/정답 · 5\/5/);
  await ctx.close();console.log('PASS admin',width);
 }
 const ctx=await browser.newContext();await approvedStudent(ctx,{academic_year:1},false,false,false);
 const page=await ctx.newPage();await page.goto(base+'/admin/learning.html',{waitUntil:'domcontentloaded'});
 await page.locator('#admin-denied').waitFor({timeout:20000});
 assert.equal(await page.locator('.learn-python-summary').count(),0);
 console.log('PASS student cannot access admin view');await ctx.close();
}finally{await browser.close();}
