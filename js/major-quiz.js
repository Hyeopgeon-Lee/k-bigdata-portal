import {bigdataQuestions} from "../data/bigdata-quiz.js?v=20261207-bigdata-1";
import {springQuestions} from "../data/spring-quiz.js?v=20261202-spring-quiz-2";
import {initPortalShell} from "./portal-shell.js?v=20261208-home-cache-1";
import {createQuestionBrowser} from "./question-browser.js?v=20261201-cleanup-2";
import {quizNavigation,quizHeading,quizFeedback,scrollToQuizAnswer} from "./quiz-unified.js?v=20261203-interview-design-1";

const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const button=(action,label,attrs="",cls="button button-secondary")=>'<button type="button" class="'+cls+'" data-action="'+action+'" '+attrs+'>'+esc(label)+'</button>';
const subjects=[{value:"spring",label:"스프링",questions:springQuestions},{value:"bigdata",label:"빅데이터 처리 기술",questions:bigdataQuestions}];
const subjectNames=new Map(subjects.map(s=>[s.value,s.label]));
const questions=subjects.flatMap(s=>s.questions.map((q,i)=>({...q,subject:s.value,subjectLabel:s.label,number:i+1})));
const byId=new Map(questions.map(q=>[q.id,q]));
const validSubject=value=>subjectNames.has(value)?value:"";
const hashSubject=()=>validSubject(location.hash.slice(1));
const directQuestion=byId.get(new URLSearchParams(location.search).get("id"));
const savedSubject=history.state?.questionBrowser?.additional;
let selectedSubject=hashSubject()||(savedSubject!==undefined?validSubject(savedSubject):directQuestion?.subject||"");
if(directQuestion&&selectedSubject&&selectedSubject!==directQuestion.subject)selectedSubject=directQuestion.subject;
const scopedQuestions=()=>selectedSubject?questions.filter(q=>q.subject===selectedSubject):questions;
const root=$("#bank-content"),status=$("#bank-status");
const records=new Map(),results=new Map(),drafts=new Map(),retries=new Set(),attemptIds=new Map();
const db=window.portalSupabaseClient,profile=window.portalVerifiedContext?.profile;
const writable=window.portalLearning?.write===true&&profile?.signup_type==="student"&&profile.approval_status==="approved"&&profile.enrollment_status==="enrolled"&&[1,2].includes(Number(profile.academic_year));
// Administrators can review questions without creating student learning records.
const preview=window.portalVerifiedContext?.isAdmin===true&&window.portalLearning?.read===true;
const canSolve=()=>!loadFailed&&(writable||preview);
let saving=null,openedAt=0,loadFailed=false;
async function loadProgress(){
 const responses=await Promise.all(subjects.map(async s=>({subject:s.value,...await db.rpc("portal_major_quiz_progress",{p_subject:s.value})})));
 if(responses.some(r=>r.error||!Array.isArray(r.data)))throw Error("INVALID_PROGRESS");
 records.clear();results.clear();
 for(const response of responses)for(const r of response.data){if(byId.get(r.question_id)?.subject===response.subject){records.set(r.question_id,r.selected_index);results.set(r.question_id,r.correct);}}
}

let current=null,queue=[],index=0,view="bank",active=false;
const label=q=>q.number+"번";
const isCorrect=(q,a)=>results.get(q.id)===true;
const latest=q=>records.get(q.id);
async function grade(){
 if(saving)return saving;
 if(!current||!drafts.has(current.id)||(records.has(current.id)&&!retries.has(current.id)))return true;
 if(!canSolve())return false;
 const q=current,selected=drafts.get(q.id);
 if(preview){
  records.set(q.id,selected);results.set(q.id,selected===q.correct_index);
  drafts.delete(q.id);retries.delete(q.id);attemptIds.delete(q.id);status.textContent="";return true;
 }
 const token=attemptIds.get(q.id)||crypto.randomUUID();
 attemptIds.set(q.id,token);
 const elapsed=Math.min(86400,Math.max(0,Math.round((Date.now()-openedAt)/1000)));
 const submit=$("#submit-answer");if(submit)submit.disabled=true;
 saving=(async()=>{
  try{
   const {data,error}=await db.rpc("portal_major_quiz_submit",{p_subject:q.subject,p_question_id:q.id,p_selected:selected,p_elapsed:elapsed,p_attempt_id:token});
   if(error||data?.question_id!==q.id||typeof data.correct!=="boolean")throw error||Error("INVALID_RESULT");
   if(data.correct_index!==q.correct_index)throw Error("QUESTION_VERSION_MISMATCH");
   records.set(q.id,data.selected_index);results.set(q.id,data.correct);drafts.delete(q.id);retries.delete(q.id);attemptIds.delete(q.id);
   status.textContent="";return true;
  }catch{
   status.textContent="풀이 기록을 저장하지 못했습니다. 정답 확인을 다시 눌러 주세요.";
   if(submit)submit.disabled=false;return false;
  }finally{saving=null;}
 })();
 return saving;
}

function pathname(id){
 const url=new URL(location.href);url.hash=selectedSubject?"#"+selectedSubject:"";
 if(id)url.searchParams.set("id",id);else{url.searchParams.delete("id");url.searchParams.delete("share");}
 return url;
}
function updateNav(){
 document.querySelectorAll("#spring-quiz-nav [data-view]").forEach(b=>{
  const on=b.dataset.view===view;
  b.setAttribute("aria-pressed",String(on));b.classList.toggle("button-primary",on);b.classList.toggle("button-secondary",!on);
 });
 $("#spring-quiz-nav").hidden=!active;
 document.body.classList.toggle("is-solving",!!current);
 root.classList.toggle("study-split",!!current);
}
function hideBrowser(){
 $(".question-browser").hidden=true;$("main").classList.remove("qb-browsing");
}
async function resetDetail(){
 if(!await grade())return false;current=null;queue=[];index=0;browser.clearDetail();
 history.replaceState(history.state,"",pathname(null));return true;
}
async function renderBank(restore=false){
 if(!await grade())return;current=null;queue=[];index=0;view="bank";status.textContent="";root.innerHTML="";
 $("#spring").hidden=true;updateNav();history.replaceState(history.state,"",pathname(null));browser.show(restore);
}
async function renderView(next){
 if(!await resetDetail())return;hideBrowser();view=next;$("#spring").hidden=false;status.textContent="";updateNav();
 if(next==="bank")return renderBank();
 if(next==="wrong")renderWrong();
 else if(next==="progress")renderProgress();
 window.scrollTo(0,0);
}
function activate(){
 active=true;history.replaceState(history.state,"",pathname(directQuestion?.id));
 if(directQuestion){if(!browser.resume(directQuestion.id))openQuestion(directQuestion,scopedQuestions());}
 else renderBank();
}
$("#spring").setAttribute("aria-label","전공퀴즈 문제풀이");
const browser=createQuestionBrowser({
 title:"전체 문제",questions,category:()=>"",categoryLabel:()=>"",initialCategory:"",preferInitialCategory:true,
 additionalFilter:{label:"과목별 필터",options:subjects.map(s=>({value:s.value,label:s.label})),matches:(q,s)=>q.subject===s},
 describe:q=>q.number+"번 · "+q.stem.slice(0,85),
 searchText:q=>[q.number+"번",q.id,q.subjectLabel,q.stem,...q.options].join(" "),
 metaText:q=>label(q)+" · "+q.subjectLabel,
 progressFor:q=>loadFailed?{kind:"unknown",text:"기록 확인 불가"}:records.has(q.id)?{kind:"done",text:isCorrect(q,latest(q))?"풀이 완료 · 정답":"풀이 완료 · 오답"}:{kind:"unseen",text:"미풀이"},
 openQuestion(q,items){openQuestion(q,items);},
 navigation:{onRestore(state){selectedSubject=validSubject(state.additional??hashSubject());if(state.selected)browser.selectCategory("");},onReturn(){if(active)renderBank(true);},onForward(q,items,kind){if(active){view=kind==="review"?"wrong":"bank";openQuestion(q,items);}}}
});
const browserSection=$(".question-browser");
browserSection.querySelector(".qb-progress-hint").hidden=true;
// The one subject selector reuses the written exam's shared dropdown; no week/category chips.
const categoryControl=browserSection.querySelector(".qb-categories");
categoryControl.replaceChildren();categoryControl.hidden=true;
browserSection.before($("#spring-quiz-nav"));
const subjectSelect=browserSection.querySelector("#qb-additional-select");
function syncSubject(next){
 selectedSubject=validSubject(next);
 if(active)history.replaceState(history.state,"",pathname(current?.id));
 if(view==="wrong"&&!current)renderWrong();
 if(view==="progress"&&!current)renderProgress();
}
subjectSelect.addEventListener("change",()=>syncSubject(subjectSelect.value));
if(subjectSelect.value!==selectedSubject){subjectSelect.value=selectedSubject;subjectSelect.dispatchEvent(new Event("change",{bubbles:true}));}
function viewSubjectFilter(){
 return '<div class="qb-additional-filter"><label for="major-view-subject">과목별 필터</label><select id="major-view-subject">'+
 [{value:"",label:"전체 과목"},...subjects].map(s=>'<option value="'+esc(s.value)+'" '+(s.value===selectedSubject?'selected':'')+'>'+esc(s.label)+'</option>').join("")+'</select></div>';
}
root.addEventListener("change",event=>{
 if(event.target.id!=="major-view-subject"||saving)return;
 subjectSelect.value=validSubject(event.target.value);
 subjectSelect.dispatchEvent(new Event("change",{bubbles:true}));
 $("#major-view-subject")?.focus({preventScroll:true});
});
async function openQuestion(q,items=queue){
 if(!q||!await grade())return;queue=items.length?items:scopedQuestions();index=queue.findIndex(x=>x.id===q.id);
 if(index<0){queue=[q];index=0;}
 current=q;openedAt=Date.now();browser.enterDetail(q.id,queue,view==="wrong"?"review":"bank");hideBrowser();$("#spring").hidden=false;
 updateNav();renderQuestion();$("#solve-title").focus({preventScroll:true});window.scrollTo(0,0);
}
function shareUrl(q){const url=pathname(q.id);url.hash="#"+q.subject;url.searchParams.set("share","1");return url.href;}
function reportUrl(q){const url=new URL("help.html",location.href);url.searchParams.set("source","major-quiz");url.searchParams.set("id",q.id);return url.href;}
function renderChoices(q,selected,revealed=false){
 return q.options.map((choice,i)=>'<button type="button" class="ncp-choice written-choice'+(selected===i?" is-selected":"")+(revealed&&i===q.correct_index?" is-answer":"")+(revealed&&i===selected&&i!==q.correct_index?" is-mismatch":"")+'" data-answer-index="'+i+'" aria-pressed="'+(i===selected)+'" '+(revealed||!canSolve()?"disabled":"")+'><span class="written-choice-num">'+(i+1)+'</span><span>'+esc(choice)+'</span></button>').join("");
}
function renderQuestion(){
 const q=current,answer=latest(q),revealed=records.has(q.id)&&!retries.has(q.id),selected=revealed?answer:drafts.get(q.id);
 root.innerHTML='<article class="bank-solve">'+quizNavigation({count:(index+1)+" / "+queue.length,listAction:"back",jumpAction:"answer-jump"})+
 quizHeading({title:q.subjectLabel+" "+q.number+"번",titleId:"solve-title",badges:["전공퀴즈",q.subjectLabel],actions:[
 {label:"문제 공유",tone:"share",action:"share-problem",ariaLabel:"현재 문제 공유"},
 {label:"링크 복사",tone:"copy",action:"copy-problem-link",ariaLabel:"현재 문제 링크 복사"},
 {label:"오류 신고",tone:"report",href:reportUrl(q),ariaLabel:"현재 "+q.subjectLabel+" 문제 오류 신고"}]})+
 '<p id="share-status" class="share-status" role="status" aria-live="polite"></p><p class="solve-question">'+esc(q.stem)+'</p>'+
 '<form id="answer-form" class="quiz-answer"><label>내가 생각한 정답</label><div class="ncp-options written-options" role="group" aria-label="정답 선택">'+renderChoices(q,selected,revealed)+'</div>'+
 '<div class="quiz-solve-actions" role="group" aria-label="정답 확인"><button type="submit" class="study-open quiz-solve-action quiz-solve-action--answer" id="submit-answer" '+(revealed||selected===undefined||!canSolve()?"disabled":"")+'>정답 확인</button></div></form>'+
 '<div id="answer-result">'+(revealed?'<section class="bank-result quiz-results"><h3 tabindex="-1" id="result-heading">정답</h3>'+quizFeedback({label:isCorrect(q,answer)?"정답입니다":"오답입니다",kind:isCorrect(q,answer)?"correct":"incorrect"})+
 '<div class="answer-pair"><div><h4>내 답</h4><pre>'+(answer+1)+'번</pre></div><div><h4>정답</h4><pre>'+(q.correct_index+1)+'번 · '+esc(q.options[q.correct_index])+'</pre></div></div>'+(canSolve()?button("retry","다시 풀기"):"")+'</section>':'')+'</div>'+
 '<nav class="study-nav" aria-label="문제 이동">'+button("previous","이전 문제",index===0?"disabled":"")+button("next",index+1<queue.length?"다음 문제":"목록으로")+'</nav></article>';
 $("#answer-form").addEventListener("submit",async event=>{event.preventDefault();if(revealed||!drafts.has(q.id)||saving)return;if(await grade()){renderQuestion();$("#result-heading")?.focus();}});
}
function renderWrong(){
 if(loadFailed){root.innerHTML='<section class="wrong-dashboard"><h2>오답노트</h2>'+viewSubjectFilter()+'<p role="status">학습 기록을 확인할 수 없습니다.</p></section>';return;}
 const wrong=scopedQuestions().filter(q=>records.has(q.id)&&!isCorrect(q,latest(q)));
 root.innerHTML='<section class="wrong-dashboard"><header class="wrong-heading"><div><h2>오답노트</h2><p>저장된 오답을 다시 풀 수 있습니다.</p></div></header>'+viewSubjectFilter()+
 '<div class="written-kpis"><article><small>미해결 오답</small><strong>'+wrong.length+'문항</strong></article></div>'+
 (wrong.length?((canSolve()?button("review-wrong","오답 다시 풀기","","button button-primary"):""))+'<div class="bank-card-grid">'+wrong.map(q=>'<article class="bank-card"><div class="bank-badges"><span class="badge">'+esc(q.subjectLabel)+' · '+label(q)+'</span></div><h2>'+esc(q.stem)+'</h2>'+button("wrong-open","문제 풀기",'data-id="'+q.id+'"')+'</article>').join("")+'</div>':'<div class="bank-empty"><h3>오답 문제가 없습니다.</h3></div>')+'</section>';
}
function renderProgress(){
 if(loadFailed){root.innerHTML='<section class="written-dashboard"><h2>학습현황</h2>'+viewSubjectFilter()+'<p role="status">학습 기록을 확인할 수 없습니다.</p></section>';return;}
 const scope=scopedQuestions(),solved=scope.filter(q=>records.has(q.id)),correct=solved.filter(q=>isCorrect(q,latest(q))).length;
 const kpi=(t,n)=>'<article><small>'+t+'</small><strong>'+n+'</strong></article>';
 root.innerHTML='<section class="written-dashboard"><h2>학습현황</h2><p>'+(preview?"현재 페이지에서만 유지되는 검토 기록입니다.":"계정에 저장된 풀이 기록입니다.")+'</p>'+viewSubjectFilter()+
 '<div class="written-kpis">'+kpi("풀이 문항",solved.length+" / "+scope.length)+kpi("정답",correct+"문항")+kpi("오답",solved.length-correct+"문항")+kpi("정답률",solved.length?Math.round(correct/solved.length*100)+"%":"—")+'</div>'+
 '<progress value="'+solved.length+'" max="'+scope.length+'" aria-label="전체 풀이 진도"></progress>'+
 (canSolve()?button("reset",selectedSubject?"이 과목 다시 풀기":"전체 다시 풀기"):"")+'</section>';

}
async function copy(value){if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);return;}const input=document.createElement("textarea");input.value=value;input.style.position="fixed";input.style.opacity="0";document.body.append(input);input.select();const ok=document.execCommand("copy");input.remove();if(!ok)throw Error("copy");}
async function share(shareProblem){
 const q=current,url=shareUrl(q),message=q.subjectLabel+" "+label(q)+"\n"+q.stem+"\n"+url;
 try{if(shareProblem&&navigator.share){try{await navigator.share({title:q.subjectLabel+" "+label(q),text:q.stem,url});return;}catch(e){if(e.name==="AbortError")return;}}await copy(shareProblem?message:url);if($("#share-status"))$("#share-status").textContent="복사했습니다.";}catch{if($("#share-status"))$("#share-status").textContent="복사에 실패했습니다.";}
}
root.addEventListener("click",async event=>{
 const el=event.target.closest("[data-action],[data-answer-index]");if(!el||el.disabled||saving)return;
 if(el.dataset.answerIndex!==undefined){const a=Number(el.dataset.answerIndex);
  if(!canSolve()||!current||(records.has(current.id)&&!retries.has(current.id)))return;if(drafts.get(current.id)!==a)attemptIds.delete(current.id);drafts.set(current.id,a);root.querySelectorAll("[data-answer-index]").forEach(b=>{const on=Number(b.dataset.answerIndex)===a;b.classList.toggle("is-selected",on);b.setAttribute("aria-pressed",String(on));});$("#submit-answer").disabled=false;return;
 }
 const name=el.dataset.action;
 if(name==="back"){if(await grade())browser.returnToList();return;}
 if(name==="answer-jump"){scrollToQuizAnswer(root);return;}
 if(name==="previous"||name==="next"){const target=index+(name==="next"?1:-1);if(queue[target])openQuestion(queue[target]);else if(name==="next"){if(await grade())browser.returnToList();}return;}
 if(name==="retry"&&canSolve()){retries.add(current.id);drafts.delete(current.id);attemptIds.delete(current.id);openedAt=Date.now();renderQuestion();$("#solve-title").focus();return;}
 if(name==="copy-problem-link"||name==="share-problem"){void share(name==="share-problem");return;}
 if((name==="review-wrong"||name==="wrong-open")&&canSolve()){const items=scopedQuestions().filter(q=>records.has(q.id)&&!isCorrect(q,latest(q)));const q=name==="wrong-open"?byId.get(el.dataset.id):items[0];if(q){for(const item of items){retries.add(item.id);drafts.delete(item.id);}openQuestion(q,items);}return;}
 if(name==="reset"&&canSolve()&&confirm(preview?"선택한 과목의 문제를 다시 검토할까요?":"기존 학습 기록을 보존하고 선택 범위의 문제를 다시 풀까요?")){for(const q of scopedQuestions()){drafts.delete(q.id);attemptIds.delete(q.id);retries.add(q.id);}await renderBank();}
});
document.querySelectorAll("#spring-quiz-nav [data-view]").forEach(b=>b.addEventListener("click",async()=>{
 if(saving)return;
 if(b.dataset.view==="bank"&&current){if(await grade())browser.returnToList();}else await renderView(b.dataset.view);
}));
// Old subject links remain valid; browser Back/Forward restores the shared filter state.
window.addEventListener("hashchange",async()=>{
 const next=hashSubject();
 if(!["","#spring","#bigdata"].includes(location.hash)||next===selectedSubject)return;
 if(!await grade()){history.replaceState(history.state,"",pathname(current?.id));return;}
 current=null;view="bank";browser.clearDetail();
 subjectSelect.value=next;subjectSelect.dispatchEvent(new Event("change",{bubbles:true}));
 await renderBank();
});
if(!preview){try{await loadProgress();}catch{loadFailed=true;}}
if(preview||(!writable&&!loadFailed)){
 const notice=document.createElement("p");notice.className="container bank-status";notice.setAttribute("role","status");
 notice.textContent=preview?"관리자 검토 모드 · 보기 선택과 정답 확인이 가능하며 학생 학습 기록에 저장되지 않습니다.":"조회 전용 계정입니다. 재학생 계정에서 문제를 풀 수 있습니다.";
 $("#spring-quiz-nav").before(notice);
}
await activate();
if(loadFailed){const alert=document.createElement("p");alert.setAttribute("role","alert");alert.className="bank-status";alert.textContent="학습 기록을 불러오지 못했습니다. 새로고침하여 다시 연결해 주세요.";$("#spring-quiz-nav").before(alert);}
initPortalShell().catch(error=>console.error("Major quiz portal initialization failed",error));
