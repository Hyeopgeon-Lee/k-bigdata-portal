// With JAVA_WASM_REAL=1 this exercises the pinned compiler, linker and WASI runtime.
// Without it the compiler is explicitly stubbed; the actual execution Worker and
// real WASI host run small fixture modules to validate UI, persistence and limits.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
const real=process.env.JAVA_WASM_REAL==='1',base=process.env.QA_ORIGIN||'http://127.0.0.1:8765';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const screenshots=process.env.QA_SCREENSHOTS||'ui-screenshots/java-wasm';fs.mkdirSync(screenshots,{recursive:true});
const correct='public class Main {public static void main(String[] args){System.out.println("Hello World");}}';
async function setup(width,stub=!real){
 const context=await browser.newContext({viewport:{width,height:900}});
 await approvedStudent(context);
 if(stub)await context.route('**/js/java-wasm-compiler-worker.mjs*',r=>r.fulfill({contentType:'text/javascript',body:`
 import {outputWasm} from '../tests/fixtures/c-wasi-fixture.mjs';
 self.onmessage=async({data:{id,source}})=>{
  postMessage({id,phase:'compiling'});
  if(source.includes("bad syntax"))return postMessage({id,status:'syntax',message:'fixture compiler error'});
  const module=await WebAssembly.compile(outputWasm(source.includes('13000')?'a'.repeat(13000):source.includes('Hello World')?'Hello World\\n':'wrong\\n',source.includes('while')));
  postMessage({id,status:'ready',module});
 };
 `}));
 const page=await context.newPage();page.on('pageerror',e=>console.error(e));
 await page.goto(base+'/coding.html?id=JAVA-001',{waitUntil:'domcontentloaded'});
 await page.locator('#java-run').waitFor({timeout:20000});await page.waitForFunction(()=>!!window.portalVerifiedUserId);
 await page.waitForFunction(()=>!document.querySelector('#java-run').disabled);
 return {context,page};
}
async function enter(page,code){
 await page.waitForFunction(()=>document.querySelector('.cm-content')||document.querySelector('.coding-notice')?.textContent.includes('기본 입력창'),null,{timeout:30000});
 if(await page.locator('.cm-content').isVisible())await page.locator('.cm-content').fill(code);else await page.locator('#coding-editor').fill(code);
 await page.waitForFunction(text=>document.querySelector('#coding-editor').value.replace(/\n$/,'')===text,code);
}
async function grade(page,code,status,save=true){
 await enter(page,code);await page.locator('#java-run').click();
 await page.waitForFunction(()=>!!document.querySelector('#java-status').dataset.result,null,{timeout:150000});
 assert.equal(await page.locator('#java-status').getAttribute('data-result'),status,await page.locator('#java-judge').innerText());
 if(save)await page.waitForFunction(()=>document.querySelector('#java-save-status').textContent.includes('서버에 저장되었습니다.'),null,{timeout:15000});
}
const rows=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('__qa_supabase_storage_v2')||'{}').learning_attempts||[]);
try{
 for(const width of (real?[390,1280]:[360,390,768,1280,1440])){
  const {context,page}=await setup(width);
  assert.equal(await page.locator('#python-judge').isHidden(),true);assert.equal(await page.locator('#c-judge').isHidden(),true);
  await page.locator('#coding-hint-button').click();await page.locator('#coding-answer-button').click();
  await page.locator('#coding-answer').waitFor();assert.equal((await rows(page)).length,0);
  assert.equal(await page.locator('#coding-review-slot').isHidden(),true);
  await page.locator('#coding-answer-button').click();
  await grade(page,correct,'correct');
  const attempts=await rows(page);assert.equal(attempts.length,1);assert.equal(attempts[0].metadata.solve_type,'solution');assert.equal(attempts[0].metadata.assessment,'browser_java');assert.equal(attempts[0].answer_text,correct);
  assert.ok(await page.evaluate(code=>![...Object.entries(localStorage).filter(([k])=>k!=='__qa_supabase_storage_v2'),...Object.entries(sessionStorage)].some(([k,v])=>v.includes(code)||/coding:draft:v1:JAVA-001|coding-attempt-JAVA-001/.test(k)),correct));
  const metrics=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,button:document.querySelector('#java-run').getBoundingClientRect().toJSON(),panel:document.querySelector('#java-judge').getBoundingClientRect().toJSON()}));
  assert.ok(metrics.scroll<=metrics.width+2,JSON.stringify(metrics));assert.ok(metrics.button.height>=44&&metrics.button.right<=metrics.panel.right+1,JSON.stringify(metrics));
  await page.locator('#java-judge').scrollIntoViewIfNeeded();await page.screenshot({path:screenshots+'/'+width+'.png'});
  if(width===390){
   await grade(page,'public class Main {public static void main(String[] args){System.out.println("wrong");}}','incorrect');
   await grade(page,'bad syntax','syntax');
   await grade(page,'public class Main {public static void main(String[] args){while(true){}}}','timeout');
   await grade(page,'public class Main {public static void main(String[] args){for(int i=0;i<13000;i++)System.out.print("a");}}','output_limit');
   await enter(page,'public class Main {public static void main(String[] args){while(true){}}}');await page.locator('#java-run').click();await page.locator('#java-cancel').waitFor();await page.locator('#java-cancel').click();await page.waitForFunction(()=>document.querySelector('#java-status').textContent.includes('취소'));
   assert.equal((await rows(page)).length,5);
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#java-run').waitFor();await page.waitForFunction(()=>document.querySelector('#java-help-status').textContent.includes('정답 열람 이력'));
   await page.locator('button[data-view="progress"]').click();
   const summary=page.locator('.cd-card').filter({has:page.getByRole('heading',{name:'Java 풀이 유형',exact:true})});
   await summary.waitFor({timeout:20000});assert.equal(await summary.getByText('1회',{exact:true}).count(),1);
   await page.goto(base+'/my-learning.html',{waitUntil:'domcontentloaded'});
   const personal=page.locator('.learn-java-summary');await personal.waitFor({timeout:20000});
   assert.equal(await personal.getByText('1회',{exact:true}).count(),1);
   assert.match(await page.locator('#learn-recent').innerText(),/Java 자동 채점/);
  }
  await context.close();console.log('PASS',real?'real compiler':'fixture compiler / real WASI Worker',width);
 }
 if(real){
  const {context,page}=await setup(390,false);
  // 3.5s network delay is explicitly preparation, not a student's runtime timeout.
  await context.route('**/js/java-wasm-execution-worker.mjs*',async route=>{
   await new Promise(resolve=>setTimeout(resolve,3500));await route.continue();
  });
  await page.goto(base+'/coding.html?id=JAVA-008',{waitUntil:'domcontentloaded'});
  await page.locator('#java-run').waitFor({timeout:20000});
  const scanner='import java.util.Scanner; public class Main { public static void main(String[] args) { Scanner s=new Scanner(System.in); System.out.printf("%.2f%n",s.nextDouble()); }}';
  await grade(page,scanner,'correct');
  assert.match(await page.locator('#java-status').innerText(),/3\/3/);
  await context.close();console.log('PASS Scanner, %n, HALF_UP and slow execution Worker initialization');
  // Real student code from a normal IDE: public class is not Main, and the
  // exact submitted text (including the class name) must be saved unchanged.
  for(const width of [390,1280]){
   const {context,page}=await setup(width,false);
   await page.goto(base+'/coding.html?id=JAVA-022',{waitUntil:'domcontentloaded'});
   await page.locator('#java-run').waitFor({timeout:20000});
   await page.waitForFunction(()=>!document.querySelector('#java-run').disabled);
   const code15=`import java.util.Scanner;
public class Code15 {
    public static void main(String[] args) {
        Scanner s = new Scanner(System.in);
        int a = s.nextInt();
        if(a > 0) System.out.println("POSITIVE");
        else if(a == 0) System.out.println("ZERO");
        else System.out.println("NEGATIVE");
        s.close();
    }
}`;
   await grade(page,code15,'correct');
   assert.match(await page.locator('#java-status').innerText(),/3\/3/);
   assert.equal((await rows(page)).at(-1).answer_text,code15);
   await page.locator('#java-judge').scrollIntoViewIfNeeded();await page.screenshot({path:screenshots+'/entry-'+width+'.png'});
   if(width===390){
    await grade(page,'class NoMain {}','syntax');
    assert.match(await page.locator('#java-judge').innerText(),/실행할 클래스를 찾지 못했습니다/);
   }
   await context.close();console.log('PASS real Code15 class and original submission',width);
  }
 }
 if(!real){
  const {context,page}=await setup(390,false);
  await context.route('**/assets/java-wasm/**',r=>r.abort());
  await grade(page,correct,'engine_error',false);assert.equal((await rows(page)).length,0);await context.close();console.log('PASS missing compiler assets: no attempt');
 }
}finally{await browser.close();}
