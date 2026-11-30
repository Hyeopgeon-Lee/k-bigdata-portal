import {PYODIDE_BASE,PYODIDE_VERSION,PYTHON_WORKER_SOURCE} from './python-judge-runtime.mjs?v=20261130-python-judge-1';
import {pythonTestCases,pythonConditions,normalizePythonOutput,PYTHON_TEST_REVISION} from '../data/coding-python-tests.js?v=20261130-python-judge-1';
export const PYTHON_CODE_LIMIT=10000;
const CASE_TIMEOUT_MS=2500,START_TIMEOUT_MS=45000;
// No allow-same-origin: the frame receives an opaque origin. The blob Worker
// inherits its restrictive CSP; it cannot access portal DOM, cookies, storage
// or make requests to Supabase/the portal. Only pinned public runtime assets are allowed.
const FRAME_SCRIPT=`(()=>{
 let worker,port;
 const stop=()=>{worker?.terminate();worker=null;port?.close();};
 addEventListener('pagehide',stop);
 function connect(event){
  if(event.source!==parent||event.data?.type!=='python-connect'||event.ports.length!==1)return;
  removeEventListener('message',connect);port=event.ports[0];
  try{
   const url=URL.createObjectURL(new Blob([${JSON.stringify(PYTHON_WORKER_SOURCE).replace(/</g,'\\u003c')}],{type:'text/javascript'}));
   worker=new Worker(url);
   worker.onmessage=e=>{if(e.data?.type==='ready')URL.revokeObjectURL(url);port.postMessage(e.data);};
   worker.onerror=e=>port.postMessage({type:'fatal',message:e.message||'Worker startup error'});
   port.onmessage=e=>{if(e.data?.type==='stop')stop();else worker?.postMessage(e.data);};
   port.start();
  }catch(e){port.postMessage({type:'fatal',message:String(e)});}
 }
 addEventListener('message',connect);
})();`;
const CSP=`default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob: ${PYODIDE_BASE}; worker-src blob:; connect-src ${PYODIDE_BASE}; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'`;
const FRAME_HTML=`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><script>${FRAME_SCRIPT}<\/script>`;
function bounded(value,limit=12000){return String(value??'').slice(0,limit);}
function safeResult(data){return {status:String(data.status||'engine_error'),output:bounded(data.output),message:bounded(data.message,500),line:Number.isInteger(data.line)&&data.line>0?data.line:null};}
export function createPythonRunner({onStatus=()=>{}}={}){
 let frame,port,timer,pending,sequence=0,closed=false;
 function clearPending(){clearTimeout(timer);timer=null;const old=pending;pending=null;return old;}
 function finish(value){const old=clearPending();if(old)old.resolve(value);}
 function dispose(){
  if(closed)return;closed=true;finish({status:'cancelled'});
  try{port?.postMessage({type:'stop'});port?.close();}catch{}
  frame?.remove();frame=null;port=null;
 }
 function awaitMessage(message,delay,timeoutStatus){
  if(closed)return Promise.resolve({status:'cancelled'});
  return new Promise(resolve=>{
   const id=++sequence;pending={id,resolve};
   timer=setTimeout(()=>{finish({status:timeoutStatus});dispose();},delay);
   if(message)port.postMessage({...message,id});
  });
 }
 async function start(){
  frame=document.createElement('iframe');frame.hidden=true;frame.title='격리된 Python 실행기';frame.setAttribute('sandbox','allow-scripts');frame.referrerPolicy='no-referrer';
  const channel=new MessageChannel();port=channel.port1;
  port.onmessage=event=>{
   const data=event.data;if(!data||typeof data!=='object')return;
   if(data.type==='fatal'){finish({status:'engine_error',message:bounded(data.message,500)});dispose();return;}
   if(data.type==='ready'&&pending?.id===1){finish({status:'ready'});return;}
   if(data.id===pending?.id)finish(safeResult(data));
  };
  const ready=awaitMessage(null,START_TIMEOUT_MS,'engine_error');
  frame.addEventListener('load',()=>{if(!closed)frame.contentWindow.postMessage({type:'python-connect'},'*',[channel.port2]);},{once:true});
  frame.srcdoc=FRAME_HTML;document.body.append(frame);
  return ready;
 }
 async function grade(question,code){
  if(typeof code!=='string'||!code.trim())return {status:'empty',passed:0,total:0,results:[]};
  if([...code].length>PYTHON_CODE_LIMIT)return {status:'too_long',passed:0,total:0,results:[]};
  const tests=pythonTestCases(question);const total=tests.length;const results=[];
  const compose=(status,detail={})=>({status,passed:results.filter(r=>r.status==='correct').length,total,results,engine:PYODIDE_VERSION,revision:PYTHON_TEST_REVISION,...detail});
  try{
   onStatus({phase:'loading',total});const ready=await start();if(ready.status!=='ready')return compose(ready.status,{message:ready.message});
   onStatus({phase:'checking',total});const check=await awaitMessage({type:'inspect',code,question:Number(question.id.slice(3)),rules:pythonConditions(question.id)},CASE_TIMEOUT_MS,'timeout');
   if(check.status!=='ready')return compose(check.status,{message:check.message,line:check.line});
   for(let i=0;i<tests.length;i++){
    const {stdin,expected}=tests[i];onStatus({phase:'running',index:i+1,total});
    const run=await awaitMessage({type:'case',stdin},CASE_TIMEOUT_MS,'timeout');
    if(['cancelled','engine_error'].includes(run.status))return compose(run.status);
    const status=run.status==='ok'?(normalizePythonOutput(run.output)===normalizePythonOutput(expected)?'correct':'incorrect'):run.status;
    results.push({index:i+1,stdin,expected,actual:run.output||'',status,message:run.message||'',line:run.line});
    if(!['correct','incorrect'].includes(status))return compose(status,{message:run.message,line:run.line});
   }
   return compose(results.every(r=>r.status==='correct')?'correct':'incorrect');
  }catch(error){return compose('engine_error',{message:String(error).slice(0,500)});}finally{dispose();}
 }
 return {grade,cancel:dispose};
}
