/* App-owned worker. Runtime and fixtures are same-origin; no access to live DB or account state. */
let ready;
self.onmessage=async e=>{
 const {type,q,code}=e.data||{};
 try{
  if(type==='init'){
   importScripts('../assets/sql-wasm/v1.17.0/sql-wasm.js');
   const SQL=await self.initSqlJs({locateFile:()=>new URL('../assets/sql-wasm/v1.17.0/sql-wasm.wasm',self.location.href).href});
   const core=await import('./sql-judge-core.mjs?v=20261201-sql-grid-v1');ready={SQL,core};
   self.postMessage({type:'ready'});return;
  }
  if(type!=='grade'||!ready)return;
  const {SQL,core}=ready,results=[];
  for(let i=0;i<q.tests.length;i++){
   self.postMessage({type:'case',index:i+1,total:q.tests.length});
   results.push({index:i+1,...core.gradeCase(SQL,q,q.tests[i],code)});
  }
  const passed=results.filter(r=>r.status==='correct').length;
  const status=passed===results.length?'correct':results.find(r=>r.status!=='correct').status;
  self.postMessage({type:'result',verdict:{status,passed,total:results.length,results,engine:core.SQL_ENGINE,revision:core.SQL_REVISION}});
 }catch(error){self.postMessage({type:'error',message:String(error.message||error).slice(0,200)});}
};
