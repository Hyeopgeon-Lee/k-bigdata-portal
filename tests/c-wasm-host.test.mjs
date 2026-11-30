import assert from 'node:assert/strict';
import {test} from 'node:test';
import {executeC,parseSysroot} from '../js/c-wasm-core.mjs';
import {outputWasm} from './fixtures/c-wasi-fixture.mjs';
import {normalizeCOutput} from '../data/coding-c-tests.js';
test('real WASI host captures UTF-8 stdout, limits byte count, and starts fresh instances',async()=>{
 const mod=await WebAssembly.compile(outputWasm('안녕하세요\n'));
 for(let i=0;i<2;i++)assert.deepEqual(await executeC(mod,''),{status:'ok',output:'안녕하세요\n',message:''});
 assert.equal((await executeC(await WebAssembly.compile(outputWasm('a'.repeat(13000))), '')).status,'output_limit');
 assert.equal(normalizeCOutput('a\r\n'),'a');assert.notEqual(normalizeCOutput('a\n\n'),'a');
});
test('sysroot rejects traversal and accepts ordinary GNU tar files',()=>{
 function tar(name){
  const bytes=new Uint8Array(1536),enc=new TextEncoder();bytes.set(enc.encode(name));bytes.set(enc.encode('00000000001\0'),124);bytes[156]=48;bytes[512]=97;return bytes;
 }
 assert.deepEqual(parseSysroot(tar('include/test.h')).map(([name,bytes])=>[name,...bytes]),[['include/test.h',97]]);
 assert.throws(()=>parseSysroot(tar('../escape')),/INVALID_TAR_ENTRY/);
});

test('upstream PAX extended paths are resolved while traversal is rejected',()=>{
 const enc=new TextEncoder();
 function entry(name,type,data){const bytes=new Uint8Array(512+Math.ceil(data.length/512)*512);bytes.set(enc.encode(name));bytes.set(enc.encode(data.length.toString(8).padStart(11,'0')+'\0'),124);bytes[156]=type;bytes.set(data,512);return bytes;}
 function record(path){const field=' path='+path+'\n';let n=field.length+1;while(String(n).length+field.length!==n)n=String(n).length+field.length;return enc.encode(String(n)+field);}
 function archive(path){const a=entry('PaxHeader/file',120,record(path)),b=entry('truncated',48,enc.encode('x'));const result=new Uint8Array(a.length+b.length+512);result.set(a);result.set(b,a.length);return result;}
 const name='include/'+'a'.repeat(120)+'.h';
 assert.equal(parseSysroot(archive(name))[0][0],name);
 assert.throws(()=>parseSysroot(archive('../private')),/INVALID_TAR_ENTRY/);
});
