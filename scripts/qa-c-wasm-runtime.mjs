import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {compileC,executeC,parseSysroot} from '../js/c-wasm-core.mjs';
import {questions} from './qa-c-wasm-cases.mjs';
import {cTestCases,normalizeCOutput} from '../data/coding-c-tests.js';
const asset=async name=>gunzipSync(await readFile(new URL('../assets/c-wasm/v0.1.0/'+name+'.gz',import.meta.url)));
const chain={clang:await WebAssembly.compile(await asset('clang22-noeh')),lld:await WebAssembly.compile(await asset('lld22-noeh')),files:parseSysroot(await asset('sysroot22.tar'))};
let cases=0;
for(const question of questions){
 const compiled=await compileC(chain,question.code);
 assert.equal(compiled.status,'ready',question.id+' '+compiled.message);
 for(const t of cTestCases(question)){
  const r=await executeC(compiled.module,t.stdin);assert.equal(r.status,'ok',question.id+' '+r.message);
  assert.equal(normalizeCOutput(r.output),normalizeCOutput(t.expected),question.id+' '+JSON.stringify(t));cases++;
 }
 console.log('PASS',question.id);
}
assert.equal(cases,297);
async function run(source,status,output){
 const compiled=await compileC(chain,source);
 if(status==='syntax'){assert.equal(compiled.status,status,compiled.message);return;}
 assert.equal(compiled.status,'ready',compiled.message);
 const r=await executeC(compiled.module,'');
 assert.equal(r.status,status,r.message);if(output!==undefined)assert.equal(r.output,output);
}
await run('int main( {','syntax');
await run('#include <iostream>\nint main(){}','syntax');
await run('#include <stdio.h>\nint main(){fprintf(stderr,"hidden"); puts("hello");}','ok','hello\n');
await run('int main(){return 7;}','runtime');
await run('#include <stdio.h>\nint main(){for(int i=0;i<14000;i++)putchar(65);}','output_limit');
await run('#include <stdio.h>\nint main(){return fopen("/private","w")?1:0;}','ok','');
console.log('PASS real wasm-clang-runtime C17: 100 questions / '+cases+' cases and failure/isolation checks');
