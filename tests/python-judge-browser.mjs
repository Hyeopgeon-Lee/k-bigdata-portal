import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
const base=process.env.QA_ORIGIN||'http://127.0.0.1:8765';
const artifacts=process.env.QA_SCREENSHOTS||'ui-screenshots/python-judge';
fs.mkdirSync(artifacts,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const runtime=path.dirname(import.meta.resolve('pyodide').replace(/^file:\/\//,''));
const widths=[360,390,768,1280,1440],failures=[];
const solution='a = int(input())\nb = int(input())\nprint(a+b)';
async function setup(width){
 const context=await browser.newContext({viewport:{width,height:900}});
 await approvedStudent(context);
 await context.route('https://cdn.jsdelivr.net/pyodide/v314.0.8/full/**',async route=>{
  const file=path.join(runtime,new URL(route.request().url()).pathname.split('/').at(-1));
  if(!fs.existsSync(file))return route.abort();
  await route.fulfill({body:fs.readFileSync(file),contentType:{'.mjs':'text/javascript','.js':'text/javascript','.wasm':'application/wasm','.json':'application/json'}[path.extname(file)]||'application/octet-stream',headers:{'Access-Control-Allow-Origin':'*','Cross-Origin-Resource-Policy':'cross-origin'}});
 });
 const page=await context.newPage();page.on('pageerror',e=>failures.push(e.message));
 await page.goto(base+'/coding.html?id=PY-001',{waitUntil:'domcontentloaded'});
 await page.locator('#python-run').waitFor({timeout:20000});
 await page.waitForFunction(()=>!!window.portalVerifiedUserId);
 return {context,page};
}
async function enter(page,code){
 await page.waitForFunction(()=>document.querySelector('.cm-content')||document.querySelector('.coding-notice')?.textContent.includes('기본 입력창'),null,{timeout:30000});
 if(await page.locator('.cm-content').isVisible()){const editor=page.locator('.cm-content');await editor.fill('');await editor.fill(code);}
 else await page.locator('#coding-editor').fill(code);
 await page.waitForFunction(text=>document.querySelector('#coding-editor').value.replace(/\n$/, '')===text,code);
}
async function grade(page,code,status,{save=true}={}){
 await enter(page,code);await page.locator('#python-run').click();
 await page.waitForFunction(()=>!!document.querySelector('#python-status').dataset.result,null,{timeout:60000});
 assert.equal(await page.locator('#python-status').getAttribute('data-result'),status,(await page.locator('#python-judge').innerText()).slice(0,1500));
 console.log('grade',status);
 if(save)await page.waitForFunction(()=>document.querySelector('#python-save-status').textContent.includes('서버에 저장되었습니다.'),null,{timeout:15000});
}
try{
 for(const width of widths){
  const {context,page}=await setup(width);
  assert.equal(await page.locator('#coding-review-slot').isVisible(),false);
  await page.locator('#coding-hint-button').click();
  await page.locator('#coding-answer-button').click();
  await page.locator('#coding-answer').waitFor({state:'visible'});
  assert.equal(await page.locator('#coding-answer').isVisible(),true);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('__qa_supabase_storage_v2')||'{}').learning_attempts?.length||0),0,'view-only must not count as a submission');
  assert.equal(await page.locator('#coding-review-slot').isVisible(),false);
  await page.locator('#coding-answer-button').click();
  await grade(page,solution,'correct');
  const metrics=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth,button:document.querySelector('#python-run').getBoundingClientRect().toJSON(),panel:document.querySelector('#python-judge').getBoundingClientRect().toJSON()}));
  assert.ok(metrics.scroll<=metrics.viewport+2,JSON.stringify(metrics));
  assert.ok(metrics.button.height>=44,JSON.stringify(metrics));
  assert.ok(metrics.button.left>=metrics.panel.left&&metrics.button.right<=metrics.panel.right+1,JSON.stringify(metrics));
  await page.locator('#python-judge').scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(artifacts,width+'.png')});
  fs.writeFileSync(path.join(artifacts,width+'.json'),JSON.stringify(metrics));
  const check=await page.evaluate(()=>({store:Object.entries(localStorage).filter(([key])=>key!=='__qa_supabase_storage_v2'),session:Object.entries(sessionStorage),rows:JSON.parse(localStorage.getItem('__qa_supabase_storage_v2')||'{}').learning_attempts||[]}));
  const rows=check.rows.filter(row=>row.question_id==='PY-001');assert.equal(rows.length,1);assert.equal(rows[0].grading_method,'automatic');assert.equal(rows[0].answer_text,solution);assert.equal(rows[0].used_hint,true);assert.equal(rows[0].metadata.used_solution,true);
  assert.equal(rows[0].metadata.passed_cases,5);assert.equal(rows[0].metadata.solve_type,'solution');assert.match(await page.locator('#python-save-status').innerText(),/정답 참고 해결/);
  assert.ok(![...check.store,...check.session].some(([k,v])=>/coding-(draft|attempt|review)-PY-/.test(k)||v.includes(solution)||v.includes(rows[0].client_attempt_id)),'Python answer or attempt persisted in browser');
  if(width===390){
   // Closed and re-opened question must preserve account history, including the correct type on a fresh page.
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#python-run').waitFor();
   await page.waitForFunction(()=>document.querySelector('#python-help-status').textContent.includes('정답 열람 이력'));
   await grade(page,solution,'correct');assert.match(await page.locator('#python-save-status').innerText(),/정답 참고 해결/);
   await grade(page,'print(7)','incorrect');
   await grade(page,'if :','syntax');
   await grade(page,'1/0','runtime');
   await grade(page,'while True: pass','timeout');
   await grade(page,'print("a"*13000)','output_limit');
   await grade(page,'import js','condition');
   await enter(page,'while True: pass');await page.locator('#python-run').click();await page.locator('#python-cancel').waitFor();await page.locator('#python-cancel').click();await page.waitForFunction(()=>document.querySelector('#python-status').textContent.includes('취소'));
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#python-run').waitFor();await page.waitForFunction(()=>document.querySelector('#coding-editor').value==='import js');
   // Simulate lost network response: one in-memory retry uses the identical idempotency key.
   await page.evaluate(()=>{const db=window.portalSupabaseClient,from=db.from.bind(db);window.__qaOriginalFrom=from;window.__qaIds=[];let blocked=true;db.from=(table)=>{const req=from(table);if(table==='learning_attempts'){const upsert=req.upsert.bind(req);req.upsert=(rows,options)=>{if(rows[0]?.metadata?.assessment==='browser_python'){window.__qaIds.push(rows[0].client_attempt_id);if(blocked){blocked=false;return Promise.resolve({error:{code:'NETWORK'}});}}return upsert(rows,options);};}return req;};});
   await grade(page,solution,'correct',{save:false});await page.locator('#python-retry-save').waitFor();await page.locator('#python-retry-save').click();await page.waitForFunction(()=>document.querySelector('#python-save-status').textContent.includes('서버에 저장되었습니다.'));
   assert.equal(await page.evaluate(()=>new Set(window.__qaIds).size),1);
   for(const id of ['JAVA-001','LINUX-002']){
    await page.goto(base+'/coding.html?id='+id,{waitUntil:'domcontentloaded'});await page.locator('#coding-id').filter({hasText:id}).waitFor();assert.equal(await page.locator('#python-judge').isHidden(),true);await page.locator('#coding-answer-button').click();assert.equal(await page.locator('#coding-review-slot').isVisible(),id.startsWith('LINUX-'));
    assert.equal(await page.locator('#java-judge').isVisible(),id.startsWith('JAVA-'));
   }
  }
  console.log('PASS viewport',width,JSON.stringify(metrics));await context.close();
 }
 for(const [type,openHint] of [['independent',false],['hint',true]]){
  const {context,page}=await setup(390);
  if(openHint){await page.locator('#coding-hint-button').click();await page.locator('#coding-hint').waitFor({state:'visible'});}
  await grade(page,solution,'correct');
  const row=await page.evaluate(()=>JSON.parse(localStorage.getItem('__qa_supabase_storage_v2')).learning_attempts.at(-1));
  assert.equal(row.metadata.solve_type,type);
  await context.close();console.log('PASS classification',type);
 }
 assert.deepEqual(failures,[]);
 console.log('Python browser QA passed.');
}finally{await browser.close();}
