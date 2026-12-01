import {javaTestCases,normalizeJavaOutput,JAVA_TEST_REVISION} from '../data/coding-java-tests.js?v=20261201-java-v1';
import {JAVA_ENGINE} from './java-wasm-core.mjs?v=20261201-java-entry-v1';
const COMPILER_URL=new URL('./java-wasm-compiler-worker.mjs?v=20261201-wasm-cache-v1',import.meta.url);
const EXEC_URL=new URL('./java-wasm-execution-worker.mjs?v=20261201-java-v2',import.meta.url);
let compiler=null,owner=null,seq=0;
function killCompiler(){compiler?.terminate();compiler=null;owner=null;}
addEventListener('pagehide',killCompiler);
export function createJavaRunner({onStatus=()=>{}}={}){
 let cancelled=false,finishPending=null,execution=null;
 const cancel=()=>{cancelled=true;if(owner===token)killCompiler();execution?.terminate();execution=null;finishPending?.({status:'cancelled'});};
 const token={};
 async function compile(code,total){
  if(owner)throw Error('이미 컴파일 중입니다.');
  if(!compiler)compiler=new Worker(COMPILER_URL,{type:'module'});
  owner=token;
  const w=compiler,id=++seq;
  return new Promise(resolve=>{
   let timer;
   const finish=(result,kill=false)=>{clearTimeout(timer);if(owner===token){owner=null;if(kill)killCompiler();else{w.onmessage=null;w.onerror=null;w.onmessageerror=null;}}
    finishPending=null;resolve(result);};
   finishPending=finish;
   // Cold download has a separate hard limit; compilation has its own limit.
   timer=setTimeout(()=>finish({status:'engine_error',message:'컴파일러 준비 시간 초과'},true),120000);
   w.onmessage=({data:d})=>{
    if(d.id!==id)return;
    if(d.phase==='loading'){onStatus({phase:'loading',file:d.file,bytes:d.bytes,totalBytes:d.total,stage:d.stage,total});return;}
    if(d.phase==='compiling'){clearTimeout(timer);timer=setTimeout(()=>finish({status:'engine_error',message:'Java 컴파일 시간 초과'},true),60000);onStatus({phase:'checking',total});return;}
    finish(d,true);
   };
   w.onerror=()=>finish({status:'engine_error',message:'컴파일 Worker 오류'},true);
   w.onmessageerror=w.onerror;
   try{w.postMessage({id,source:code});}catch{finish({status:'engine_error'},true);}
  });
 }
 function execute(module,stdin){
  return new Promise(resolve=>{
   let w;try{w=new Worker(EXEC_URL,{type:'module'});}catch{return resolve({status:'engine_error'});}
   execution=w;
   let timer,phase='initializing';
   const finish=result=>{clearTimeout(timer);w.terminate();if(execution===w)execution=null;finishPending=null;resolve(result);};
   const engineTimeout=()=>finish({status:'engine_error',message:'Java 실행 Worker 준비 시간 초과'});
   timer=setTimeout(engineTimeout,30000);
   finishPending=finish;
   w.onmessage=({data})=>{
    if(data.phase==='ready'&&phase==='initializing'){
     phase='transferring';clearTimeout(timer);timer=setTimeout(engineTimeout,30000);
     try{w.postMessage({module,stdin});}catch{finish({status:'engine_error'});}return;
    }
    if(data.phase==='running'&&phase==='transferring'){
     phase='running';clearTimeout(timer);timer=setTimeout(()=>finish({status:'timeout',message:'테스트 실행 시간(3초) 초과'}),3000);return;
    }
    if(phase==='running'&&data.status)finish(data);
    else finish({status:'engine_error',message:'Java 실행 Worker 응답 오류'});
   };
   w.onerror=()=>finish({status:'engine_error'});w.onmessageerror=w.onerror;
  });
 }
 async function grade(q,code){
  if(cancelled)return {status:'cancelled',results:[]};
  if(!code.trim()||[...code].length>10000)return {status:code.trim()?'too_long':'empty',results:[]};
  const cases=javaTestCases(q),results=[],total=cases.length;
  const compose=(status,extra={})=>({status,passed:results.filter(r=>r.status==='correct').length,total,results,engine:JAVA_ENGINE,revision:JAVA_TEST_REVISION,...extra});
  try{
   onStatus({phase:'loading',total});
   const compiled=await compile(code,total);
   if(cancelled)return compose('cancelled');
   if(compiled.status!=='ready')return compose(compiled.status,{message:compiled.message});
   for(const [i,t] of cases.entries()){
    onStatus({phase:'running',index:i+1,total});
    const r=await execute(compiled.module,t.stdin);
    if(cancelled)return compose('cancelled');
    if(r.status==='engine_error')return compose('engine_error',{message:r.message});
    const status=r.status==='ok'?(normalizeJavaOutput(r.output)===normalizeJavaOutput(t.expected)?'correct':'incorrect'):r.status;
    results.push({index:i+1,...t,status,actual:String(r.output??'').slice(0,12000),message:String(r.message??'').slice(0,400)});
    if(!['correct','incorrect'].includes(status))return compose(status,{message:r.message});
   }
   return compose(results.every(x=>x.status==='correct')?'correct':'incorrect');
  }catch(e){if(owner===token)killCompiler();return compose('engine_error',{message:String(e.message||e).slice(0,400)});}
 }
 return {grade,cancel};
}
