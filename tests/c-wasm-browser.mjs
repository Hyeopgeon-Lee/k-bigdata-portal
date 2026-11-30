// With C_WASM_REAL=1 this exercises the pinned compiler, linker and WASI runtime.
// Without it the compiler is explicitly stubbed; the actual execution Worker and
// real WASI host run small fixture modules to validate UI, persistence and limits.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
const real=process.env.C_WASM_REAL==='1',base=process.env.QA_ORIGIN||'http://127.0.0.1:8765';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const screenshots=process.env.QA_SCREENSHOTS||'ui-screenshots/c-wasm';fs.mkdirSync(screenshots,{recursive:true});
const correct='#include <stdio.h>\nint main(void){puts("Hello World");return 0;}';
async function setup(width,stub=!real){
 const context=await browser.newContext({viewport:{width,height:900}});
 await approvedStudent(context);
 if(stub)await context.route('**/js/c-wasm-compiler-worker.mjs*',r=>r.fulfill({contentType:'text/javascript',body:`
 import {outputWasm} from '../tests/fixtures/c-wasi-fixture.mjs';
 self.onmessage=async({data:{id,source}})=>{
  postMessage({id,phase:'compiling'});
  if(source.includes("bad syntax"))return postMessage({id,status:'syntax',message:'fixture compiler error'});
  const module=await WebAssembly.compile(outputWasm(source.includes('13000')?'a'.repeat(13000):source.includes('Hello World')?'Hello World\\n':'wrong\\n',source.includes('while')));
  postMessage({id,status:'ready',module});
 };
 `}));
 const page=await context.newPage();page.on('pageerror',e=>console.error(e));
 await page.goto(base+'/coding.html?id=C-002',{waitUntil:'domcontentloaded'});
 await page.locator('#c-run').waitFor({timeout:20000});await page.waitForFunction(()=>!!window.portalVerifiedUserId);
 await page.waitForFunction(()=>!document.querySelector('#c-run').disabled);
 return {context,page};
}
async function enter(page,code){
 await page.waitForFunction(()=>document.querySelector('.cm-content')||document.querySelector('.coding-notice')?.textContent.includes('기본 입력창'),null,{timeout:30000});
 if(await page.locator('.cm-content').isVisible())await page.locator('.cm-content').fill(code);else await page.locator('#coding-editor').fill(code);
 await page.waitForFunction(text=>document.querySelector('#coding-editor').value.replace(/\n$/,'')===text,code);
}
async function grade(page,code,status,save=true){
 await enter(page,code);await page.locator('#c-run').click();
 await page.waitForFunction(()=>!!document.querySelector('#c-status').dataset.result,null,{timeout:150000});
 assert.equal(await page.locator('#c-status').getAttribute('data-result'),status,await page.locator('#c-judge').innerText());
 if(save)await page.waitForFunction(()=>document.querySelector('#c-save-status').textContent.includes('서버에 저장되었습니다.'),null,{timeout:15000});
}
const rows=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('__qa_supabase_storage_v2')||'{}').learning_attempts||[]);
try{
 for(const width of [360,390,768,1280,1440]){
  const {context,page}=await setup(width);
  assert.equal(await page.locator('#python-judge').isHidden(),true);
  await page.locator('#coding-hint-button').click();await page.locator('#coding-answer-button').click();
  await page.locator('#coding-answer').waitFor();assert.equal((await rows(page)).length,0);
  assert.equal(await page.locator('#coding-review-slot').isHidden(),true);
  await page.locator('#coding-answer-button').click();
  await grade(page,correct,'correct');
  const attempts=await rows(page);assert.equal(attempts.length,1);assert.equal(attempts[0].metadata.solve_type,'solution');assert.equal(attempts[0].metadata.assessment,'browser_c');assert.equal(attempts[0].answer_text,correct);
  assert.ok(await page.evaluate(code=>![...Object.entries(localStorage).filter(([k])=>k!=='__qa_supabase_storage_v2'),...Object.entries(sessionStorage)].some(([k,v])=>v.includes(code)||/coding:draft:v1:C-002|coding-attempt-C-002/.test(k)),correct));
  const metrics=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,button:document.querySelector('#c-run').getBoundingClientRect().toJSON(),panel:document.querySelector('#c-judge').getBoundingClientRect().toJSON()}));
  assert.ok(metrics.scroll<=metrics.width+2,JSON.stringify(metrics));assert.ok(metrics.button.height>=44&&metrics.button.right<=metrics.panel.right+1,JSON.stringify(metrics));
  await page.locator('#c-judge').scrollIntoViewIfNeeded();await page.screenshot({path:screenshots+'/'+width+'.png'});
  if(width===390){
   await grade(page,'#include <stdio.h>\nint main(){puts("wrong");}','incorrect');
   await grade(page,'bad syntax','syntax');
   await grade(page,'int main(){while(1){}}','timeout');
   await grade(page,'#include <stdio.h>\nint main(){for(int i=0;i<13000;i++)putchar(65);}','output_limit');
   await enter(page,'int main(){while(1){}}');await page.locator('#c-run').click();await page.locator('#c-cancel').waitFor();await page.locator('#c-cancel').click();await page.waitForFunction(()=>document.querySelector('#c-status').textContent.includes('취소'));
   assert.equal((await rows(page)).length,5);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#c-run').waitFor();await page.waitForFunction(()=>document.querySelector('#c-help-status').textContent.includes('정답 열람 이력'));
   await page.locator('button[data-view="progress"]').click();
   const summary=page.locator('.cd-card').filter({has:page.getByRole('heading',{name:'C언어 풀이 유형',exact:true})});
   await summary.waitFor({timeout:20000});assert.equal(await summary.getByText('1회',{exact:true}).count(),1);
   await page.goto(base+'/my-learning.html',{waitUntil:'domcontentloaded'});
   const personal=page.locator('.learn-c-summary');await personal.waitFor({timeout:20000});
   assert.equal(await personal.getByText('1회',{exact:true}).count(),1);
   assert.match(await page.locator('#learn-recent').innerText(),/C언어 자동 채점/);
  }
  await context.close();console.log('PASS',real?'real compiler':'fixture compiler / real WASI Worker',width);
 }
 if(!real){
  const {context,page}=await setup(390,false);
  await context.route('**/assets/c-wasm/**',r=>r.abort());
  await grade(page,correct,'engine_error',false);assert.equal((await rows(page)).length,0);await context.close();console.log('PASS missing compiler assets: no attempt');
 }
}finally{await browser.close();}
