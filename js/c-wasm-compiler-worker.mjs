import {C_ASSET_NAMES,parseSysroot,compileC,executeC} from './c-wasm-core.mjs';
import {loadToolchainAsset,pruneOldToolchainCaches} from './wasm-toolchain-cache.mjs?v=20261201-wasm-cache-v1';
let toolchain;
const asset=(name,id)=>loadToolchainAsset('c',name,status=>postMessage({id,phase:'loading',...status,total:status.totalBytes}));
self.onmessage=async({data:{id,source}})=>{
 try{
  if(!toolchain){
   const [clangName,lldName,sysrootName]=C_ASSET_NAMES;
   const clang=await WebAssembly.compile(await asset(clangName,id));
   const lld=await WebAssembly.compile(await asset(lldName,id));
   const files=parseSysroot(new Uint8Array(await asset(sysrootName,id)));
   postMessage({id,phase:'loading',stage:'initialize'});
   const candidate={clang,lld,files};
   // A broken or incompatible toolchain is an environment error, never a student's wrong answer.
   const smoke=await compileC(candidate,'#include <stdio.h>\nint main(void){puts("C17");return 0;}');
   if(smoke.status!=='ready')throw Error('컴파일러 초기 검증 실패: '+smoke.message);
   const check=await executeC(smoke.module,'');
   if(check.status!=='ok'||check.output!=='C17\n')throw Error('C17 실행기 초기 검증 실패');
   toolchain=candidate;
   await pruneOldToolchainCaches('c');
  }
  postMessage({id,phase:'compiling'});
  const result=await compileC(toolchain,source);
  postMessage({id,...result});
 }catch(e){postMessage({id,status:'engine_error',message:String(e.message||e).slice(0,400)});}
};
