// Real toolchains, CacheStorage and server-side byte counts without HTTP cache.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createReadStream,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {chromium} from 'playwright';

const root=fileURLToPath(new URL('../',import.meta.url)),requests=[];
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(p==='/__wasm_cache_test.html'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});return res.end('<!doctype html><title>Toolchain cache QA</title>');}
 const file=path.resolve(root,'.'+p);
 if(!file.startsWith(root)){res.writeHead(403);return res.end();}
 try{
  const info=statSync(file);if(!info.isFile())throw Error();
  if(/^\/assets\/(c|java)-wasm\/[^/]+\/[^/]+\.gz$/.test(p))requests.push({path:p,bytes:info.size});
  const type=({'.mjs':'text/javascript','.js':'text/javascript','.gz':'application/gzip','.json':'application/json'})[path.extname(file)]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':type,'Content-Length':info.size,'Cache-Control':'no-store'});
  createReadStream(file).pipe(res);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
 const context=await browser.newContext(),url=`http://127.0.0.1:${server.address().port}/__wasm_cache_test.html`;
 let page=await context.newPage();await page.goto(url);
 const old='kbigdata-wasm-runtime:java:2020010101:0000000000000000',future='kbigdata-wasm-runtime:java:9999999999:0000000000000000';
 await page.evaluate(async names=>{for(const name of names)await caches.open(name);},[old,future,'unrelated-cache']);
 async function grade(lang,expectedBytes,expectedCount,label,{warm=false}={}){
  const start=requests.length;
  const result=await page.evaluate(async lang=>{
   const statuses=[];
   const mod=await import('/js/'+lang+'-judge.mjs');
   const runner=(lang==='c'?mod.createCRunner:mod.createJavaRunner)({onStatus:s=>statuses.push(s.stage||s.phase)});
   const q=lang==='c'?{id:'C-002',language:'c',input:'입력 없음',output:'Hello World'}:{id:'JAVA-001',language:'java'};
   const source=lang==='c'?'#include <stdio.h>\nint main(void){puts("Hello World");return 0;}':'public class CacheReview {public static void main(String[] args){System.out.println("Hello World");}}';
   return {result:await runner.grade(q,source),statuses};
  },lang);
  assert.equal(result.result.status,'correct',JSON.stringify(result.result));
  assert.equal(result.result.passed,result.result.total);
  const req=requests.slice(start),bytes=req.reduce((sum,r)=>sum+r.bytes,0);
  assert.equal(req.length,expectedCount,JSON.stringify(req));assert.equal(bytes,expectedBytes,JSON.stringify(req));
  if(warm)assert.ok(result.statuses.includes('cache_hit'),JSON.stringify(result.statuses));
  console.log('PASS',lang,label,req.length,'requests',bytes,'bytes',result.result.passed+'/'+result.result.total);
 }
 await grade('c',28273087,3,'first');
 await grade('java',19541992,3,'first');
 await grade('c',0,0,'same page');
 await grade('java',0,0,'same page',{warm:true});
 await page.reload();await grade('c',0,0,'reload',{warm:true});await grade('java',0,0,'reload',{warm:true});
 await page.close();page=await context.newPage();await page.goto(url);
 await grade('c',0,0,'new tab',{warm:true});await grade('java',0,0,'new tab',{warm:true});
 const storage=await page.evaluate(async()=>{
  const {toolchainCacheName}=await import('/js/wasm-toolchain-cache.mjs');
  const names=await caches.keys(),entries={};
  for(const lang of ['c','java'])entries[lang]=(await (await caches.open(toolchainCacheName(lang))).keys()).map(r=>new URL(r.url).pathname).sort();
  return {names,entries};
 });
 assert.ok(!storage.names.includes(old)&&storage.names.includes(future)&&storage.names.includes('unrelated-cache'));
 assert.deepEqual(storage.entries.c,['clang22-noeh','lld22-noeh','sysroot22.tar'].map(n=>'/assets/c-wasm/v0.1.0/'+n+'.gz'));
 assert.deepEqual(storage.entries.java,['compiler.wasm','runtime.bin','sdk.bin'].map(n=>'/assets/java-wasm/v0.2.0-p1/'+n+'.gz'));
 await page.evaluate(async()=>{
  const {toolchainCacheName}=await import('/js/wasm-toolchain-cache.mjs');
  await (await caches.open(toolchainCacheName('java'))).put('/assets/java-wasm/v0.2.0-p1/sdk.bin.gz',new Response(new Uint8Array([1,2,3])));
 });
 await grade('java',224888,1,'repair corrupt SDK',{warm:true});
 await grade('java',0,0,'repaired cache',{warm:true});
 await context.close();
 console.log('PASS no source/result in cache, old-version cleanup, cache-only repeat and repair');
}finally{
 await browser?.close();await new Promise(resolve=>server.close(resolve));
}
