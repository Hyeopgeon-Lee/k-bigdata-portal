import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import {sqlProblems} from '../data/coding-sql-foundations.js';
const base=process.env.QA_ORIGIN||'http://127.0.0.1:8765';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const screenshots=process.env.QA_SCREENSHOTS||'ui-screenshots/sql';fs.mkdirSync(screenshots,{recursive:true});
const rows=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('__qa_supabase_storage_v2')||'{}').learning_attempts||[]);
async function enter(page,code){
 if(await page.locator('.cm-content').isVisible())await page.locator('.cm-content').fill(code);
 else await page.locator('#coding-editor').fill(code);
 await page.waitForFunction(text=>document.querySelector('#coding-editor').value.trim()===text.trim(),code);
}
async function grade(page,code,status,save=true){
 await enter(page,code);await page.locator('#sql-run').click();
 await page.waitForFunction(()=>!!document.querySelector('#sql-status').dataset.result,null,{timeout:40000});
 assert.equal(await page.locator('#sql-status').getAttribute('data-result'),status,await page.locator('#sql-judge').innerText());
 if(save)await page.waitForFunction(()=>document.querySelector('#sql-save-status').textContent.includes('서버에 저장되었습니다.'),null,{timeout:15000});
}
try{
 for(const width of [360,390,768,1280,1440]){
  const context=await browser.newContext({viewport:{width,height:850}});
  await approvedStudent(context);
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+'/coding.html?id=SQL-041',{waitUntil:'domcontentloaded'});
  await page.locator('#sql-run').waitFor({timeout:20000});
  await page.waitForFunction(()=>!!window.portalVerifiedUserId&&!document.querySelector('#sql-run').disabled);
  assert.equal(await page.locator('#java-judge').isHidden(),true);
  assert.equal(await page.locator('#python-judge').isHidden(),true);
  assert.equal(await page.locator('#coding-answer').isHidden(),true);
  await page.locator('#coding-hint-button').click();await page.locator('#coding-answer-button').click();
  await page.locator('#coding-answer').waitFor();assert.equal((await rows(page)).length,0);
  await page.locator('#coding-answer-button').click();
  const correct=sqlProblems[40].code;
  await grade(page,correct,'correct');
  const attempts=await rows(page);
  assert.equal(attempts.length,1);assert.equal(attempts[0].metadata.solve_type,'solution');
  assert.equal(attempts[0].metadata.assessment,'browser_sql');assert.equal(attempts[0].answer_text,correct);
  assert.ok(await page.evaluate(code=>![...Object.entries(localStorage).filter(([k])=>k!=='__qa_supabase_storage_v2'),...Object.entries(sessionStorage)].some(([k,v])=>v.includes(code)||/coding:draft:v1:SQL-041|coding-attempt-SQL-041/.test(k)),correct));
  const metrics=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,button:document.querySelector('#sql-run').getBoundingClientRect().toJSON(),panel:document.querySelector('#sql-judge').getBoundingClientRect().toJSON(),style:Object.fromEntries(['#coding-title','#coding-statement','#sql-run','#sql-judge'].map(s=>{const c=getComputedStyle(document.querySelector(s));return [s.replace('sql','java'),Object.fromEntries(['fontFamily','fontSize','fontWeight','lineHeight','color','backgroundColor','borderRadius','padding','gap'].map(k=>[k,c[k]]))]}))}));
  assert.ok(metrics.scroll<=metrics.width+2,JSON.stringify(metrics));assert.ok(metrics.button.height>=44&&metrics.button.right<=metrics.panel.right+1,JSON.stringify(metrics));
  const baseline=screenshots+'/baseline-'+width+'.json';
  if(fs.existsSync(baseline))assert.deepEqual(metrics.style,JSON.parse(fs.readFileSync(baseline,'utf8')));
  fs.writeFileSync(screenshots+'/target-'+width+'.json',JSON.stringify(metrics));
  await page.locator('#sql-judge').scrollIntoViewIfNeeded();await page.screenshot({path:screenshots+'/target-'+width+'.png',fullPage:true});
  if(width===390){
   await grade(page,'INSERT INTO student(id,name) VALUES(99,\'wrong\');','incorrect');
   await grade(page,'INSERT INTO student VALUES(','syntax');
   await grade(page,'SELECT 1','condition');
   await page.goto(base+'/coding.html?id=SQL-001',{waitUntil:'domcontentloaded'});await page.locator('#sql-run').waitFor();
   await grade(page,'SELECT * FROM student','correct');
   await grade(page,'SELECT * FROM student WHERE id=0','incorrect');
   await grade(page,'SELECT (WITH RECURSIVE t(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM t) SELECT sum(n) FROM t)','timeout');
   assert.equal((await rows(page)).length,7);
   await page.locator('button[data-view="progress"]').click();
   const summary=page.locator('.cd-card').filter({has:page.getByRole('heading',{name:'SQL 풀이 유형',exact:true})});
   await summary.waitFor({timeout:20000});assert.equal(await summary.getByText('1회',{exact:true}).count(),2);
   await page.goto(base+'/my-learning.html',{waitUntil:'domcontentloaded'});
   const personal=page.locator('.learn-sql-summary');await personal.waitFor({timeout:20000});assert.equal(await personal.getByText('1회',{exact:true}).count(),2);
   assert.match(await page.locator('#learn-recent').innerText(),/SQL 자동 채점/);
  }
  await page.goto(base+'/coding.html',{waitUntil:'domcontentloaded'});
  await page.locator('.qb-categories [data-category=sql]').waitFor({timeout:20000});
  await page.locator('.qb-categories [data-category=sql]').click();
  assert.equal(await page.locator('.qb-categories [data-category=sql]').innerText(),'SQL');
  assert.equal(await page.locator('.qb-list [role=status]').innerText(),'100문제');
  await page.locator('.qb-search input').fill('INSERT');
  assert.equal(await page.locator('.qb-list [role=status]').innerText(),'20문제');
  await page.locator('.qb-search input').fill('');
  assert.equal(await page.locator('#coding-heading').innerText(),'기초 코딩 450제');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
  await page.screenshot({path:screenshots+'/list-'+width+'.png',fullPage:true});
  assert.deepEqual(errors,[]);
  await context.close();console.log('PASS real SQL WASM, save, help, layout',width);
 }
}finally{await browser.close();}
