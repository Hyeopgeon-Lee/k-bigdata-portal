import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright';
const base=process.env.QA_ORIGIN||'http://127.0.0.1:8765';
const runtime=path.dirname(import.meta.resolve('pyodide').replace(/^file:\/\//,''));
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
try{
 const ctx=await browser.newContext();let network=0;
 await ctx.route('**/qa-private-sentinel',r=>{network++;return r.fulfill({body:'private'});});
 await ctx.route('https://cdn.jsdelivr.net/pyodide/v314.0.8/full/**',async route=>{
  const file=path.join(runtime,new URL(route.request().url()).pathname.split('/').at(-1));
  if(!fs.existsSync(file))return route.abort();
  await route.fulfill({body:fs.readFileSync(file),contentType:{'.mjs':'text/javascript','.js':'text/javascript','.wasm':'application/wasm','.json':'application/json'}[path.extname(file)]||'application/octet-stream',headers:{'Access-Control-Allow-Origin':'*','Cross-Origin-Resource-Policy':'cross-origin'}});
 });
 const page=await ctx.newPage();await page.goto(base+'/data/');
 const result=await page.evaluate(async(base)=>{
  const {createPythonRunner}=await import('/js/python-judge.mjs');
  const runner=createPythonRunner();
  const exercise={id:'PY-002',input:'입력 없음',output:'null\nstorage blocked\nno document'};
  // Deliberately bypass the pedagogical import allowlist to test the actual browser boundary.
  const code='import sys\nj = sys.modules["builtins"].__import__("js")\nprint(j.self.origin)\ntry:\n    j.indexedDB.open("qa")\n    print("storage accessible")\nexcept Exception:\n    print("storage blocked")\nprint("document accessible" if hasattr(j.self,"document") else "no document")\nj.fetch('+JSON.stringify(base+'/qa-private-sentinel')+')';
  const pending=runner.grade(exercise,code);
  const frame=document.querySelector('iframe[sandbox]'),isolated=frame?.getAttribute('sandbox')==='allow-scripts'&&frame.contentDocument===null;
  const verdict=await pending;return {isolated,verdict,frameRemoved:!document.querySelector('iframe[sandbox]')};
 },base);
 assert.equal(result.isolated,true);assert.equal(result.frameRemoved,true);assert.equal(result.verdict.status,'correct',JSON.stringify(result));
 assert.equal(network,0,'worker attempted access to portal network');
 console.log('PASS opaque origin, no parent DOM or IndexedDB access, portal request blocked, disposable worker');
}finally{await browser.close();}
