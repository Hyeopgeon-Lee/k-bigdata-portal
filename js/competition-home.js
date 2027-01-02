// Private personalized schedule/tasks; deliberately not cached with the public calendar.
import {homeStudent,verifiedScope,ROLE_PREVIEW_TTL} from './home-preview-cache.mjs?v=20270102-practical-retire-1';
const roots=[document.getElementById('competition-tasks'),document.getElementById('competition-schedule')];
const create=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node};
let loadedScope=null,loadedAt=0,loading=false,refreshPending=false;
const link=(c,title,detail)=>{const a=create('a');a.href='competition.html?id='+encodeURIComponent(c.competition_id)+(c.week_start?'&week='+encodeURIComponent(c.week_start):'');a.append(create('span',title),' · '+detail);return a;};
async function load(force=false){
 if(!homeStudent()||!window.portalSupabaseClient)return;
 if(loading){if(force)refreshPending=true;return;}
 const scope=verifiedScope();
 if(!force&&loadedScope===scope&&Date.now()-loadedAt<ROLE_PREVIEW_TTL)return;
 if(loadedScope!==scope)roots.forEach(r=>{if(r){r.hidden=true;r.replaceChildren()}});
 loading=true;
 try{
  const {data,error}=await window.portalSupabaseClient.rpc('competition_home');
  if(error)throw error;
  if(!data||scope!==verifiedScope()||!homeStudent()||refreshPending)return;
  const [tasks,schedules]=roots;
  if(tasks){const list=(data.tasks||[]).slice(0,5);tasks.hidden=!list.length;tasks.replaceChildren(create('h3','공모전 주간보고'),...list.map(c=>link(c,c.name+' 주간보고',new Date(c.due_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})+' 마감')))}
  if(schedules){const list=(data.schedules||[]).slice(0,10);schedules.hidden=!list.length;schedules.replaceChildren(create('h3','내 공모전 일정'),...list.map(c=>link(c,c.title,c.due_on+' 마감')))}
  loadedScope=scope;loadedAt=Date.now();
 }catch(error){
  if(scope===verifiedScope())roots.forEach(r=>{if(r){r.hidden=true;r.replaceChildren()}});
  loadedAt=0;console.warn('Competition home preview unavailable',error?.code||'NETWORK');
 }finally{
  loading=false;const again=refreshPending;refreshPending=false;
  if(again&&homeStudent())void load(true);
 }
}
if(roots.some(Boolean)){
 window.addEventListener('portal-learning-ready',()=>void load());
 window.addEventListener('pageshow',event=>{if(!event.persisted)void load();});
 window.addEventListener('portal-home-revalidated',()=>void load(true));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void load();});
 void load();
}
