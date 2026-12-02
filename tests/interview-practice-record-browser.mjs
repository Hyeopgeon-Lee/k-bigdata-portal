import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {approvedStudent} from './fixtures/approved-student.mjs';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const base=process.env.PORTAL_BASE_URL||'http://127.0.0.1:8765';
const source=readFileSync(new URL('../js/interview-ui.js',import.meta.url),'utf8');
try {
 for(const role of ['student','alumni']){
  const context=await browser.newContext({viewport:{width:390,height:850}});
  await approvedStudent(context,role==='alumni'?{signup_type:'alumni',enrollment_status:'graduated'}:{},role==='alumni');
  await context.route('**/js/interview-ui.js?v=*',route=>route.fulfill({contentType:'application/javascript',body:
   'window.__practiceRequests=[];const originalRpc=window.portalSupabaseClient.rpc.bind(window.portalSupabaseClient);window.portalSupabaseClient.rpc=async (name,args)=>{if(name==="set_my_interview_practice"){window.__practiceRequests.push(args);return {data:true,error:null}}return originalRpc(name,args)};\n'+source}));
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/interview.html?id=DS-001',{waitUntil:'domcontentloaded'});
  const mark=page.locator('[data-action="toggle-practiced"]');
  await mark.waitFor({state:'visible'});
  await page.locator('.quiz-nav-jump').click();
  assert.equal(await page.locator('.question-answer > summary').evaluate(el=>document.activeElement===el),true);
  assert.equal(await page.locator('.question-answer').getAttribute('open'),null);
  await page.locator('.question-answer > summary').click();
  assert.equal(await page.evaluate(()=>window.__practiceRequests.length),0,'viewing model answer does not record completed practice');
  await mark.click();
  await page.waitForFunction(()=>document.querySelector('[data-action="toggle-practiced"]')?.getAttribute('aria-pressed')==='true');
  if(role==='student'){
   const calls=await page.evaluate(()=>window.__practiceRequests);
   assert.equal(calls.length,1);assert.equal(calls[0].p_question_id,'DS-001');assert.equal(calls[0].p_done,true);
   assert.match(calls[0].p_mark_id,/^[a-f0-9-]{36}$/i);
   await mark.click();
   await page.waitForFunction(()=>document.querySelector('[data-action="toggle-practiced"]')?.getAttribute('aria-pressed')==='false');
   const after=await page.evaluate(()=>window.__practiceRequests);
   assert.equal(after.length,2);assert.equal(after[1].p_mark_id,calls[0].p_mark_id);assert.equal(after[1].p_done,false);
  }else assert.equal(await page.evaluate(()=>window.__practiceRequests.length),0,'non-enrolled account does not write interview report records');
  assert.deepEqual(errors,[]);
  await context.close();console.log('PASS interview direct practice',role);
 }
 const context=await browser.newContext({viewport:{width:390,height:850}});
 await approvedStudent(context,{academic_year:2});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const card=page.locator('#items .question[data-question-id]');
 const answer=page.locator('.question-answer');
 await page.goto(base+'/interview.html?id=q14');
 await card.waitFor();
 assert.equal(await card.getAttribute('data-question-id'),'q14','legacy supplemental deep link remains valid');
 assert.match(await card.locator('h2').textContent(),/Queue와 Deque/);
 assert.ok(await card.locator('.quiz-badge').getByText('보충문항',{exact:true}).isVisible());
 await page.locator('.practice-progress [data-action="all"]').click();
 await page.waitForFunction(()=>document.querySelector('#list-status')?.textContent.includes('36문제 중'));
 await page.locator('#filter-panel > summary').click();
 assert.equal(await page.locator('#priority-filters [data-value="보충문항"]').getAttribute('aria-pressed'),'true');
 await page.locator('#priority-filters [data-value="필수"]').click();
 await page.locator('#filters [data-value="데이터베이스·SQL"]').click();
 assert.ok(await page.locator('#items .question').count()>0);
 for(const badge of await page.locator('#items .question .question-meta').allTextContents()){
  assert.match(badge,/데이터베이스·SQL/);
  assert.match(badge,/필수/);
 }
 await page.goBack();
 assert.equal(await page.locator('#filters [data-value="전체"]').getAttribute('aria-pressed'),'true');
 await page.goForward();
 assert.equal(await page.locator('#filters [data-value="데이터베이스·SQL"]').getAttribute('aria-pressed'),'true');
 await page.goto(base+'/interview.html?id=IV-PROJ-001');
 await card.waitFor();
 assert.equal(await answer.getAttribute('open'),null);
 await answer.locator('summary').first().click();
 assert.match(await answer.locator('h3').textContent(),/답변 구성/);
 await page.locator('.question-followup > summary').click();
 assert.ok(await page.locator('.question-followup li').first().isVisible());
 await page.goto(base+'/interview.html');
 await page.waitForFunction(()=>document.querySelector('#interview-stats')?.textContent.includes('150문제'));
 await page.locator('#random-ten').click();
 const ids=new Set();let essentials=0;
 for(let i=0;i<10;i++){
  await card.waitFor();
  const id=await card.getAttribute('data-question-id');
  assert.ok(!ids.has(id),'no duplicate in random session');ids.add(id);
  if(await card.locator('.quiz-badge').getByText('필수',{exact:true}).count())essentials++;
  assert.equal(await card.locator('.quiz-badge').getByText('보충문항',{exact:true}).count(),0);
  assert.equal(await answer.getAttribute('open'),null);
  await answer.locator('summary').first().click();
  await page.locator('.interview-bottom [data-action="next"]').click();
 }
 assert.equal(essentials,7);
 await page.locator('.practice-complete').waitFor();
 assert.deepEqual(errors,[]);
 await context.close();console.log('PASS interview priority filters, legacy links, history, project guidance, random 10 and answer disclosure');
}finally{await browser.close()}
