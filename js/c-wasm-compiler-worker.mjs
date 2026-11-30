import {C_ASSET_NAMES,parseSysroot,compileC,executeC} from './c-wasm-core.mjs';
let toolchain;
async function asset(name,id){
 const url=new URL('../assets/c-wasm/v0.1.0/'+name+'.gz',import.meta.url);
 const response=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error'});
 if(!response.ok)throw Error('컴파일러 파일을 불러올 수 없습니다: '+name);
 const reader=response.body.getReader(),chunks=[];let bytes=0;
 const total=Number(response.headers.get('content-length'))||0;
 for(;;){const {done,value}=await reader.read();if(done)break;chunks.push(value);bytes+=value.byteLength;if(bytes>100*1024*1024)throw Error('컴파일러 파일 크기 초과');if(bytes===total||bytes%(512*1024)<value.byteLength)postMessage({id,phase:'loading',file:name,bytes,total});}
 const stream=new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 const decoded=[];let size=0;
 for(;;){const {done,value}=await stream.read();if(done)break;size+=value.byteLength;if(size>100*1024*1024)throw Error('컴파일러 압축 해제 크기 초과');decoded.push(value);}
 return new Blob(decoded).arrayBuffer();
}
self.onmessage=async({data:{id,source}})=>{
 try{
  if(!toolchain){
   const [clangName,lldName,sysrootName]=C_ASSET_NAMES;
   const clang=await WebAssembly.compile(await asset(clangName,id));
   const lld=await WebAssembly.compile(await asset(lldName,id));
   const files=parseSysroot(new Uint8Array(await asset(sysrootName,id)));
   const candidate={clang,lld,files};
   // A broken or incompatible toolchain is an environment error, never a student's wrong answer.
   const smoke=await compileC(candidate,'#include <stdio.h>\nint main(void){puts("C17");return 0;}');
   if(smoke.status!=='ready')throw Error('컴파일러 초기 검증 실패: '+smoke.message);
   const check=await executeC(smoke.module,'');
   if(check.status!=='ok'||check.output!=='C17\n')throw Error('C17 실행기 초기 검증 실패');
   toolchain=candidate;
  }
  postMessage({id,phase:'compiling'});
  const result=await compileC(toolchain,source);
  postMessage({id,...result});
 }catch(e){postMessage({id,status:'engine_error',message:String(e.message||e).slice(0,400)});}
};
