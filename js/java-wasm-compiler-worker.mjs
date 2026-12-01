import {loadJavaGcEngine,compileJavaGc} from './java-wasm-core.mjs?v=20261201-java-entry-v1';
import {resolveJavaSubmission} from './java-source-entry.mjs?v=20261201-java-entry-v1';
const root=new URL('../assets/java-wasm/v0.2.0-p1/',import.meta.url);
let working=false;
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
async function asset(name,expected,id){
 const r=await fetch(new URL(name+'.gz',root),{credentials:'omit',redirect:'error'});
 if(!r.ok||!r.body)throw Error('Java 컴파일러 파일 로드 실패: '+name);
 const reader=r.body.pipeThrough(new DecompressionStream('gzip')).getReader(),chunks=[];
 let bytes=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>expected.bytes)throw Error('Java 자산 크기 초과');chunks.push(value);if(bytes===expected.bytes||bytes%(1024*1024)<value.length)postMessage({id,phase:'loading',file:name,bytes,total:expected.bytes});}}finally{await reader.cancel().catch(()=>{});}
 const raw=new Uint8Array(await new Blob(chunks).arrayBuffer());
 if(raw.length!==expected.bytes||hex(await crypto.subtle.digest('SHA-256',raw))!==expected.sha256)throw Error('Java 자산 무결성 검사 실패: '+name);
 return raw;
}
self.onmessage=async({data:{id,source}})=>{
 if(working)return;
 working=true;
 try{
  const submission=resolveJavaSubmission(source);
  if(!submission.ok){postMessage({id,status:'syntax',message:submission.message});return;}
  const manifest=await fetch(new URL('manifest.json',root),{credentials:'omit',redirect:'error'}).then(r=>{if(!r.ok)throw Error('Java manifest');return r.json()});
  const bytes=await asset('compiler.wasm',manifest['compiler.wasm'],id),sdk=await asset('sdk.bin',manifest['sdk.bin'],id),runtime=await asset('runtime.bin',manifest['runtime.bin'],id);
  const engine=await loadJavaGcEngine(bytes);
  postMessage({id,phase:'compiling'});
  const result=await compileJavaGc(engine,submission.request,{sdk,runtime});
  if(!result.success){postMessage({id,status:'syntax',message:result.stderr.slice(0,4000)});return;}
  const module=await WebAssembly.compile(result.wasm);
  postMessage({id,status:'ready',module});
 }catch(e){postMessage({id,status:'engine_error',message:String(e.message||e).slice(0,400)});}
};
