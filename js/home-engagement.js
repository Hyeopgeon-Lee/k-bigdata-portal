import {koreaDay,makeDailyPlan} from "./home-engagement-core.mjs?v=20261201-cleanup-2";
import {getPreferences} from "./practical-store.js";
const $=id=>document.getElementById(id);
const root=$("home-today"),list=$("home-today-list");
const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
const grade=()=>document.body.dataset.homeGrade==="2"?"2":"1";
const learner=()=>globalThis.portalVerifiedUserId;
const readable=()=>globalThis.portalLearning?.read===true&&Date.now()<globalThis.portalLearning.expires&&!!learner();
const state={day:koreaDay(),attempts:[],userId:null,loaded:false,busy:false,error:"",lastLoad:0};
const practiceUrl=()=>{
 try{const id=getPreferences().lastQuestionId;if(typeof id==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(id))return "practical.html?id="+encodeURIComponent(id);}catch{}
 return "practical.html";
};
const linkTo=task=>task.id==="practical"?practiceUrl():task.url;
async function load(force=false){
 if(!root||!globalThis.portalSupabaseClient||!readable()||state.busy||["admin","alumni"].includes(document.body.dataset.homePersona))return;
 const userId=learner(),day=koreaDay();
 if(!force&&userId===state.userId&&day===state.day&&Date.now()-state.lastLoad<60000)return;
 const from=new Date(day+"T00:00:00+09:00"),end=new Date(from.getTime()+86400000);
 if(userId!==state.userId||day!==state.day){state.attempts=[];state.loaded=false;state.error="";state.day=day;state.userId=userId;render();}
 state.busy=true;
 try{
  const {data,error}=await globalThis.portalSupabaseClient.from("learning_attempts").select("question_id,result,submitted_at").eq("user_id",userId).eq("bank","practical").gte("submitted_at",from.toISOString()).lt("submitted_at",end.toISOString()).limit(200);
  if(error)throw error;
  if(userId!==learner()||!readable())return;
  state.attempts=(data||[]).filter(item=>item.result!=="timeout").map(item=>({questionId:item.question_id,submittedAt:Date.parse(item.submitted_at),viewedExplanation:true,autoRevealed:false}));
  state.loaded=true;state.lastLoad=Date.now();state.error="";render();
 }catch(error){
  if(userId===learner()){state.error="오늘의 학습 기록을 불러오지 못했습니다. 다시 시도해 주세요.";console.error("Daily practice sync failed",error);render();}
 }finally{state.busy=false;if(learner()&&learner()!==userId)void load(true);}
}
function render(){
 if(!root||!list)return;
 const current=makeDailyPlan(grade(),state.attempts,state.day),finished=state.loaded&&current.count===current.total;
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
 $("home-today-status").textContent=state.error||(!state.loaded?"오늘의 학습 기록을 불러오는 중입니다.":"실제 풀이 기록만 자동으로 반영합니다.");
}
if(root&&list){
 render();window.addEventListener("kbigdata:home-gradechange",render);
 window.addEventListener("portal-learning-ready",()=>void load());
 window.addEventListener("portal-learning-sync",event=>{if(event.detail?.state==="saved")void load(true);});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)void load();});
 window.addEventListener("pageshow",()=>void load());
 if(readable())void load();
}
