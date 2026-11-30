import {SQL_ENGINE,SQL_REVISION} from './sql-judge-core.mjs?v=20261201-sql-grid-v1';
export function createSQLRunner({onStatus=()=>{}}={}){
 let worker=null,timer=null,finish=null;
 function dispose(){worker?.terminate();worker=null;clearTimeout(timer);timer=null;}
 function complete(verdict){const resolve=finish;finish=null;dispose();resolve?.(verdict);}
 function cancel(){complete({status:'cancelled'});}
 async function grade(q,code){
  if(worker)throw Error('SQL runner already busy');
  const total=q.tests?.length||0;
  if(!total||!q.schema||!q.tables||typeof code!=='string'||code.length>10000)return {status:'engine_error'};
  return new Promise(resolve=>{
   finish=resolve;onStatus({phase:'loading'});
   try{
    worker=new Worker(new URL('./sql-judge-worker.js?v=20261201-sql-grid-v1',import.meta.url));
    const arm=ms=>{clearTimeout(timer);timer=setTimeout(()=>complete({status:'timeout',message:'SQL 실행 시간이 초과되었습니다.',engine:SQL_ENGINE,revision:SQL_REVISION,total,passed:0,results:[]}),ms);};
    timer=setTimeout(()=>complete({status:'engine_error'}),30000);
    worker.onerror=()=>complete({status:'engine_error'});
    worker.onmessage=e=>{
     const m=e.data;
     if(m.type==='ready'){onStatus({phase:'checking'});arm(5000);worker.postMessage({type:'grade',q,code});}
     else if(m.type==='case'){arm(2500);onStatus({phase:'case',index:m.index,total:m.total});}
     else if(m.type==='result')complete(m.verdict);
     else if(m.type==='error')complete({status:'engine_error'});
    };
    worker.postMessage({type:'init'});
   }catch{complete({status:'engine_error'});}
  });
 }
 return {grade,cancel};
}
