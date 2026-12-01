import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {codingProblems as samples} from '../data/coding-samples.js';
import {javaProblems} from '../data/coding-java-98.js';
import {javaTestCases,normalizeJavaOutput} from '../data/coding-java-tests.js';
import {loadJavaGcEngine,compileJavaGc} from '../js/java-wasm-core.mjs';
import {resolveJavaSubmission} from '../js/java-source-entry.mjs';
import {executeC} from '../js/c-wasm-core.mjs';
const all=[...samples.filter(p=>p.language==='java'),...javaProblems].sort((a,b)=>a.id.localeCompare(b.id));
assert.equal(all.length,100);assert.equal(new Set(all.map(p=>p.id)).size,100);
if(process.argv[2]==='--batch'){
 const read=n=>new Uint8Array(gunzipSync(readFileSync(new URL('../assets/java-wasm/v0.2.0-p1/'+n+'.gz',import.meta.url))));
 const libs={sdk:read('sdk.bin'),runtime:read('runtime.bin')},engine=await loadJavaGcEngine(read('compiler.wasm'));
 for(const q of all.slice(Number(process.argv[3]),Number(process.argv[3])+5)){
  const submission=resolveJavaSubmission(q.code);
  assert.ok(submission.ok,q.id+' '+submission.message);
  const r=await compileJavaGc(engine,submission.request,libs);
  assert.ok(r.success,q.id+' '+r.stderr);
  const mod=await WebAssembly.compile(r.wasm),cases=javaTestCases(q);
  for(const t of cases){
   const exec=await executeC(mod,t.stdin);
   assert.equal(exec.status,'ok',q.id+' '+exec.message);
   assert.equal(normalizeJavaOutput(exec.output),t.expected,q.id+' '+JSON.stringify(t.stdin));
  }
  console.log('PASS',q.id,cases.length);
 }
}else{
 let count=0;
 for(let i=0;i<all.length;i+=5){
  const r=spawnSync(process.execPath,[import.meta.filename,'--batch',String(i)],{encoding:'utf8',timeout:180000,maxBuffer:2*1024*1024});
  if(r.status!==0)throw Error(r.stderr||r.error||r.stdout);
  process.stdout.write(r.stdout);count+=r.stdout.split('\n').filter(x=>x.startsWith('PASS ')).length;
 }
 assert.equal(count,100);console.log('PASS 100 questions / '+all.reduce((n,q)=>n+javaTestCases(q).length,0)+' cases');
}
