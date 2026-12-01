import {loadJavaGcEngine,compileJavaGc} from './java-wasm-core.mjs?v=20261201-java-entry-v1';
import {resolveJavaSubmission} from './java-source-entry.mjs?v=20261201-java-entry-v1';
import {loadToolchainAsset,pruneOldToolchainCaches} from './wasm-toolchain-cache.mjs?v=20261201-wasm-cache-v1';
let working=false;
const asset=(name,id)=>loadToolchainAsset('java',name,status=>postMessage({id,phase:'loading',...status,total:status.totalBytes}));
self.onmessage=async({data:{id,source}})=>{
 if(working)return;
 working=true;
 try{
  const submission=resolveJavaSubmission(source);
  if(!submission.ok){postMessage({id,status:'syntax',message:submission.message});return;}
  const bytes=await asset('compiler.wasm',id),sdk=await asset('sdk.bin',id),runtime=await asset('runtime.bin',id);
  postMessage({id,phase:'loading',stage:'initialize'});
  const engine=await loadJavaGcEngine(bytes);
  await pruneOldToolchainCaches('java');
  postMessage({id,phase:'compiling'});
  const result=await compileJavaGc(engine,submission.request,{sdk,runtime});
  if(!result.success){postMessage({id,status:'syntax',message:result.stderr.slice(0,4000)});return;}
  const module=await WebAssembly.compile(result.wasm);
  postMessage({id,status:'ready',module});
 }catch(e){postMessage({id,status:'engine_error',message:String(e.message||e).slice(0,400)});}
};
