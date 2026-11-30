import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
const base=process.env.QA_ORIGIN||'http://127.0.0.1:8765';
const artifacts=process.env.QA_SCREENSHOTS||'ui-screenshots/python-judge';
fs.mkdirSync(artifacts,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const labels=['자기 해결','힌트 활용 해결','정답 참고 해결','참고 여부 미확인'];
async function check(page,panel,file){
 await panel.waitFor({timeout:20000});
 for(const label of labels)assert.match(await panel.innerText(),new RegExp(label));
 const bounds=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
 assert.ok(bounds.scroll<=bounds.width+2,JSON.stringify(bounds));
 await panel.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(artifacts,file)});
}
try{
 for(const width of [360,390,768,1280,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  await approvedStudent(context);
  await context.addInitScript(()=>{
   const key='__qa_supabase_storage_v2';
   if(localStorage.getItem(key))return;
   const learning_attempts=['independent','hint','solution','legacy'].map((kind,i)=>({id:'qa-'+i,client_attempt_id:'qa-'+i,user_id:'fixture',bank:'coding',question_id:'PY-00'+(i+1),result:'correct',grading_method:'automatic',submitted_at:new Date().toISOString(),answer_text:'print(7)',used_hint:kind==='hint',metadata:{assessment:'browser_python',help_tracking:kind==='legacy'?'legacy':'account_v1',solve_type:kind,used_solution:kind==='solution',judge_status:'correct',passed_cases:5,total_cases:5}}));
   localStorage.setItem(key,JSON.stringify({learning_attempts}));
  });
  const page=await context.newPage();
  await page.goto(base+'/coding.html?id=PY-001',{waitUntil:'domcontentloaded'});
  await page.locator('#python-run').waitFor({timeout:20000});
  await page.locator('button[data-view="progress"]').click();
  const panel=page.locator('.cd-card').filter({has:page.getByRole('heading',{name:'Python 풀이 유형',exact:true})});
  await check(page,panel,'student-coding-'+width+'.png');
  if(width===390){
   const detail=page.locator('details[data-answer-question="PY-001"]').first();
   await detail.locator('summary').click();
   await page.waitForFunction(()=>{const d=document.querySelector('details[data-answer-question="PY-001"] [data-correct-answer]');return d&&d.textContent!=='펼치면 조회됩니다.';},null,{timeout:15000});
   const db=await page.evaluate(()=>JSON.parse(localStorage.getItem('__qa_supabase_storage_v2')));
   assert.equal(db.pythonPracticeHelp['PY-001'].usedSolution,true);
   assert.equal(db.learning_attempts.length,4);
  }
  await page.goto(base+'/my-learning.html',{waitUntil:'domcontentloaded'});
  const summary=page.locator('.learn-python-summary');
  await check(page,summary,'student-learning-'+width+'.png');
  for(const label of labels)assert.match(await page.locator('#learn-recent').innerText(),new RegExp(label));
  assert.equal(await summary.getByText('1회',{exact:true}).count(),4);
  await context.close();console.log('PASS student dashboard and personal history',width);
 }
}finally{await browser.close();}
