// Private personalized schedule/tasks; deliberately not cached with the public calendar.
const roots=[document.getElementById('competition-tasks'),document.getElementById('competition-schedule')];
const create=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node};
let loadedUser=null,loading=false;
const link=(c,title,detail)=>{const a=create('a');a.href='competition.html?id='+encodeURIComponent(c.competition_id)+(c.week_start?'&week='+encodeURIComponent(c.week_start):'');a.append(create('span',title),' · '+detail);return a;};
async function load(){
 const uid=window.portalVerifiedUserId;
 if(!uid||!window.portalLearning?.read||!window.portalSupabaseClient||loading)return;
 if(loadedUser!==uid)roots.forEach(r=>{if(r){r.hidden=true;r.replaceChildren()}});
 loading=true;
 try{
  const {data,error}=await window.portalSupabaseClient.rpc('competition_home');
  if(error||!data||window.portalVerifiedUserId!==uid)return;
  const [tasks,schedules]=roots;
  if(tasks){const list=(data.tasks||[]).slice(0,5);tasks.hidden=!list.length;tasks.replaceChildren(create('h3','공모전 주간보고'),...list.map(c=>link(c,c.name+' 주간보고',new Date(c.due_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})+' 마감')))}
  if(schedules){const list=(data.schedules||[]).slice(0,10);schedules.hidden=!list.length;schedules.replaceChildren(create('h3','내 공모전 일정'),...list.map(c=>link(c,c.title,c.due_on+' 마감')))}
  loadedUser=uid;
 }finally{loading=false}
}
if(roots.some(Boolean)){window.addEventListener('portal-learning-ready',()=>void load());window.addEventListener('pageshow',()=>void load());if(window.portalVerifiedUserId)void load();}
