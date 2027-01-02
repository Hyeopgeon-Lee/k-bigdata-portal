import {koreaDay,completedPracticalCount,makeDailyPlanFromCount} from "./home-engagement-core.mjs?v=20270102-practical-menu-1";
import {homeStudent,verifiedScope,readHomePreview,writeHomePreview,DAILY_TTL} from "./home-preview-cache.mjs?v=20270102-practical-menu-1";
const $=id=>document.getElementById(id);
const root=$("home-today"),list=$("home-today-list");
const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
const grade=()=>document.body.dataset.homeGrade==="2"?"2":"1";
const learner=()=>globalThis.portalVerifiedUserId;
const readable=()=>homeStudent();
const state={day:koreaDay(),count:0,scope:null,loaded:false,busy:false,error:"",lastLoad:0,refreshPending:false};
const practiceUrl=()=>{const recent=globalThis.portalPracticeRoundRecent;return recent?.owner===learner()&&/^IND-P-\d{4}-R[1-4]-Q(?:00[1-9]|01[0-9]|020)$/.test(recent.id)?"practical-rounds.html?id="+encodeURIComponent(recent.id):"practical-rounds.html";};
const linkTo=task=>task.id==="practical"?practiceUrl():task.url;
async function load(force=false){
 if(!root||!globalThis.portalSupabaseClient||!readable())return;
 if(state.busy){if(force)state.refreshPending=true;return;}
 const scope=verifiedScope(),userId=learner(),day=koreaDay();
 if(scope!==state.scope||day!==state.day){state.count=0;state.loaded=false;state.error="";state.day=day;state.scope=scope;state.lastLoad=0;globalThis.portalPracticeRoundRecent=null;render();}
 if(!force){
  if(state.loaded&&Date.now()-state.lastLoad<DAILY_TTL)return;
  const cached=readHomePreview("daily",DAILY_TTL);
  if(cached?.value?.day===day&&Object.hasOwn(cached.value,"latest_id")&&Number.isInteger(cached.value.count)&&cached.value.count>=0&&cached.value.count<=2){
   state.count=cached.value.count;globalThis.portalPracticeRoundRecent={owner:userId,id:cached.value.latest_id};window.dispatchEvent(new Event("portal-practice-round-recent"));state.loaded=true;state.lastLoad=cached.at;state.error="";render();return;
  }
 }
 const from=new Date(day+"T00:00:00+09:00"),end=new Date(from.getTime()+86400000);
 state.busy=true;
 try{
  const client=globalThis.portalSupabaseClient;
  const [legacy,rounds]=await Promise.all([client.from("learning_attempts").select("question_id,result,submitted_at").eq("user_id",userId).eq("bank","practical").gte("submitted_at",from.toISOString()).lt("submitted_at",end.toISOString()).limit(200),client.rpc("portal_practice_round_daily")]);
  if(legacy.error||rounds.error)throw legacy.error||rounds.error;
  const data=legacy.data,round=rounds.data;if(!round||round.day!==day||!Number.isInteger(round.count)||round.count<0)throw Error("Invalid daily summary");
  if(scope!==verifiedScope()||day!==koreaDay()||!readable()||state.refreshPending)return;
  const attempts=(data||[]).filter(item=>item.result!=="timeout").map(item=>({questionId:item.question_id,submittedAt:Date.parse(item.submitted_at),viewedExplanation:true,autoRevealed:false}));
  // Old and new banks retain distinct IDs; retries are unique within each bank.
  state.count=Math.min(2,completedPracticalCount(attempts,day)+round.count);
  globalThis.portalPracticeRoundRecent={owner:userId,id:round.latest_id};window.dispatchEvent(new Event("portal-practice-round-recent"));
  state.loaded=true;state.lastLoad=Date.now();state.error="";
  writeHomePreview("daily",{day,count:state.count,latest_id:round.latest_id});render();
 }catch(error){
  if(scope===verifiedScope()&&day===koreaDay()){state.count=0;state.loaded=false;state.error="오늘의 학습 기록을 불러오지 못했습니다. 다시 시도해 주세요.";console.error("Daily practice sync failed",error);render();}
 }finally{
  state.busy=false;
  const again=state.refreshPending||scope!==verifiedScope()||day!==koreaDay();state.refreshPending=false;
  if(again&&readable())void load(true);
 }
}
function render(){
 if(!root||!list)return;
 const current=makeDailyPlanFromCount(grade(),state.count,state.day),finished=state.loaded&&current.count===current.total;
 const next=current.next;
 $("home-today-subtitle").textContent=grade()==="1"?"코딩과 자격증 학습을 꾸준히 준비하세요.":"채용·기술면접·자격증을 오늘의 행동으로 연결하세요.";
 $("home-today-recommendation").textContent=finished?"오늘의 실기 목표를 달성했습니다!":next.title;
 $("home-today-recommendation-detail").textContent=finished?"다른 추천 활동도 확인하고 필요한 학습을 이어 가세요.":next.detail;
 const action=$("home-today-primary");action.href=linkTo(next);action.textContent=finished?"다음 활동 보기 →":"지금 시작하기 →";
 $("home-today-count").textContent=(state.loaded?current.count:"—")+" / "+current.total+"문제";
 $("home-today-progress").max=current.total;$("home-today-progress").value=current.count;
 const fragment=document.createDocumentFragment();
 for(const task of current.tasks){
  const row=make("li","home-today-task"+(task.done?" is-done":""));
  const badge=make("span","home-today-task-check",task.automatic?(task.done?"✓":"○"):"→");badge.setAttribute("aria-hidden","true");
  const body=make("span","home-today-task-body"),anchor=make("a","home-today-task-link",task.title);
  anchor.href=linkTo(task);body.append(anchor,make("span","home-today-task-detail",task.automatic?"학습기록 자동 집계":task.detail));
  row.append(badge,body,make("span","home-today-auto",task.automatic?(state.loaded?task.count+" / "+task.total+"문제":"확인 중"):"추천 활동"));fragment.append(row);
 }
 list.replaceChildren(fragment);
 $("home-today-status").textContent=state.error||(!state.loaded?"오늘의 학습 기록을 불러오는 중입니다.":"기존·회차별 실기에서 직접 제출한 서로 다른 문제만 집계합니다.");
}
if(root&&list){
 render();window.addEventListener("kbigdata:home-gradechange",render);
 window.addEventListener("portal-learning-ready",()=>void load());
 document.addEventListener("portal-learning-sync",event=>{if(event.detail?.state==="saved")void load(true);});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)void load();});
 window.addEventListener("pageshow",event=>{if(!event.persisted)void load();});
 window.addEventListener("portal-home-revalidated",()=>void load(true));
 setInterval(()=>{if(!document.hidden&&koreaDay()!==state.day)void load(true);},60000);
 if(readable())void load();
}
