/* After-school self-directed study. Auth and write permissions are provided by portal-auth.mjs. */
import {studyPlanningWeeks} from './study-week.mjs';
import {studyWeeklyTotals} from './study-weekly-hours.mjs';
import {isStaleSession,sessionDisposition,needsOvernightConfirmation,studySessionSeconds,describeStudyError,formatStudyTimer} from './study-session-state.mjs?v=20261130-midnight-1';
import {makeFinishIntent,enqueueFinish,listFinishes,acknowledgeFinish,sendFinish,retryDelay,permanentFinishError} from './study-finish-outbox.mjs?v=20261212-1';
const db=window.portalSupabaseClient;
const $=id=>document.getElementById(id);
const Z=9*3600000,DAY=86400000;
const kstDate=t=>new Date(new Date(t).getTime()+Z).toISOString().slice(0,10);
const addDays=(day,num)=>new Date(Date.parse(day+'T00:00:00Z')+num*DAY).toISOString().slice(0,10);
const mondayOf=day=>addDays(day,-(new Date(day+'T00:00:00Z').getUTCDay()+6)%7);
const mins=secs=>Math.floor(Math.max(0,secs||0)/3600)+'시간 '+String(Math.floor((Math.max(0,secs||0)%3600)/60)).padStart(2,'0')+'분';
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels=['월','화','수','목','금'];
let uid='',week=studyPlanningWeeks().defaultWeek,selected=new Set(),plan=null,currentPlan=null,sessions=[],active=null;
let canWrite=window.portalLearning?.write===true;
let sessionBusy=false,wasState='',lastKstDate='',lastSyncAttempt=0,loadedWeek='';
function message(text,error=false){$('study-status').textContent=text;$('study-status').dataset.error=error?'true':'false';}
let loaded=false,pending=null,finishBusy=false,retryAt=0,failures=0,blocked=false,queueReady=false,queueError=false,lastQueueCheck=0;
const getSeconds=row=>row?.id===pending?.sessionId&&row.status==='active'?studySessionSeconds(row,Date.parse(pending.clickedAt)):studySessionSeconds(row);
const finishHint=(sending=finishBusy)=>queueError?'브라우저 저장소를 사용할 수 없습니다. 기록 새로고침 후 다시 시도해 주세요.':blocked?'종료 요청을 임시 보관했습니다. 로그인 또는 기록 상태를 확인한 후 다시 시도해 주세요.':sending?'종료 기록을 서버에 저장 중입니다.':'종료 기록이 이 브라우저에 임시 저장되었습니다. 연결 복구 또는 재접속 시 자동 동기화합니다.';
async function readQueue(){
 const user=globalThis.portalVerifiedUserId;
 if(!user)throw Error('OUTBOX_AUTH_REQUIRED');
 let rows;try{rows=await listFinishes(user);}catch(e){queueReady=false;queueError=true;throw e;}
 if(globalThis.portalVerifiedUserId!==user)throw Error('OUTBOX_ACCOUNT_CHANGED');
 pending=rows[0]||null;queueReady=true;queueError=false;return pending;
}
async function syncFinish(force=false){
 if(finishBusy||sessionBusy||!globalThis.portalVerifiedUserId)return;
 if(!force&&(blocked||Date.now()<retryAt))return;
 const previouslyPending=!!pending,previousError=queueError,wasLoaded=loaded;
 finishBusy=true;
 try{
  await readQueue();
  if(!pending){failures=0;blocked=false;if(previouslyPending||force||!loaded)await load();return;}
  const intent=pending;
  render();
  if(!window.portalLearning?.write||!canWrite||navigator.onLine===false){retryAt=Date.now()+5000;return;}
  if(globalThis.portalVerifiedUserId!==intent.uid)return;
  const receipt=await sendFinish(db,intent);
  if(globalThis.portalVerifiedUserId!==intent.uid)return;
  await acknowledgeFinish(intent);
  sessions=[receipt,...sessions.filter(row=>row.id!==receipt.id)].sort((a,b)=>Date.parse(b.started_at)-Date.parse(a.started_at));
  if(active?.id===receipt.id)active=null;
  pending=null;failures=0;blocked=false;retryAt=0;
  try{await readQueue();await load();}catch(e){console.warn('Finish saved; refresh failed',e);}
  message(receipt.status==='completed'?'학습 종료 완료. 서버에 학습시간을 저장했습니다.':'종료 요청을 서버에 보관했습니다. 교수자 확인이 필요합니다.',receipt.status!=='completed');
 }catch(e){
  if(!queueReady){queueError=true;queueReady=false;}
  if(!pending&&!queueError){message(describeStudyError(e).message,true);return;}
  failures++;blocked=permanentFinishError(e);retryAt=Date.now()+retryDelay(failures);
  if(pending)void reportError('finish',e);
  message(finishHint(false),queueError||blocked);
 }finally{
  finishBusy=false;
  // A timer render during the IndexedDB read may have disabled controls.
  const expectedDisabled=!loaded||!queueReady||!!pending||!canWrite||sessionBusy;
  if(pending||previouslyPending||queueError||previousError||force||!wasLoaded||$('study-end').disabled!==expectedDisabled)render();
 }
}
async function queueFinish(){
 if(sessionBusy||finishBusy||pending||!canWrite||!active||!queueReady||!loaded)return;
 const user=globalThis.portalVerifiedUserId;
 sessionBusy=true;render();
 try{
  const intent=makeFinishIntent(user,active);
  pending=await enqueueFinish(intent); // resolves only after the IndexedDB transaction commits
  blocked=false;failures=0;retryAt=0;
  message('학습 종료 기록을 이 브라우저에 임시 저장했습니다.');
 }catch(e){queueError=true;queueReady=false;message('브라우저 임시 저장에 실패했습니다. 종료되지 않았습니다. 기록 새로고침 후 다시 시도해 주세요.',true);}
 finally{sessionBusy=false;render();}
 if(pending)void syncFinish(true);
}
const stateKey=()=>[sessionDisposition(active),needsOvernightConfirmation(active),kstDate(Date.now())].join(':');
const timerDate=()=>pending?kstDate(pending.startedAt):active?kstDate(active.started_at):kstDate(Date.now());
const timerSeconds=()=>sessions.filter(s=>kstDate(s.started_at)===timerDate()).reduce((sum,s)=>sum+getSeconds(s),0)+(pending&&!sessions.some(s=>s.id===pending.sessionId)?studySessionSeconds({status:'active',started_at:pending.startedAt,paused_at:pending.pausedAt,break_seconds:pending.breakSeconds},Date.parse(pending.clickedAt)):0);
function updateWeeklyHours(weekStart){
 const totals=studyWeeklyTotals(sessions,weekStart,getSeconds);
 for(let i=0;i<5;i++){
  $('study-weekday-date-'+i).textContent=totals.days[i].slice(5).replace('-','.');
  $('study-weekday-total-'+i).textContent=mins(totals.seconds[i]);
 }
 $('study-stat-hours').textContent=mins(totals.totalSeconds);
}
// All date boundaries are Asia/Seoul midnights; PostgreSQL stores timestamptz.
const kstMidnightISO=day=>new Date(Date.parse(day+'T00:00:00Z')-Z).toISOString();
async function load(){
 const weeks=studyPlanningWeeks();
 if(week!==weeks.thisWeek&&!(weeks.nextWeekOpen&&week===weeks.nextWeek))week=weeks.thisWeek;
 message('클라우드 학습기록을 불러오는 중입니다.');
 const verified=globalThis.portalVerifiedUserId;
 if(!verified)throw Error('로그인 정보를 확인하지 못했습니다.');
 uid=verified;loadedWeek=weeks.thisWeek;
 // Weekly attendance and study duration always use the current KST week, regardless of plan selection.
 const [p,s,a]=await Promise.all([
  db.from('study_weekly_plans')
   .select('week_start,weekdays,no_plan_reason')
   .eq('user_id',uid).in('week_start',[weeks.thisWeek,week]),
  db.from('study_sessions')
   .select('id,status,started_at,paused_at,break_seconds,duration_seconds,overnight_confirmed_at,review_reason')
   .eq('user_id',uid)
   .gte('started_at',kstMidnightISO(weeks.thisWeek))
   .lt('started_at',kstMidnightISO(addDays(weeks.thisWeek,7)))
   .order('started_at',{ascending:false}).limit(1000),
  // An unfinished session can predate this week: never hide the resume/end controls.
  db.from('study_sessions')
   .select('id,status,started_at,paused_at,break_seconds,duration_seconds,overnight_confirmed_at,review_reason')
   .eq('user_id',uid).eq('status','active').maybeSingle()
 ]);
 const member=window.portalVerifiedContext?.profile;
 if(globalThis.portalVerifiedUserId!==verified)throw Error('OUTBOX_ACCOUNT_CHANGED');
 if(p.error||s.error||a.error||!member)throw p.error||s.error||a.error||Error('PROFILE_NOT_FOUND');
 const rows=s.data||[];
 if(!a.data&&rows.some(item=>item.status==='active')){
  // A cron run can finalize a row between the two parallel read snapshots.
  const latest=await db.from('study_sessions').select('id,status,started_at,paused_at,break_seconds,duration_seconds,overnight_confirmed_at,review_reason').eq('user_id',uid).in('id',rows.filter(item=>item.status==='active').map(item=>item.id));
  if(latest.error)throw latest.error;
  for(const row of latest.data||[]){const index=rows.findIndex(item=>item.id===row.id);if(index>=0)rows[index]=row;}
 }
 if(a.data){const index=rows.findIndex(item=>item.id===a.data.id);if(index>=0)rows[index]=a.data;else rows.push(a.data);}
 sessions=rows.sort((left,right)=>Date.parse(right.started_at)-Date.parse(left.started_at));
 active=a.data||null;
 canWrite=window.portalLearning?.write===true&&member.signup_type==="student"&&member.enrollment_status==="enrolled";
 const plans=p.data||[];
 plan=plans.find(row=>row.week_start===week)||null;
 currentPlan=plans.find(row=>row.week_start===weeks.thisWeek)||null;
 selected=new Set(plan?.weekdays||[]);
 $('study-no-plan-reason').value=plan?.no_plan_reason||'';
 $('study-week').replaceChildren();
 const options=[[weeks.thisWeek,'이번 주']];
 if(weeks.nextWeekOpen)options.push([weeks.nextWeek,'다음 주']);
 for(const [d,label] of options){
  $('study-week').add(new Option(label+' · '+d,d));
 }
 $('study-week').value=week;
 loaded=true;render();
 message(canWrite?'서버에서 학습기록을 불러왔습니다.':'재학생만 자율학습 계획과 출석을 새로 등록할 수 있습니다. 기존 기록은 조회 가능합니다.');
}
function render(){
 const today=kstDate(Date.now());
 const weeks=studyPlanningWeeks();
 const nextWeekLocked=week===weeks.nextWeek&&!weeks.nextWeekOpen;
 const isNextWeek=week===weeks.nextWeek;
 $('study-plan-guidance').textContent=weeks.nextWeekOpen
  ?'학습할 날짜를 선택하세요. 다음 주 계획은 금요일부터 미리 등록할 수 있으며, 당일 오후 4시 이후에는 해당 날짜를 변경할 수 없습니다.'
  :'학습할 날짜를 선택하세요. 다음 주 계획은 금요일 0시부터 등록할 수 있습니다. 당일 오후 4시 이후에는 해당 날짜를 변경할 수 없습니다.';
 $('study-no-plan-period').textContent=isNextWeek?'다음 주':'이번 주';
 $('study-week-range').textContent=weeks.thisWeek+' ~ '+addDays(weeks.thisWeek,4);
 $('study-days').replaceChildren();
 for(let i=0;i<5;i++){
  const day=addDays(week,i),button=document.createElement('button');
  button.type='button';button.className='study-day'+(selected.has(i+1)?' is-selected':'');
  button.dataset.index=String(i+1);
  button.setAttribute('aria-pressed',String(selected.has(i+1)));
  button.disabled=!canWrite||nextWeekLocked||day<today||(day===today&&new Date(Date.now()+Z).getUTCHours()>=16);
  button.innerHTML='<strong>'+labels[i]+'</strong><small>'+day.slice(5).replace('-','.')+'</small><span aria-hidden="true">'+(selected.has(i+1)?'✓':'＋')+'</span>';
  button.addEventListener('click',()=>{selected.has(i+1)?selected.delete(i+1):selected.add(i+1);render();});
  $('study-days').append(button);
 }
 $('study-plan-summary').textContent=selected.size?'학습 예정 '+selected.size+'일 · '+[...selected].sort().map(x=>labels[x-1]).join('·'):'학교에 남기 어려운 사유 제출 (0일)';
 $('study-save').disabled=!canWrite||nextWeekLocked;
 $('study-save').textContent=selected.size?'주간 계획 저장':'0일 계획 사유 제출';
 $('study-empty').hidden=!!selected.size;
 $('study-no-plan-reason').required=selected.size===0;
 $('study-no-plan-reason').disabled=!canWrite||nextWeekLocked||selected.size>0;
 $('study-none-plan-count').textContent=$('study-no-plan-reason').value.length+' / 300자';
 $('study-none-plan-help').textContent=plan&&!plan.weekdays?.length&&!plan.no_plan_reason
   ?'기존 0일 기록에 사유가 없습니다. 학교에 남아 공부하기 어려운 이유를 작성해 주세요.'
   :'공부할 과목이 아니라 학교에 남아 공부하기 어려운 이유를 직접 작성해 주세요. 민감한 내용은 자세히 밝히지 않아도 됩니다. 지도교수가 확인합니다.';
 const todaysPlan=(sessions.some(s=>kstDate(s.started_at)===today));
 const todaySelected=mondayOf(today)===weeks.thisWeek&&(currentPlan?.weekdays||[]).includes(new Date(today+'T00:00:00Z').getUTCDay()||7);
 $('study-today-note').textContent=todaySelected?'오늘은 학습계획에 등록한 날입니다.':'계획하지 않은 날도 자율학습을 기록할 수 있습니다.';
 const stale=isStaleSession(active),closing=sessionDisposition(active)==='close_pause',overnight=needsOvernightConfirmation(active);
 wasState=stateKey();lastKstDate=today;
 const displayDate=timerDate();
 $('study-today-heading').textContent=displayDate===today?'오늘의 자율학습':displayDate.slice(5).replace('-','월 ')+'일 자율학습'+(closing?' · 자동 종료 중':stale?' · 확인 필요':' · 이어서 공부 중');
 $('study-session-primary').textContent=pending?'종료 동기화 대기':closing?'학습시간 저장 중':stale?'새로운 학습 시작':active?(overnight?'계속 공부하기':active.paused_at?'학습 재개':'학습 진행 중'):'학습 시작';
 $('study-session-primary').disabled=!loaded||!queueReady||!!pending||finishBusy||!canWrite||sessionBusy||closing||!!(active&&!active.paused_at&&!stale&&!overnight);
 $('study-pause').hidden=!active||!!active.paused_at||stale||closing;
 $('study-end').hidden=!active||stale||closing;
 $('study-pause').disabled=!loaded||!queueReady||!!pending||finishBusy||!canWrite||sessionBusy;
 $('study-end').disabled=!loaded||!queueReady||!!pending||finishBusy||!canWrite||sessionBusy;
 const hint=$('study-action-note');
 hint.hidden=false;
 hint.dataset.warning=pending||queueError||stale||overnight||closing?'true':'false';
 hint.textContent=pending||queueError?finishHint():sessionBusy?'학습 상태를 서버에 기록 중입니다. 중복으로 누르지 마세요.':
  !canWrite?'승인된 재학생만 학습시간을 기록할 수 있습니다. 학적 상태를 확인해 주세요.':
  closing?'휴식 시작 전까지의 공부시간을 자동 저장하고 있습니다.':
  overnight?'자정이 지났습니다. 계속 공부하고 계신가요? 종료 시 시작한 날짜에 전체 공부시간이 반영됩니다.':
  stale?'이전 학습이 종료되지 않았습니다. 새로 시작하면 이전 기록은 삭제하지 않고 교수자 확인 대상으로 보관합니다.':
  active?'진행 중인 학습은 새로 시작하지 않고 기존 기록을 이어갑니다.':'학습 시작을 누르면 서버에 시작 시각이 기록됩니다.';
 $('study-today-total').textContent=formatStudyTimer(timerSeconds());
 $('study-live-label').textContent=pending?'종료 임시 저장 · 서버 확인 전':closing?'휴식 중 자동 종료 처리 중':stale?'이전 학습기록 확인 필요':active?(overnight?'자정 이후 공부시간 기록 중':active.paused_at?'휴식 중 · 공부시간 일시정지':displayDate!==today?'전날에 이어서 공부시간 기록 중':'공부시간 기록 중'):(todaysPlan?'오늘의 학습 기록':'학습 시작 전');
 const weekly=sessions.filter(s=>kstDate(s.started_at)>=weeks.thisWeek&&kstDate(s.started_at)<addDays(weeks.thisWeek,5));
 const studyDays=new Set(weekly.filter(s=>getSeconds(s)>0).map(s=>kstDate(s.started_at)));
 const savedDays=currentPlan?.weekdays||[];
 const pledged=savedDays.map(i=>addDays(weeks.thisWeek,i-1)).filter(day=>day<today||(day===today&&studyDays.has(day)));
 const met=pledged.filter(day=>studyDays.has(day)).length;
 $('study-stat-planned').textContent=savedDays.length+'일';
 $('study-stat-attended').textContent=studyDays.size+'일';
 updateWeeklyHours(weeks.thisWeek);
 $('study-stat-rate').textContent=pledged.length?Math.round(met/pledged.length*100)+'%':'—';
 const history=$('study-history');history.replaceChildren();
 for(const s of weekly.slice(0,15)){
  const row=document.createElement('div');row.className='study-history-row';
  const stamp=new Date(s.started_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  row.innerHTML='<span>'+safe(stamp)+'</span><strong>'+safe(s.id===pending?.sessionId&&s.status==='active'?'종료 동기화 대기':s.status==='active'?'진행 중':s.status==='needs_review'?'시간 확인 필요':mins(s.duration_seconds)+(s.review_reason==='midnight_pause_auto_closed'?' · 휴식 중 자동 종료':''))+'</strong>';
  history.append(row);
 }
 if(!weekly.length)history.textContent='이번 주 자율학습 기록이 없습니다.';
}
function tick(){
 if(!uid||sessionBusy||globalThis.portalVerifiedUserId!==uid)return;
 const pollQueue=()=>{if((loaded||pending||queueError)&&!sessionBusy&&!finishBusy&&Date.now()-lastQueueCheck>=5000){lastQueueCheck=Date.now();void syncFinish();}};
 if(pending){pollQueue();return;}
 const date=kstDate(Date.now());
 if(loadedWeek!==studyPlanningWeeks().thisWeek){loadedWeek=studyPlanningWeeks().thisWeek;void load().catch(e=>message(e.message,true));return;}
 if(date!==lastKstDate||stateKey()!==wasState)render();
 if(active){
  $('study-today-total').textContent=formatStudyTimer(timerSeconds());
  updateWeeklyHours(studyPlanningWeeks().thisWeek);
  // The database cron is authoritative; reconcile immediately on a visible device
  // as well, without hammering the server if the connection is unavailable.
  if(canWrite&&['close_pause','review'].includes(sessionDisposition(active))&&Date.now()-lastSyncAttempt>60000){
   lastSyncAttempt=Date.now();void session('sync');
  }
 }
 pollQueue();
}
async function reportError(action,error){
 const info=describeStudyError(error);
 const detail=String(error?.message||'');
 const code=/^STUDY_FINISH_(?:INVALID|CONFLICT|UNCONFIRMED)$/.test(detail)?detail:info.code;
 try{await db.rpc('study_report_client_error',{p_action:action,p_code:code,p_http_status:info.status});}
 catch{/* Ignore diagnostic failure. */}
}
async function session(action){
 if(sessionBusy||finishBusy||pending||!queueReady||!loaded||!canWrite)return;
 sessionBusy=true;render();
 message('학습기록을 서버에 저장 중입니다.');
 let timer;
 try{
  // Expected session ID protects a newer session from a delayed click on another device.
  await readQueue();if(pending){message(finishHint());return;}
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(Error('STUDY_TIMEOUT'),{code:'STUDY_TIMEOUT'})),12000);});
   const {data,error}=await Promise.race([db.rpc('study_session_transition',{p_action:action,p_session_id:action==='start'?null:active?.id}),timeout]);
  if(error)throw error;
  if(!data?.id)throw Error('STUDY_EMPTY_RESPONSE');
  if(action==='restart'||data.status!=='active'){
   await load(); // refresh both the old finalized row and any new active row
  }else{
   sessions=[data,...sessions.filter(row=>row.id!==data.id)].sort((l,r)=>Date.parse(r.started_at)-Date.parse(l.started_at));
   active=data;render();
  }
  message(data.status==='needs_review'
   ?'12시간 이상 미종료된 기록은 교수자 확인 대상으로 보관했습니다.':
   data.review_reason==='midnight_pause_auto_closed'?'휴식 시작 전까지의 공부시간 '+mins(data.duration_seconds)+'을 저장했습니다.':
   action==='confirm'?'학습을 이어갑니다. 공부시간은 시작한 날짜에 반영됩니다.':
   action==='start'||action==='restart'?'학습을 시작했습니다.':
   action==='finish'?'오늘도 수고하셨습니다. 학습시간을 저장했습니다.':'학습 상태를 변경했습니다.',
   data.status==='needs_review');
 }catch(error){
  console.error('Study session RPC failed',action,error?.code||error);
  void reportError(action==='sync'||action==='confirm'?'load':action,error);
  const info=describeStudyError(error);
  try{await load();}catch(loadError){console.error('Study reconciliation failed',loadError);}
  message(info.message,true);
 }finally{clearTimeout(timer);sessionBusy=false;render();}
}
async function savePlan(){
 const weeks=studyPlanningWeeks();
 if(!canWrite){message('승인된 재학생만 자율학습 계획을 등록할 수 있습니다.',true);return;}
 if(week===weeks.nextWeek&&!weeks.nextWeekOpen){message('다음 주 계획은 금요일 0시부터 등록할 수 있습니다.',true);return;}
 const noPlanReason=selected.size===0?$('study-no-plan-reason').value.trim():null;
 if(selected.size===0&&(!noPlanReason||noPlanReason.length<2||noPlanReason.length>300)){
  message('학교에 남아 공부하기 어려운 이유를 2~300자로 직접 작성해 주세요.',true);
  $('study-no-plan-reason').focus();
  return;
 }
 $('study-save').disabled=true;message('학습계획 저장 중입니다.');
 try{
  const weekdays=[...selected].sort((a,b)=>a-b);
  const {data,error}=await db.from('study_weekly_plans')
   .upsert({user_id:uid,week_start:week,weekdays,no_plan_reason:noPlanReason},{onConflict:'user_id,week_start'})
   .select('weekdays,no_plan_reason').single();
  if(error||!data)throw error||new Error('SAVE_NOT_CONFIRMED');
  plan={...data,week_start:week};
  if(week===weeks.thisWeek)currentPlan=plan;
  $('study-no-plan-reason').value=data.no_plan_reason||'';
  message(weekdays.length
    ?'주간 학습계획을 저장했습니다. 약속한 날 미참여 시 확인 메일을 보냅니다.'
    :'0일 계획 사유를 제출했습니다. 지도교수가 확인할 수 있습니다.');
 }catch(error){
  console.error(error);
  message('계획 저장에 실패했습니다. 사유와 변경 가능한 날짜를 확인해 주세요.',true);
 }finally{render();}
}
$('study-week').addEventListener('change',()=>{week=$('study-week').value;void load().catch(e=>message(e.message,true));});
$('study-save').addEventListener('click',()=>void savePlan());
$('study-no-plan-reason').addEventListener('input',()=>{$('study-none-plan-count').textContent=$('study-no-plan-reason').value.length+' / 300자';});
$('study-session-primary').addEventListener('click',()=>{
 const action=!active?'start':isStaleSession(active)?'restart':needsOvernightConfirmation(active)?'confirm':'resume';
 if(action==='restart'&&!confirm('이전 학습기록을 교수자 확인 대상으로 보관하고 새로운 학습을 시작하시겠습니까?'))return;
 void session(action);
});
$('study-pause').addEventListener('click',()=>void session('pause'));
$('study-end').addEventListener('click',()=>{if(confirm(needsOvernightConfirmation(active)?'자정 이후에도 계속 공부하셨나요? 실제로 지금 종료하는 경우에만 확인해 주세요.':'학습을 종료하고 귀가하시겠습니까?'))void queueFinish();});
$('study-reload').addEventListener('click',()=>{blocked=false;retryAt=0;void syncFinish(true);});
setInterval(tick,1000);
if(!canWrite)$('study-write-note').hidden=false;
$('study-session-primary').disabled=true;
let lastVisibleRefresh=Date.now();
window.addEventListener('online',()=>{retryAt=0;void syncFinish();});
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)void syncFinish();
 if(!document.hidden&&!sessionBusy&&!finishBusy&&!pending&&Date.now()-lastVisibleRefresh>=60000){lastVisibleRefresh=Date.now();void load().catch(error=>{
  void reportError('load',error);
  message('학습 상태를 다시 불러오지 못했습니다. 새로고침을 눌러 주세요.',true);
 });}
});
(async()=>{uid=globalThis.portalVerifiedUserId||'';try{await readQueue();}catch(e){queueError=true;queueReady=false;}if(pending){render();await syncFinish(true);}else await load();})().catch(error=>{
 console.error('Study load failed',error);
 void reportError('load',error);
 message(describeStudyError(error).message,true);
 $('study-session-primary').disabled=true;
});
