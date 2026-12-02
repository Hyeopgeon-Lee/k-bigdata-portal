import {springQuestions} from "../data/spring-quiz.js?v=20261202-spring-quiz-2";
import {initPortalShell} from "./portal-shell.js?v=20261201-cleanup-2";
import {createQuestionBrowser} from "./question-browser.js?v=20261201-cleanup-2";
import {quizNavigation,quizHeading,quizFeedback,scrollToQuizAnswer} from "./quiz-unified.js?v=20261112-answer-focus-1";

const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const button=(action,label,attrs="",cls="button button-secondary")=>'<button type="button" class="'+cls+'" data-action="'+action+'" '+attrs+'>'+esc(label)+'</button>';
const questions=springQuestions.map((q,i)=>({...q,number:i+1}));
const byId=new Map(questions.map(q=>[q.id,q]));
const weeks=[...new Set(questions.map(q=>q.week))].sort((a,b)=>a-b);
const root=$("#bank-content"),status=$("#bank-status");
const records=new Map(),drafts=new Map(),retries=new Set();
let current=null,queue=[],index=0,view="bank",active=false,mock=null;
const label=q=>q.number+"번 · "+q.week+"주차";
const isCorrect=(q,a)=>a===q.correct_index;
const latest=q=>records.get(q.id);
const shuffled=items=>{const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;};
function grade(){
 if(!current||view==="mock"||!drafts.has(current.id)||(records.has(current.id)&&!retries.has(current.id)))return;
 records.set(current.id,drafts.get(current.id));drafts.delete(current.id);retries.delete(current.id);
}
function pathname(id){
 const url=new URL(location.href);url.hash="#spring";
 if(id)url.searchParams.set("id",id);else{url.searchParams.delete("id");url.searchParams.delete("share");}
 return url;
}
function updateNav(){
 document.querySelectorAll("#spring-quiz-nav [data-view]").forEach(b=>{
  const on=b.dataset.view===(view==="mock"||view==="mock-result"?"mock-lobby":view);
  b.setAttribute("aria-pressed",String(on));b.classList.toggle("button-primary",on);b.classList.toggle("button-secondary",!on);
 });
 $("#spring-quiz-nav").hidden=!active;
 document.body.classList.toggle("is-solving",!!current||view==="mock");
 root.classList.toggle("study-split",!!current);
}
function hideBrowser(){
 $(".question-browser").hidden=true;$("main").classList.remove("qb-browsing");
}
function resetDetail(){
 grade();current=null;queue=[];index=0;browser.clearDetail();
 history.replaceState(history.state,"",pathname(null));
}
function renderBank(restore=false){
 grade();current=null;queue=[];index=0;view="bank";status.textContent="";root.innerHTML="";
 $("#spring").hidden=true;updateNav();browser.show(restore);
}
function renderView(next){
 if(view==="mock"&&!confirm("진행 중인 모의고사를 종료할까요?"))return;
 if(view==="mock")mock=null;
 resetDetail();hideBrowser();view=next;$("#spring").hidden=false;status.textContent="";updateNav();
 if(next==="bank")return renderBank();
 if(next==="random"||next==="mock-lobby")renderSettings(next);
 else if(next==="wrong")renderWrong();
 else if(next==="progress")renderProgress();
 window.scrollTo(0,0);
}
function activate(){
 active=true;if(location.hash!=="#spring"){const url=new URL(location.href);url.hash="#spring";history.replaceState(history.state,"",url);}$("#major-subjects").hidden=true;$("#spring-subject").setAttribute("aria-current","true");
 const id=new URLSearchParams(location.search).get("id");
 if(id&&byId.has(id)){if(!browser.resume(id))openQuestion(byId.get(id),questions);}
 else renderBank();
}
function landing(){
 if(view==="mock")mock=null;grade();active=false;current=null;queue=[];index=0;view="bank";
 hideBrowser();$("#spring").hidden=true;$("#major-subjects").hidden=false;$("#spring-subject").removeAttribute("aria-current");updateNav();
}
const browser=createQuestionBrowser({
 title:"전체 문제",questions,category:()=>"",categoryLabel:()=>"",initialCategory:"",preferInitialCategory:true,
 describe:q=>q.number+"번 · "+q.stem.slice(0,85),
 searchText:q=>[q.number+"번",q.id,q.stem,...q.options].join(" "),
 metaText:q=>label(q)+" · 스프링",
 progressFor:q=>records.has(q.id)?{kind:"done",text:isCorrect(q,latest(q))?"풀이 완료 · 정답":"풀이 완료 · 오답"}:{kind:"unseen",text:"미풀이"},
 openQuestion(q,items){openQuestion(q,items);},
 navigation:{canNavigate:()=>view!=="mock",onRestore(state){if(state.selected)browser.selectCategory("");},onReturn(){if(active)renderBank(true);},onForward(q,items){if(active)openQuestion(q,items);}}
});
const browserSection=$(".question-browser");
browserSection.querySelector(".qb-progress-hint").hidden=true;
// The Spring bank has no category/week search. Keep the shared keyword and progress filters.
const categoryControl=browserSection.querySelector(".qb-categories");
categoryControl.replaceChildren();categoryControl.hidden=true;
browserSection.before($("#spring-quiz-nav"));
function openQuestion(q,items=queue){
 if(!q)return;
 grade();queue=items.length?items:questions;index=queue.findIndex(x=>x.id===q.id);
 if(index<0){queue=[q];index=0;}
 if(view==="mock"||view==="mock-result")view="bank";
 current=q;browser.enterDetail(q.id,queue,view==="wrong"?"review":view==="random"?"random":"bank");hideBrowser();$("#spring").hidden=false;
 updateNav();renderQuestion();$("#solve-title").focus({preventScroll:true});window.scrollTo(0,0);
}
function shareUrl(q){const url=pathname(q.id);url.searchParams.set("share","1");return url.href;}
function reportUrl(q){const url=new URL("help.html",location.href);url.searchParams.set("source","major-quiz");url.searchParams.set("id",q.id);return url.href;}
function renderChoices(q,selected,revealed=false){
 return q.options.map((choice,i)=>'<button type="button" class="ncp-choice written-choice'+(selected===i?" is-selected":"")+(revealed&&i===q.correct_index?" is-answer":"")+(revealed&&i===selected&&i!==q.correct_index?" is-mismatch":"")+'" data-answer-index="'+i+'" aria-pressed="'+(i===selected)+'" '+(revealed?"disabled":"")+'><span class="written-choice-num">'+(i+1)+'</span><span>'+esc(choice)+'</span></button>').join("");
}
function renderQuestion(){
 const q=current,answer=latest(q),revealed=records.has(q.id)&&!retries.has(q.id),selected=revealed?answer:drafts.get(q.id);
 root.innerHTML='<article class="bank-solve">'+quizNavigation({count:(index+1)+" / "+queue.length,listAction:"back",jumpAction:"answer-jump"})+
 quizHeading({title:"스프링 "+q.number+"번",titleId:"solve-title",badges:["전공퀴즈","스프링",q.week+"주차"],actions:[
 {label:"문제 공유",tone:"share",action:"share-problem",ariaLabel:"현재 문제 공유"},
 {label:"링크 복사",tone:"copy",action:"copy-problem-link",ariaLabel:"현재 문제 링크 복사"},
 {label:"오류 신고",tone:"report",href:reportUrl(q),ariaLabel:"현재 스프링 문제 오류 신고"}]})+
 '<p id="share-status" class="share-status" role="status" aria-live="polite"></p><p class="solve-question">'+esc(q.stem)+'</p>'+
 '<form id="answer-form" class="quiz-answer"><label>내가 생각한 정답</label><div class="ncp-options written-options" role="group" aria-label="정답 선택">'+renderChoices(q,selected,revealed)+'</div>'+
 '<div class="quiz-solve-actions" role="group" aria-label="정답 확인"><button type="submit" class="study-open quiz-solve-action quiz-solve-action--answer" id="submit-answer" '+(revealed||selected===undefined?"disabled":"")+'>정답 확인</button></div></form>'+
 '<div id="answer-result">'+(revealed?'<section class="bank-result quiz-results"><h3 tabindex="-1" id="result-heading">정답</h3>'+quizFeedback({label:isCorrect(q,answer)?"정답입니다":"오답입니다",kind:isCorrect(q,answer)?"correct":"incorrect"})+
 '<div class="answer-pair"><div><h4>내 답</h4><pre>'+(answer+1)+'번</pre></div><div><h4>정답</h4><pre>'+(q.correct_index+1)+'번 · '+esc(q.options[q.correct_index])+'</pre></div></div>'+button("retry","다시 풀기")+'</section>':'')+'</div>'+
 '<nav class="study-nav" aria-label="문제 이동">'+button("previous","이전 문제",index===0?"disabled":"")+button("next",index+1<queue.length?"다음 문제":"목록으로")+'</nav></article>';
 $("#answer-form").addEventListener("submit",event=>{event.preventDefault();if(revealed||!drafts.has(q.id))return;grade();renderQuestion();$("#result-heading")?.focus();});
}
function countOptions(n){return [...new Set([5,10,20,n].filter(x=>x<=n&&x>0))].map(x=>'<option value="'+x+'"'+(x===Math.min(10,n)?" selected":"")+'>'+x+'문항</option>').join("");}
function renderSettings(which){
 const exam=which==="mock-lobby";root.innerHTML='<section class="written-dashboard"><h2>'+(exam?"실전 모의고사":"랜덤 스프링 풀이")+'</h2><div class="written-kpis"><article><small>전체 문항</small><strong>'+questions.length+'문항</strong></article><article><small>학습 범위</small><strong>스프링</strong></article></div>'+
 '<section class="bank-empty"><div class="bank-filter-grid"><label>강의 주차<select id="practice-week"><option value="">전체</option>'+weeks.map(w=>'<option value="'+w+'">'+w+'주차</option>').join("")+'</select></label><label>문제 수<select id="practice-count">'+countOptions(questions.length)+'</select></label></div>'+
 button(exam?"start-mock":"start-random",exam?"실전 모의고사 시작":"랜덤 연습 시작","","button button-primary")+'<p id="practice-status" role="status"></p></section></section>';
 $("#practice-week").onchange=()=>{$("#practice-count").innerHTML=countOptions(questions.filter(q=>!$("#practice-week").value||String(q.week)===$("#practice-week").value).length);};
}
function renderWrong(){
 const wrong=questions.filter(q=>records.has(q.id)&&!isCorrect(q,latest(q)));
 root.innerHTML='<section class="wrong-dashboard"><header class="wrong-heading"><div><h2>오답노트</h2><p>현재 페이지에서 틀린 문제를 다시 풀 수 있습니다.</p></div></header>'+
 '<div class="written-kpis"><article><small>미해결 오답</small><strong>'+wrong.length+'문항</strong></article></div>'+
 (wrong.length?button("review-wrong","오답 다시 풀기","","button button-primary")+'<div class="bank-card-grid">'+wrong.map(q=>'<article class="bank-card"><div class="bank-badges"><span class="badge">'+label(q)+'</span></div><h2>'+esc(q.stem)+'</h2>'+button("wrong-open","문제 풀기",'data-id="'+q.id+'"')+'</article>').join("")+'</div>':'<div class="bank-empty"><h3>오답 문제가 없습니다.</h3></div>')+'</section>';
}
function renderProgress(){
 const solved=questions.filter(q=>records.has(q.id)),correct=solved.filter(q=>isCorrect(q,latest(q))).length;
 const kpi=(t,n)=>'<article><small>'+t+'</small><strong>'+n+'</strong></article>';
 root.innerHTML='<section class="written-dashboard"><h2>학습현황</h2><p>현재 페이지의 풀이 기록입니다. 새로고침하면 초기화됩니다.</p>'+
 '<div class="written-kpis">'+kpi("풀이 문항",solved.length+" / "+questions.length)+kpi("정답",correct+"문항")+kpi("오답",solved.length-correct+"문항")+kpi("정답률",solved.length?Math.round(correct/solved.length*100)+"%":"—")+'</div>'+
 '<progress value="'+solved.length+'" max="'+questions.length+'" aria-label="전체 풀이 진도"></progress><h3>주차별 학습현황</h3><div class="written-parts">'+weeks.map(w=>{const qs=questions.filter(q=>q.week===w),done=qs.filter(q=>records.has(q.id)),right=done.filter(q=>isCorrect(q,latest(q))).length;return '<article><h4>'+w+'주차</h4><p>풀이 '+done.length+' / '+qs.length+' · 정답 '+right+'</p><progress value="'+done.length+'" max="'+qs.length+'" aria-label="'+w+'주차 풀이 진도"></progress></article>';}).join("")+'</div>'+
 button("reset","다시 풀기 (풀이 기록 초기화)")+'</section>';
}
function startMock(items){
 mock={items,answers:new Map(),i:0};view="mock";updateNav();renderMock();
}
function renderMock(){
 const {items,answers,i}=mock,q=items[i],a=answers.get(q.id);
 root.innerHTML='<section class="written-dashboard written-mock-screen"><div class="written-mock-top"><h2>실전 모의고사</h2><span>'+answers.size+' / '+items.length+'문항 선택</span></div>'+
 '<progress value="'+answers.size+'" max="'+items.length+'" aria-label="모의고사 진행"></progress><div class="written-question-numbers" aria-label="모의고사 문제 번호">'+items.map((it,n)=>button("mock-pick",String(n+1),'data-index="'+n+'" aria-label="'+(n+1)+'번 문제" aria-pressed="'+(i===n)+'" data-answered="'+answers.has(it.id)+'"')).join("")+'</div>'+
 '<article class="bank-solve mock-question"><h2>'+ (i+1)+'번 · 스프링</h2><p class="solve-question">'+esc(q.stem)+'</p><div class="written-options" role="group" aria-label="정답 선택">'+renderChoices(q,a)+'</div><nav class="study-nav">'+button("mock-previous","이전 문제",i===0?"disabled":"")+button("mock-next","다음 문제",i===items.length-1?"disabled":"")+'</nav></article>'+
 button("mock-submit","시험 제출","","button button-primary")+'</section>';
}
function finishMock(){
 const {items,answers}=mock;
 if(!confirm("시험을 제출할까요? 미선택 문제는 오답 처리됩니다."))return;
 let correct=0;
 for(const q of items){if(answers.has(q.id)){const a=answers.get(q.id);records.set(q.id,a);drafts.delete(q.id);retries.delete(q.id);if(isCorrect(q,a))correct++;}}
 view="mock-result";updateNav();
 root.innerHTML='<section class="written-dashboard mock-result"><h2>모의고사 결과</h2><div class="mock-score-hero"><div><small>점수</small><strong class="mock-score">'+Math.round(correct/items.length*100)+'<small>점</small></strong></div><div class="mock-score-metrics"><div><span>정답</span><strong>'+correct+'</strong></div><div><span>오답</span><strong>'+ (items.length-correct)+'</strong></div><div><span>미선택</span><strong>'+(items.length-answers.size)+'</strong></div></div></div>'+
 '<h3>문제별 결과</h3>'+items.map((q,i)=>{const a=answers.get(q.id),ok=isCorrect(q,a);return '<details class="written-round mock-review-item"><summary><strong>'+(i+1)+'번</strong><span class="mock-review-stem">'+esc(q.stem)+'</span><span class="written-pill '+(ok?"good":"bad")+'">'+(ok?"정답":a===undefined?"미선택":"오답")+'</span></summary><div class="mock-review-body"><p>'+esc(q.stem)+'</p><p>내 답: '+(a===undefined?"미선택":a+1+"번")+'</p><p>정답: '+(q.correct_index+1)+'번 · '+esc(q.options[q.correct_index])+'</p></div></details>';}).join("")+button("mock-restart","모의고사 설정으로")+'</section>';
}
async function copy(value){if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);return;}const input=document.createElement("textarea");input.value=value;input.style.position="fixed";input.style.opacity="0";document.body.append(input);input.select();const ok=document.execCommand("copy");input.remove();if(!ok)throw Error("copy");}
async function share(shareProblem){
 const q=current,url=shareUrl(q),message="스프링 "+label(q)+"\n"+q.stem+"\n"+url;
 try{if(shareProblem&&navigator.share){try{await navigator.share({title:"스프링 "+label(q),text:q.stem,url});return;}catch(e){if(e.name==="AbortError")return;}}await copy(shareProblem?message:url);if($("#share-status"))$("#share-status").textContent="복사했습니다.";}catch{if($("#share-status"))$("#share-status").textContent="복사에 실패했습니다.";}
}
root.addEventListener("click",event=>{
 const el=event.target.closest("[data-action],[data-answer-index]");if(!el||el.disabled)return;
 if(el.dataset.answerIndex!==undefined){const a=Number(el.dataset.answerIndex);
  if(view==="mock"){mock.answers.set(mock.items[mock.i].id,a);renderMock();root.querySelector('[data-answer-index="'+a+'"]')?.focus();return;}
  if(!current||(records.has(current.id)&&!retries.has(current.id)))return;drafts.set(current.id,a);root.querySelectorAll("[data-answer-index]").forEach(b=>{const on=Number(b.dataset.answerIndex)===a;b.classList.toggle("is-selected",on);b.setAttribute("aria-pressed",String(on));});$("#submit-answer").disabled=false;return;
 }
 const name=el.dataset.action;
 if(name==="back"){grade();browser.returnToList();return;}
 if(name==="answer-jump"){scrollToQuizAnswer(root);return;}
 if(name==="previous"||name==="next"){const target=index+(name==="next"?1:-1);if(queue[target])openQuestion(queue[target]);else if(name==="next"){grade();browser.returnToList();}return;}
 if(name==="retry"){retries.add(current.id);drafts.delete(current.id);renderQuestion();$("#solve-title").focus();return;}
 if(name==="copy-problem-link"||name==="share-problem"){void share(name==="share-problem");return;}
 if(name==="start-random"||name==="start-mock"){
  const items=shuffled(questions.filter(q=>!$("#practice-week").value||String(q.week)===$("#practice-week").value)).slice(0,Number($("#practice-count").value));
  if(!items.length){$("#practice-status").textContent="조건에 맞는 문제가 없습니다.";return;}
  if(name==="start-mock")startMock(items);else{for(const q of items){if(records.has(q.id))retries.add(q.id);drafts.delete(q.id);}openQuestion(items[0],items);}return;
 }
 if(name==="mock-pick"||name==="mock-next"||name==="mock-previous"){mock.i=name==="mock-pick"?Number(el.dataset.index):mock.i+(name==="mock-next"?1:-1);renderMock();return;}
 if(name==="mock-submit"){finishMock();return;}
 if(name==="mock-restart"){mock=null;renderView("mock-lobby");return;}
 if(name==="review-wrong"||name==="wrong-open"){const items=questions.filter(q=>records.has(q.id)&&!isCorrect(q,latest(q)));const q=name==="wrong-open"?byId.get(el.dataset.id):items[0];if(q){for(const item of items){retries.add(item.id);drafts.delete(item.id);}openQuestion(q,items);}return;}
 if(name==="reset"&&confirm("현재 풀이를 초기화하고 다시 풀까요?")){records.clear();drafts.clear();retries.clear();mock=null;browser.refresh();renderProgress();}
});
document.querySelectorAll("#spring-quiz-nav [data-view]").forEach(b=>b.addEventListener("click",()=>{
 if(b.dataset.view==="bank"&&current){grade();browser.returnToList();}else renderView(b.dataset.view);
}));
$("#spring-subject").addEventListener("click",e=>{e.preventDefault();if(location.hash!=="#spring"){location.hash="spring";}else activate();});
window.addEventListener("hashchange",()=>{if(location.hash==="#spring"){if(!active)activate();}else if(active)landing();});
if(location.hash==="#spring"||new URLSearchParams(location.search).has("id"))activate();else landing();
initPortalShell().catch(error=>console.error("Major quiz portal initialization failed",error));
