import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {codingProblems as samples} from '../data/coding-samples.js';
import {cFoundationProblems} from '../data/coding-c-foundations.js';
import {cAdvancedProblems} from '../data/coding-c-advanced.js';
import {cTestCases,normalizeCOutput} from '../data/coding-c-tests.js';
export const questions=[...samples.filter(q=>q.language==='c'),...cFoundationProblems,...cAdvancedProblems].sort((a,b)=>a.id.localeCompare(b.id));
if(process.argv[1]===new URL(import.meta.url).pathname){
 const temp=mkdtempSync(join(tmpdir(),'c-wasm-qa-'));let cases=0,failures=[];
 try{
  assert.equal(questions.length,100);
  for(const q of questions){
   const src=join(temp,'main.c'),exe=join(temp,'main');writeFileSync(src,q.code);
   const cc=spawnSync('gcc',['-std=c17','-O0',src,'-o',exe],{encoding:'utf8',timeout:15000});
   if(cc.status!==0){failures.push(q.id+' '+cc.stderr);continue;}
   for(const t of cTestCases(q)){
    ++cases;const r=spawnSync(exe,[],{input:t.stdin,encoding:'utf8',timeout:3000});
    if(r.status!==0||normalizeCOutput(r.stdout)!==normalizeCOutput(t.expected))failures.push(q.id+' '+JSON.stringify(t)+' actual '+JSON.stringify(r.stdout));
   }
  }
  console.log('C17 100 questions; '+cases+' cases; '+failures.length+' failures');
  for(const f of failures)console.error(f);assert.equal(failures.length,0);
 }finally{rmSync(temp,{recursive:true,force:true});}
}
