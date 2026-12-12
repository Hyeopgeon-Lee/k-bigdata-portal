/* Durable per-account finish intents. No authentication secrets or names are stored. */
const DB='kbigdata-study-outbox-v1', STORE='finish', WAIT=[5000,15000,30000,60000,120000,300000];
let opened;
function open(){
 if(!opened)opened=new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB,1);
  req.onupgradeneeded=()=>{const s=req.result.createObjectStore(STORE,{keyPath:'key'});s.createIndex('uid','uid');};
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();opened=null;};resolve(db);};
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('OUTBOX_BLOCKED'));
 }).catch(e=>{opened=null;throw e;});
 return opened;
}
async function tx(mode,operation){
 const db=await open();
 return new Promise((resolve,reject)=>{
  const t=db.transaction(STORE,mode);let result;
  t.oncomplete=()=>resolve(result);t.onabort=()=>reject(t.error||Error('OUTBOX_ABORTED'));t.onerror=()=>reject(t.error||Error('OUTBOX_ERROR'));
  try{operation(t.objectStore(STORE),v=>{result=v;});}catch(e){t.abort();reject(e);}
 });
}
export function makeFinishIntent(uid,row,now=Date.now(),requestId=crypto.randomUUID()){
 if(!uid||!row?.id||row.status!=='active'||!Number.isFinite(Date.parse(row.started_at)))throw Error('OUTBOX_NO_SESSION');
 return {key:uid+':'+row.id,uid,sessionId:row.id,requestId,clickedAt:new Date(now).toISOString(),
  startedAt:row.started_at,pausedAt:row.paused_at||null,breakSeconds:Number(row.break_seconds)||0};
}
export function enqueueFinish(intent){
 return tx('readwrite',(s,done)=>{const q=s.get(intent.key);q.onsuccess=()=>{if(q.result)done(q.result);else{s.add(intent);done(intent);}};});
}
export function listFinishes(uid){
 if(!uid)return Promise.resolve([]);
 return tx('readonly',(s,done)=>{const q=s.index('uid').getAll(uid);q.onsuccess=()=>done(q.result.sort((a,b)=>a.clickedAt.localeCompare(b.clickedAt)));});
}
export function acknowledgeFinish(intent){
 return tx('readwrite',(s,done)=>{const q=s.get(intent.key);q.onsuccess=()=>{if(q.result?.requestId===intent.requestId)s.delete(intent.key);done(true);};});
}
export function finishArgs(i){return {p_session_id:i.sessionId,p_request_id:i.requestId,p_clicked_at:i.clickedAt,p_started_at:i.startedAt,p_paused_at:i.pausedAt,p_break_seconds:i.breakSeconds};}
export function isFinishReceipt(i,row){return row?.id===i.sessionId&&row.user_id===i.uid&&['completed','needs_review'].includes(row.status)&&(row.status==='completed'||row.finish_request_id||row.review_outcome);}
export function retryDelay(n){return WAIT[Math.min(Math.max(0,n-1),WAIT.length-1)];}
export function permanentFinishError(e){return ['22023','42501'].includes(String(e?.code))||/STUDY_NO_ACTIVE_SESSION|STUDY_FINISH_INVALID|STUDY_FINISH_CONFLICT|STUDY_NOT_ELIGIBLE/.test(String(e?.message||''));}
export async function sendFinish(db,i){
 const controller=new AbortController();let timer;
 try{
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Object.assign(Error('STUDY_TIMEOUT'),{code:'STUDY_TIMEOUT'}));},12000);});
  const request=db.rpc('study_finish_recover',finishArgs(i));
  const {data,error}=await Promise.race([typeof request.abortSignal==='function'?request.abortSignal(controller.signal):request,timeout]);
  if(error)throw error;
  if(!isFinishReceipt(i,data))throw Error('STUDY_FINISH_UNCONFIRMED');
  return data;
 }finally{clearTimeout(timer);}
}

/* Other authenticated portal pages may also recover this device's queued finish.
   The study page owns its own UI/recovery loop. No network call when the queue is empty. */
let backgroundStarted=false;
export function startBackgroundFinishRecovery(db){
 if(backgroundStarted||document.getElementById('study-end'))return;
 backgroundStarted=true;
 let busy=false,next=0,failures=0,blockedKey='',lastUser='';
 async function run(force=false){
  const uid=globalThis.portalVerifiedUserId;
  if(uid!==lastUser){lastUser=uid;next=0;failures=0;blockedKey='';}
  const profile=globalThis.portalVerifiedContext?.profile;
  if(busy||!uid||!globalThis.portalLearning?.write||profile?.signup_type!=='student'||profile?.enrollment_status!=='enrolled'||navigator.onLine===false||(!force&&Date.now()<next))return;
  busy=true;
  let intent;
  try{
   const rows=await listFinishes(uid);
   if(globalThis.portalVerifiedUserId!==uid)return;
   intent=rows[0];
   if(!intent){failures=0;blockedKey='';next=Date.now()+30000;return;}
   if(blockedKey===intent.key&&!force)return;
   await sendFinish(db,intent);
   if(globalThis.portalVerifiedUserId!==uid)return;
   await acknowledgeFinish(intent);
   failures=0;blockedKey='';next=0;
   document.dispatchEvent(new CustomEvent('portal-learning-sync',{detail:{state:'saved',kind:'study-finish'}}));
  }catch(e){
   if(intent&&permanentFinishError(e))blockedKey=intent.key;
   next=Date.now()+retryDelay(++failures);
  }finally{busy=false;}
 }
 window.addEventListener('online',()=>{next=0;void run();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void run();});
 window.addEventListener('portal-learning-ready',()=>void run());
 setInterval(()=>{if(!document.hidden)void run();},5000);
 void run(true);
}
