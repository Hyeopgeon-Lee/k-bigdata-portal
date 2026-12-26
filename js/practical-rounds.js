import {quizNavigation,quizHeading,quizFeedback,scrollToQuizAnswer} from "./quiz-unified.js?v=20261203-interview-design-1";
const root=document.querySelector("#private-round-root");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const btn=(label,action,kind="secondary",extra="")=>'<button type="button" class="button button-'+kind+'" data-round-action="'+action+'" '+extra+'>'+esc(label)+'</button>';
let rounds=[],round=null,questions=[],mode=null,index=0,answers={},results={},busy=false,attemptId=null,deadline=0,timer=null,request=0,expiredAutoSubmitted=false;
const title=r=>r.exam_year+"년 "+r.round_number+"회";
const message=msg=>{const status=root.querySelector("#round-status");if(status)status.textContent=msg;};
const rpc=async(name,args={})=>{
 const db=window.portalSupabaseClient;
 if(!db||typeof db.rpc!=="function")throw Error("DB unavailable");
 const {data,error}=await db.rpc(name,args);
 if(error)throw error;
 return data;
};
function clearTimer(){if(timer!==null){clearInterval(timer);timer=null;}}
function clearState(){clearTimer();round=null;questions=[];mode=null;index=0;answers={};results={};attemptId=null;deadline=0;expiredAutoSubmitted=false;}
function errorView(){clearState();root.innerHTML='<section class="round-card"><h2>실기 학습 자료</h2><p>이용 권한을 확인할 수 없거나 자료를 불러오지 못했습니다.</p>'+btn("다시 시도","reload")+'</section>';}
async function loadList(){
 const seq=++request;clearState();root.innerHTML='<p role="status">회차를 불러오고 있습니다.</p>';
 try{
  const data=await rpc("portal_practice_round_list");
  if(seq!==request)return;
  if(!Array.isArray(data))throw Error("Invalid list");
  rounds=data;renderList();
 }catch{if(seq===request)errorView();}
}
function renderList(){
 root.innerHTML='<div class="round-list">'+(rounds.length?rounds.map((r,i)=>'<article class="round-card"><h2>'+esc(title(r))+'</h2><p>정보처리산업기사 실기 · '+esc(r.question_count)+'문항 · 풀이 '+esc(r.solved_count??0)+'문항</p><div class="round-buttons">'+btn("회차별 학습","study","primary",'data-i="'+i+'"')+btn("실전 모의고사","mock","secondary",'data-i="'+i+'"')+'</div></article>').join(""):'<article class="round-card"><p>등록된 회차가 없습니다.</p></article>')+'</div><p class="round-status">복원 자료의 문제와 제공 정답을 기준으로 학습합니다.</p>';
}
async function startRound(i,newMode){
 if(!rounds[i])return;
 const seq=++request;clearState();round=rounds[i];mode=newMode;
 root.innerHTML='<p role="status">문제지를 불러오고 있습니다.</p>';
 try{
  const data=await rpc("portal_practice_round_questions",{p_year:round.exam_year,p_round:round.round_number});
  if(seq!==request)return;
  if(!Array.isArray(data)||data.length!==20||data.some((q,i)=>q.number!==i+1||!Array.isArray(q.parts)))throw Error("Invalid question set");
  questions=data;attemptId=crypto.randomUUID();
  if(mode==="mock"){deadline=Date.now()+150*60*1000;renderQuestion();timer=setInterval(updateTimer,1000);}
  else renderStudyList();
 }catch{if(seq===request)errorView();}
}
function renderStudyList(){
 root.innerHTML='<section class="round-card"><h2>'+esc(title(round))+' · 회차별 학습</h2><p>원하는 문제 번호를 선택하세요.</p><div class="round-questions">'+questions.map((q,i)=>btn(q.number+"번"+(results[q.number]?" ✓":""),"pick",results[q.number]?"primary":"secondary",'data-i="'+i+'"')).join("")+'</div>'+btn("회차 목록","back")+'</section>';
}
function renderParts(parts){
 return parts.map(p=>{
  if(p.type==="code"&&Array.isArray(p.lines))return '<pre class="round-code"><code>'+esc(p.lines.join("\n"))+'</code></pre>';
  if(p.type==="table"&&Array.isArray(p.rows))return '<div class="round-table-wrap" tabindex="0" role="region" aria-label="문제 표"><table class="round-table"><tbody>'+p.rows.map((r,i)=>'<tr>'+r.map(c=>i===0&&p.rows.length>1?'<th scope="col">'+esc(c)+'</th>':'<td>'+esc(c)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
  if(p.type==="text"&&Array.isArray(p.lines))return '<div class="round-text">'+esc(p.lines.join("\n"))+'</div>';
  throw Error("Invalid question part");
 }).join("");
}
function remember(){const field=root.querySelector("#round-answer");if(field&&questions[index])answers[questions[index].number]=field.value;}
function updateTimer(){if(!deadline)return;const t=root.querySelector("#round-timer");const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));if(t)t.textContent=[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(x=>String(x).padStart(2,"0")).join(":");if(!left){clearTimer();if(mode==="mock"&&!busy&&!expiredAutoSubmitted){expiredAutoSubmitted=true;remember();void submit(true);}}}
function renderQuestion(){
 const q=questions[index];if(!q)return;const result=results[q.number];
 const time=mode==="mock"?'<p class="round-time" role="status">남은 시간 <span id="round-timer"></span></p>':'';
 root.innerHTML='<article class="round-card round-detail">'+quizNavigation({count:q.number+" / "+questions.length,listAction:"round-list",jumpAction:"round-jump"})+
 quizHeading({title:title(round)+" · "+q.number+"번",badges:["정보처리산업기사","실기"]})+time+renderParts(q.parts)+
 '<form class="quiz-answer" id="round-answer-form"><label for="round-answer">내가 생각한 정답</label><textarea id="round-answer" maxlength="10000" '+(busy?'disabled':'')+'>'+esc(answers[q.number]??"")+'</textarea>'+
 (mode==="study"?btn("정답 확인","submit","primary"):'<p class="round-status">제출 전에는 정답이 표시되지 않습니다.</p>')+
 '<p id="round-status" class="round-status" role="status"></p></form>'+
 (result?quizFeedback({label:result.matches?"정답 일치":"정답 비교 필요",kind:result.matches?"correct":"neutral"})+'<p class="round-answer-text"><strong>제공 정답:</strong> '+esc(result.answer)+'</p><p class="round-status">표기 차이와 부분점수는 직접 비교하세요.</p>':'')+
 '<div class="round-buttons">'+btn("이전 문제","prev","secondary",index===0?"disabled":"")+btn("다음 문제","next","primary",index===questions.length-1?"disabled":"")+(mode==="mock"?btn("전체 제출","submit","primary"):"")+'</div>'+
 (mode==="mock"?'<div class="round-questions" aria-label="문항 이동">'+questions.map((x,i)=>btn(x.number+"번","pick",i===index?"primary":"secondary",'data-i="'+i+'"')).join("")+'</div>':'')+'</article>';
 if(mode==="mock")updateTimer();
}
async function submit(auto=false){
 if(busy||!round||!mode)return;remember();
 const q=questions[index];if(mode==="study"&&!String(answers[q.number]??"").trim()){message("답안을 입력해 주세요.");return;}
 const payload=mode==="mock"?Object.fromEntries(questions.map(x=>[x.number,answers[x.number]??""])):{[q.number]:answers[q.number]};
 if(mode==="mock"&&!auto&&Object.values(payload).some(v=>!v.trim())&&!confirm("공란이 있습니다. 현재 답안으로 제출할까요?"))return;
 busy=true;const seq=request;const token=attemptId;
 root.querySelectorAll("button,textarea").forEach(e=>e.disabled=true);
 message("채점 중입니다.");
 try{
  const r=await rpc("portal_practice_round_submit",{p_year:round.exam_year,p_round:round.round_number,p_mode:mode,p_attempt_id:token,p_answers:payload});
  if(seq!==request)return;
  if(!r||!Array.isArray(r.items)||r.items.length!==(mode==="mock"?20:1))throw Error("Invalid result");
  for(const item of r.items)results[item.number]=item;
  attemptId=crypto.randomUUID();
  if(mode==="mock"){clearTimer();renderResult(r);}
  else{busy=false;renderQuestion();}
 }catch{if(seq===request){busy=false;renderQuestion();message("제출하지 못했습니다. 같은 답안으로 다시 시도해 주세요.");}}
 finally{busy=false;}
}
function renderResult(r){
 mode="result";
 root.innerHTML='<section class="round-card"><h2>'+esc(title(round))+' · 실전 결과</h2><p><strong>제공 정답과 일치: '+esc(r.matched)+' / '+esc(r.total)+'</strong></p><p class="round-status">공식 점수가 아닌 문자열 비교 결과입니다. 동의어·부분점수는 직접 검토하세요.</p><div class="round-review">'+r.items.map(x=>'<details><summary>'+esc(x.number)+'번 · '+(x.matches?"정답 일치":"직접 확인")+'</summary><p class="round-answer-text"><strong>제출 답안:</strong> '+esc(x.submitted)+'</p><p class="round-answer-text"><strong>제공 정답:</strong> '+esc(x.answer)+'</p>'+renderParts(questions[x.number-1].parts)+'</details>').join("")+'</div><div class="round-buttons">'+btn("회차 목록","back","primary")+'</div></section>';
}
root.addEventListener("submit",e=>{e.preventDefault();if(mode==="study")void submit();});
root.addEventListener("click",e=>{
 const shared=e.target.closest("[data-action]");
 if(shared?.dataset.action==="round-jump"){scrollToQuizAnswer(root);return;}
 if(shared?.dataset.action==="round-list"){if(busy)return;if(mode==="mock"&&!confirm("실전 모의고사를 종료하고 회차 목록으로 돌아갈까요?"))return;if(mode==="study")renderStudyList();else void loadList();return;}
 const b=e.target.closest("[data-round-action]");if(!b||busy)return;
 const a=b.dataset.roundAction;
 if(a==="reload"||a==="back")void loadList();
 if(a==="study"||a==="mock")void startRound(Number(b.dataset.i),a);
 if(a==="pick"||a==="prev"||a==="next"){remember();index=a==="pick"?Number(b.dataset.i):index+(a==="prev"?-1:1);if(mode==="study")attemptId=crypto.randomUUID();renderQuestion();root.scrollIntoView({block:"start"});}
 if(a==="submit")void submit();
});
window.addEventListener("pagehide",()=>{++request;clearState();rounds=[];root.replaceChildren();});
window.addEventListener("pageshow",event=>{if(event.persisted)location.reload();});
void loadList();
