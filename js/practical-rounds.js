import {createPracticeVideo} from "./practical-video.mjs?v=20270102-private-video-2";
import {practicalAnswerFormat} from "./practical-answer-format.mjs?v=20261231-rounds-7";
import {highlightCode} from "./practical-core.js?v=20261227-rounds-6";
import {formatRoundText,stripMatchingQuestionOrdinal} from "./practical-round-text.mjs?v=20270102-round-ordinal-1";
import {quizNavigation,quizHeading,quizDisclosure,quizFeedback,scrollToQuizAnswer} from "./quiz-unified.js?v=20261203-interview-design-1";
import {reviewControls} from "./study-review.js?v=20261201-cleanup-2";
import {createQuestionBrowser} from "./question-browser.js?v=20261201-cleanup-2";
const root=document.querySelector("#bank-content"), nav=document.querySelector("#practical-rounds-nav");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const button=(label,action,attrs="",kind="secondary")=>'<button type="button" class="button button-'+kind+'" data-round-action="'+action+'" '+attrs+'>'+esc(label)+'</button>';
const key=(y,r,n)=>'IND-P-'+y+'-R'+r+'-Q'+String(n).padStart(3,'0');
const title=q=>q.year+"년 "+q.round+"회";
const label=q=>title(q)+" · "+q.number+"번";
const stem=q=>{const text=q.parts.find(p=>p.type==="text");if(!text?.lines?.length)return "";return q.parts[0]===text?[stripMatchingQuestionOrdinal(text.lines[0],q.number),...text.lines.slice(1)].join(" "):text.lines.join(" ");};
const kinds=[["C","C"],["JAVA","Java"],["PYTHON","Python"],["SQL","SQL"],["THEORY","이론·필답형"],["OTHER_CODE","기타 코드"]];
const kindLabels=new Map(kinds);
const kindOf=q=>kindLabels.has(q.question_kind)?q.question_kind:(q.parts.flatMap(p=>p.type==="text"?p.lines:[]).map(s=>String(s).trim().toUpperCase()).find(s=>["C","JAVA","PYTHON","SQL"].includes(s))||(q.parts.some(p=>p.type==="code")?"OTHER_CODE":"THEORY"));
const subjects=q=>kindLabels.get(kindOf(q));
const kindOptions=()=>kinds.filter(([k])=>bank.some(q=>kindOf(q)===k));
const years=()=>[...new Set(rounds.map(r=>r.exam_year))].sort((a,b)=>b-a);
const roundNumbers=()=>[...new Set(rounds.map(r=>r.round_number))].sort((a,b)=>a-b);
const filters={random:{kind:"",year:"",round:""},wrong:{kind:"",year:"",round:""}};
function filterPool(pool,f){return pool.filter(q=>(!f.kind||kindOf(q)===f.kind)&&(!f.year||String(q.year)===f.year)&&(!f.round||String(q.round)===f.round));}
function options(items,selected,all){return '<option value="">'+esc(all)+'</option>'+items.map(([v,l])=>'<option value="'+esc(v)+'"'+(String(v)===selected?' selected':'')+'>'+esc(l)+'</option>').join("");}
function filterControls(prefix){const f=filters[prefix];return '<div class="bank-filter-grid"><label>문제 유형<select id="'+prefix+'-kind" data-kind-filter="'+prefix+'" data-filter-field="kind">'+options(kindOptions(),f.kind,"전체 유형")+'</select></label><label>출제연도<select id="'+prefix+'-year" data-kind-filter="'+prefix+'" data-filter-field="year">'+options(years().map(y=>[y,y+"년"]),f.year,"전체 연도")+'</select></label><label>시험 회차<select id="'+prefix+'-round" data-kind-filter="'+prefix+'" data-filter-field="round">'+options(roundNumbers().map(r=>[r,r+"회"]),f.round,"전체 회차")+'</select></label></div>';}
let randomCount="5";
function countsFor(n){return [...new Set([5,10,20].filter(x=>x<=n).concat(n>0?[n]:[]))].sort((a,b)=>a-b);}
function refreshRandomCount(){const n=filterPool(bank,filters.random).length,el=root.querySelector("#random-count"),choices=countsFor(n);el.replaceChildren(...choices.map(x=>new Option(x===n?x+"문제 (전체)":x+"문제",String(x))));el.value=choices.includes(Number(randomCount))?randomCount:String(choices[0]??"");el.disabled=!n;root.querySelector("[data-round-action=random]").disabled=!n;root.querySelector("#random-available").textContent=n+"문항 선택 가능";}
let rounds=[],bank=[],records=new Map(),browser,view="bank",mode=null,queue=[],index=0,answers={},results={},busy=false,attemptId=null,deadline=0,timer=null,expiredAutoSubmitted=false,videoCapability=false,videoCapabilityHealthy=true,activeMock=null;
const curr=()=>queue[index];
const msg=t=>{const el=root.querySelector("#round-status");if(el)el.textContent=t;};
async function rpc(name,args={}){const {data,error}=await window.portalSupabaseClient.rpc(name,args);if(error)throw error;return data;}
const videos=createPracticeVideo({root,rpc,getToken:async()=>{const {data,error}=await window.portalSupabaseClient.auth.getSession();if(error)throw error;return data?.session?.access_token;}});
async function loadVideoCapability(){
 try{const c=await rpc("portal_practice_video_capabilities");videoCapability=c?.enabled===true;activeMock=videoCapability?c.active_attempt_id??null:null;videoCapabilityHealthy=c?.enabled===true||c?.enabled===false;}
 catch(e){videoCapability=false;videoCapabilityHealthy=["PGRST202","42883"].includes(e?.code);}
}
function videoSlot(q){return videoCapability&&q&&["C","JAVA","PYTHON","SQL"].includes(kindOf(q))?'<div class="practice-video-slot" data-private-video-id="'+esc(q.id)+'"></div>':"";}
async function beginMock(items){
 if(!items.length||busy)return;
 if(!videoCapabilityHealthy){window.alert("모의고사 상태를 확인하지 못했습니다. 다시 시도해 주세요.");return;}
 if(!videoCapability){begin(items[0],items,"mock");return;}
 const id=crypto.randomUUID();busy=true;
 try{
  const data=await rpc("portal_practice_video_mock_start",{p_year:items[0].year,p_round:items[0].round,p_attempt_id:id});
  if(data?.enabled!==true||!Number.isFinite(Date.parse(data.expires_at)))throw Error("mock");
  activeMock=id;videos.stopForMock();begin(items[0],items,"mock",{id,deadline:Date.parse(data.expires_at)});
 }catch{await loadVideoCapability();renderMock();window.alert("모의고사를 시작하지 못했습니다. 진행 중인 시험을 확인해 주세요.");}
 finally{busy=false;}
}
async function cancelMock(id){
 if(!id||busy)return false;busy=true;
 try{const ok=await rpc("portal_practice_video_mock_cancel",{p_attempt_id:id});if(ok!==true)throw Error("cancel");activeMock=null;return true;}
 catch{window.alert("모의고사를 종료하지 못했습니다. 다시 시도해 주세요.");return false;}
 finally{busy=false;}
}

function clearTimer(){if(timer!==null){clearInterval(timer);timer=null;}}
function resetSolve(){videos.close();clearTimer();mode=null;queue=[];index=0;answers={};results={};attemptId=null;deadline=0;expiredAutoSubmitted=false;root.classList.remove("study-split");document.body.classList.remove("is-solving");}
function updateNav(){for(const b of nav.querySelectorAll("[data-view]"))b.setAttribute("aria-pressed",String(b.dataset.view===view));}
async function refreshProgress(){const data=await rpc("portal_practice_round_progress");if(!Array.isArray(data))throw Error("Invalid records");records=new Map(data.map(x=>[key(x.exam_year,x.round_number,x.number),x]));browser?.refresh();}
async function selectView(v){if(busy)return;if(mode==="mock"){if(!confirm("실전 모의고사를 종료할까요?"))return;if(videoCapability&&!await cancelMock(attemptId))return;}resetSolve();view=v;updateNav();const url=new URL(location.href);url.searchParams.delete("id");history.replaceState(history.state,"",url);if(v==="bank"){root.replaceChildren();browser.show(false);}else{document.querySelector(".question-browser").hidden=true;document.querySelector("main").classList.remove("qb-browsing");({random:renderRandom,mock:renderMock,wrong:renderWrong,progress:renderProgress}[v])();window.scrollTo({top:0});}}
function progressFor(q){const r=records.get(q.id);return r?{kind:"done",text:"풀이 "+r.attempts+"회 · "+(r.latest_match?"최근 정답":"최근 오답")+" · "+String(r.latest_at||"").slice(0,10)}:{kind:"unseen",text:"미풀이"};}
function renderRandom(){root.innerHTML='<section class="bank-empty"><h2>랜덤 실기 풀이</h2>'+filterControls("random")+'<div class="bank-filter-grid"><label>문제 수<select id="random-count"></select></label></div><p id="random-available" role="status"></p>'+button("랜덤 연습 시작","random","","primary")+'</section>';refreshRandomCount();}
function renderMock(){videos.close();root.innerHTML='<section class="written-dashboard"><h2>실전 모의고사</h2>'+(activeMock?'<p class="round-status">이전 또는 다른 창에서 시작한 모의고사가 있습니다.</p>'+button("진행 중 시험 종료","cancel-active-mock"):'')+'<div class="written-kpis"><article><small>전체 문항</small><strong>20문항</strong></article><article><small>시험시간</small><strong>150분</strong></article><article><small>등록 회차</small><strong>'+rounds.length+'회</strong></article></div><div class="written-round-list">'+rounds.map((r,i)=>'<article class="written-round"><h3>'+r.exam_year+'년 '+r.round_number+'회</h3><p>20문항 · 150분</p>'+button("실전 모의고사 시작","mock",'data-i="'+i+'"',"primary")+'</article>').join("")+'</div></section>';}
const unresolved=()=>bank.filter(q=>records.has(q.id)&&!records.get(q.id).latest_match);
function renderWrong(){const wrong=filterPool(unresolved(),filters.wrong),recovered=filterPool(bank.filter(q=>records.get(q.id)?.latest_match&&records.get(q.id)?.wrong>0),filters.wrong);root.innerHTML='<section class="wrong-dashboard"><header class="wrong-heading"><div><h2>오답노트</h2><p>틀린 문제를 다시 풀어보세요.</p></div></header>'+filterControls("wrong")+'<div class="written-kpis"><article><small>미해결 오답</small><strong>'+wrong.length+'문항</strong></article><article><small>해결 완료</small><strong>'+recovered.length+'문항</strong></article></div><section class="wrong-list-panel"><h3>오답 문제 목록</h3>'+(wrong.length?button("오답 다시 풀기","wrong-all","","primary"):'<p>미해결 오답이 없습니다.</p>')+'<div class="wrong-items">'+wrong.map(q=>'<article class="wrong-item"><header><span class="wrong-number">'+q.number+'</span><div class="wrong-item-meta"><strong>'+esc(title(q))+'</strong><small>'+esc(subjects(q))+'</small></div><span class="wrong-badge">미해결</span></header><p class="wrong-stem">'+esc(stem(q).slice(0,130))+'</p><div class="wrong-item-footer"><span>오답 '+records.get(q.id).wrong+'회</span>'+button("다시 풀기 →","wrong-one",'data-id="'+q.id+'"')+'</div></article>').join("")+'</div></section></section>';}
function renderProgress(){const solved=bank.filter(q=>records.has(q.id)),right=solved.filter(q=>records.get(q.id).latest_match);root.innerHTML='<section class="written-dashboard written-overview"><h2>학습현황</h2><div class="written-kpis"><article><small>전체 문항</small><strong>'+bank.length+'문항</strong></article><article><small>풀이 완료</small><strong>'+solved.length+'문항</strong></article><article><small>정답</small><strong>'+right.length+'문항</strong></article><article><small>미해결 오답</small><strong>'+unresolved().length+'문항</strong></article></div><h3>유형별 학습 진행</h3><div class="written-round-list">'+kindOptions().map(([k,l])=>{const items=bank.filter(q=>kindOf(q)===k),done=items.filter(q=>records.has(q.id)),correct=done.filter(q=>records.get(q.id).latest_match).length;return '<article class="written-round" data-progress-kind="'+k+'"><h3>'+esc(l)+'</h3><p>풀이 '+done.length+' / '+items.length+'문항 · '+Math.round(100*done.length/items.length)+'%</p><progress value="'+done.length+'" max="'+items.length+'" aria-label="'+esc(l)+' 풀이 진도"></progress><p>최근 정답률 '+(done.length?Math.round(100*correct/done.length)+"%":"미풀이")+' · 미해결 오답 '+(done.length-correct)+'문항</p></article>';}).join("")+'</div><h3>회차별 학습 진행</h3><div class="written-round-list">'+rounds.map(r=>{const count=solved.filter(q=>q.year===r.exam_year&&q.round===r.round_number).length;return '<article class="written-round"><h3>'+r.exam_year+'년 '+r.round_number+'회</h3><p>'+count+' / 20문항</p><progress value="'+count+'" max="20" aria-label="풀이 진도"></progress></article>';}).join("")+'</div></section>';}
function shuffle(items){items=[...items];for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;}
function begin(q,items,newMode="study",server=null){if(!q)return;resetSolve();mode=newMode;queue=items;index=queue.indexOf(q);attemptId=server?.id??crypto.randomUUID();document.body.classList.add("is-solving");document.querySelector(".question-browser").hidden=true;document.querySelector("main").classList.remove("qb-browsing");if(newMode==="study")browser.enterDetail(q.id,queue,view);if(newMode==="mock"){deadline=server?.deadline??Date.now()+150*60*1000;timer=setInterval(updateTimer,1000);}renderQuestion();document.querySelector("#solve-title")?.focus({preventScroll:true});window.scrollTo({top:0,behavior:"auto"});}
function renderParts(parts,questionNumber){const language=parts.flatMap(p=>p.type==="text"?p.lines:[]).find(x=>["C","JAVA","PYTHON","SQL"].includes(x));return parts.map((p,i)=>{
 if(p.type==="code"&&Array.isArray(p.lines))return '<div class="code-scroll round-code round-code--highlighted" tabindex="0" role="region" aria-label="'+esc(language||"")+' 문제 코드"><pre><code>'+highlightCode(p.lines.join("\n"),language)+'</code></pre></div>';
 if(p.type==="table"&&Array.isArray(p.rows))return '<div class="round-table-wrap" tabindex="0" role="region" aria-label="문제 표"><table class="round-table"><tbody>'+p.rows.map((row,i)=>'<tr>'+row.map(c=>i===0&&p.rows.length>1?'<th scope="col">'+esc(c)+'</th>':'<td>'+esc(c)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
 if(p.type==="text"&&Array.isArray(p.lines))return formatRoundText(p.lines,i===0?questionNumber:undefined).map(g=>g.kind==="output"?'<div class="code-scroll round-code" tabindex="0" role="region" aria-label="문제 실행 화면"><pre class="round-output">'+esc(g.text)+'</pre></div>':'<p class="solve-question round-text round-text--'+g.kind+'">'+esc(g.text)+'</p>').join("");throw Error("Invalid part");
}).join("");}
function remember(){const el=root.querySelector("#round-answer");if(el&&curr())answers[curr().id]=el.value;}
function updateTimer(){if(!deadline)return;const t=root.querySelector("#round-timer"),left=Math.max(0,Math.ceil((deadline-Date.now())/1000));if(t)t.textContent=[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(x=>String(x).padStart(2,"0")).join(":");if(!left){clearTimer();if(mode==="mock"&&!busy&&!expiredAutoSubmitted){expiredAutoSubmitted=true;remember();void submit(true);}}}
function linkFor(q){const url=new URL("practical-rounds.html",location.href);url.searchParams.set("id",q.id);return url.href;}
function reportUrl(q){const url=new URL("help.html",location.href);url.searchParams.set("source","practical-rounds");url.searchParams.set("id",q.id);return url.href;}
async function copyText(value){if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);return;}const input=document.createElement("textarea");input.value=value;input.style.position="fixed";input.style.opacity="0";document.body.append(input);input.select();const ok=document.execCommand("copy");input.remove();if(!ok)throw Error("copy");}
async function shareLink(share){const q=curr();if(!q||mode!=="study")return;const url=linkFor(q),status=root.querySelector("#share-status");if(share&&navigator.share){try{await navigator.share({title:"정보처리산업기사 실기",url});if(status)status.textContent="문제 링크를 공유했습니다.";return;}catch(e){if(e.name==="AbortError")return;}}try{await copyText(url);if(status)status.textContent="문제 링크를 복사했습니다.";}catch{if(status)status.textContent="링크 복사에 실패했습니다.";}}
function cleanAnswer(x){return x.reviewed_answer??x.original_answer??x.answer;}
function explain(x){return x.explanation?quizDisclosure("해설",'<section class="beginner-section beginner-why"><p class="beginner-kicker">왜 이 답인가?</p><p class="beginner-explanation">'+esc(x.explanation).replace(/\n/g,"<br>")+'</p></section>',{open:true}):"";}
function answerPanel(x,q){return '<section class="bank-result quiz-results"><h3 tabindex="-1" id="result-heading">정답·해설</h3>'+quizFeedback({label:x.matches?"정답입니다":"오답입니다",kind:x.matches?"correct":"incorrect"})+'<div class="answer-pair"><div><h4>내 답</h4><pre>'+esc(x.submitted||"미응답")+'</pre></div><div><h4>정답</h4><pre>'+esc(cleanAnswer(x))+'</pre></div></div>'+explain(x)+videoSlot(q)+reviewControls()+button("다시 풀기","retry")+'</section>';}
function renderQuestion(){videos.close();const q=curr(),result=results[q.id],format=practicalAnswerFormat(q.answer_format);if(mode!=="mock"){const url=new URL(location.href);url.searchParams.set("id",q.id);history.replaceState(history.state,"",url);}
 root.classList.add("study-split");
 root.innerHTML='<article class="bank-solve round-detail">'+quizNavigation({count:(index+1)+" / "+queue.length,listAction:"round-list",jumpAction:"round-jump"})+
 quizHeading({title:"정보처리산업기사 "+label(q),titleId:"solve-title",badges:["기출문제",subjects(q),title(q)],actions:mode==="study"?[{label:"문제 공유",tone:"share",action:"share-problem",ariaLabel:"현재 문제 링크 공유"},{label:"링크 복사",tone:"copy",action:"copy-problem-link",ariaLabel:"현재 문제 링크 복사"},{label:"오류 신고",tone:"report",href:reportUrl(q),ariaLabel:"현재 실기문제 오류 신고"}]:[]})+
 '<p id="share-status" class="share-status" role="status" aria-live="polite"></p>'+
 (mode==="mock"?'<p class="round-time">남은 시간 <span id="round-timer"></span></p>':'')+renderParts(q.parts,q.number)+
 '<form id="answer-form" class="quiz-answer"><label for="round-answer">내가 생각한 정답</label>'+(format.guide?'<p id="round-answer-format" class="round-status">'+esc(format.guide)+'</p>':"")+'<textarea id="round-answer" maxlength="10000" placeholder="'+esc(format.placeholder)+'" rows="'+Math.max(3,format.placeholder.split("\n").length,format.placeholder.length>60?4:0)+'" autocomplete="off" autocapitalize="off" spellcheck="false" '+(format.guide?'aria-describedby="round-answer-format" ':"")+(result?'readonly':'')+'>'+esc(answers[q.id]??"")+'</textarea>'+
 (mode==="study"?'<div class="quiz-solve-actions" role="group" aria-label="문제 풀이 도움말"><button type="button" class="quiz-solve-action quiz-solve-action--hint" data-round-action="hint" aria-controls="solve-hint" aria-expanded="false">힌트 보기</button><button type="submit" class="study-open quiz-solve-action quiz-solve-action--answer" id="submit-answer" aria-controls="answer-result" aria-expanded="'+Boolean(result)+'">'+(result?"정답·해설 접기":"정답·해설 보기")+'</button></div>':'')+
 '<p id="round-status" class="round-status" role="status"></p></form>'+
 (mode==="study"?'<section id="solve-hint" class="quiz-solve-panel" hidden><h3>힌트</h3><p>'+esc(q.hint||"")+'</p></section>':'')+
 '<div id="answer-result">'+(result?answerPanel(result,q):"")+'</div>'+
 '<nav class="study-nav">'+button("이전 문제","prev",index===0?"disabled":"")+button(index===queue.length-1&&mode==="study"?"학습 완료":"다음 문제","next",index===queue.length-1&&mode==="mock"?"disabled":"","primary")+'</nav>'+
 (mode==="mock"?'<div class="written-question-numbers round-questions">'+queue.map((x,i)=>button(x.number+"번","pick",'data-i="'+i+'" aria-pressed="'+(index===i)+'" data-answered="'+Boolean(answers[x.id]?.trim())+'"')).join("")+'</div>'+button("전체 제출","submit","","primary"):'')+'</article>';
 if(mode==="study"){const side=document.createElement("aside");side.className="study-side-list";side.innerHTML='<h2>문제 목록</h2><p>풀이 '+queue.filter(x=>records.has(x.id)).length+' / '+queue.length+'문항</p><progress value="'+queue.filter(x=>records.has(x.id)).length+'" max="'+queue.length+'"></progress><div role="list">'+queue.map((x,i)=>'<button type="button" data-round-action="pick" data-i="'+i+'" '+(i===index?'aria-current="true"':'')+'>'+esc(label(x))+' '+(records.has(x.id)?'✓':'')+'</button>').join("")+'</div>';root.prepend(side);}
 if(result){const review=root.querySelector(".study-review");if(review){for(const b of review.querySelectorAll("[data-grade]")){b.disabled=true;b.setAttribute("aria-pressed",String(b.dataset.grade===(result.matches?"correct":"incorrect")));}review.querySelector('[role="status"]').textContent="자동 채점 · "+(result.matches?"정답":"오답");}}
 if(mode==="mock")updateTimer();else if(result)void videos.mount(videoCapability);
}
async function submit(auto=false){if(busy||!curr()||!mode)return;remember();const q=curr();if(mode==="study"&&!String(answers[q.id]??"").trim()){msg("답안을 입력해 주세요.");return;}
 const payload=mode==="mock"?Object.fromEntries(queue.map(x=>[x.number,answers[x.id]??""])):{[q.number]:answers[q.id]};
 if(mode==="mock"&&!auto&&Object.values(payload).some(v=>!v.trim())&&!confirm("공란이 있습니다. 현재 답안으로 제출할까요?"))return;
 busy=true;root.querySelectorAll("button,textarea").forEach(e=>e.disabled=true);msg("채점 중입니다.");
 try{const r=await rpc("portal_practice_round_submit",{p_year:q.year,p_round:q.round,p_mode:mode,p_attempt_id:attemptId,p_answers:payload});if(!r||!Array.isArray(r.items)||r.items.length!==(mode==="mock"?20:1))throw Error("Invalid result");
 for(const item of r.items)results[key(q.year,q.round,item.number)]=item;
 attemptId=crypto.randomUUID();document.dispatchEvent(new CustomEvent("portal-learning-sync",{detail:{state:"saved"}}));await refreshProgress().catch(()=>{});busy=false;if(mode==="mock"){activeMock=null;clearTimer();renderResult(r);}else{renderQuestion();root.querySelector("#result-heading")?.focus({preventScroll:true});}
 }catch{busy=false;renderQuestion();msg("제출하지 못했습니다. 같은 답안으로 다시 시도해 주세요.");}
}
function renderResult(r){videos.close();mode="result";root.classList.remove("study-split");root.innerHTML='<section class="written-dashboard"><h2>'+esc(title(queue[0]))+' · 실전 결과</h2><div class="written-kpis"><article><small>정답</small><strong>'+r.matched+' / '+r.total+'</strong></article><article><small>오답</small><strong>'+(r.total-r.matched)+'문항</strong></article><article><small>정답률</small><strong>'+Math.round(100*r.matched/r.total)+'%</strong></article></div><div class="round-review">'+r.items.map(x=>'<details class="written-round"><summary>'+x.number+'번 · '+(x.matches?"정답":"오답")+'</summary><div class="answer-pair"><div><h4>내 답</h4><p class="round-answer-text">'+esc(x.submitted||"미응답")+'</p></div><div><h4>정답</h4><p class="round-answer-text">'+esc(cleanAnswer(x))+'</p></div></div>'+renderParts(queue[x.number-1].parts,x.number)+explain(x)+videoSlot(queue[x.number-1])+'</details>').join("")+'</div>'+button("문제 목록","back","","primary")+'</section>';void videos.mount(videoCapability);}
function move(target){remember();if(target>=queue.length){selectView(view);return;}if(target<0)return;index=target;if(mode==="study"){attemptId=crypto.randomUUID();browser.enterDetail(curr().id,queue,view);}renderQuestion();document.querySelector("#solve-title")?.focus({preventScroll:true});window.scrollTo({top:0});}
root.addEventListener("submit",e=>{e.preventDefault();if(mode==="study"){const q=curr();if(results[q.id]){const panel=root.querySelector("#answer-result"),b=root.querySelector("#submit-answer");panel.hidden=!panel.hidden;if(panel.hidden)videos.close();b.textContent=panel.hidden?"정답·해설 보기":"정답·해설 접기";b.setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden){void videos.mount(videoCapability);root.querySelector("#result-heading")?.focus({preventScroll:true});}}else void submit();}});
root.addEventListener("click",e=>{const shared=e.target.closest("[data-action]")?.dataset.action;if(shared==="share-problem"||shared==="copy-problem-link"){if(!busy)void shareLink(shared==="share-problem");return;}if(shared==="round-jump"){scrollToQuizAnswer(root);return;}if(shared==="round-list"){if(view==="bank"&&mode==="study")browser.returnToList();else selectView(view);return;}const b=e.target.closest("[data-round-action]");if(!b||busy)return;const a=b.dataset.roundAction;
 if(a==="retry"){const q=curr();delete results[q.id];delete answers[q.id];attemptId=crypto.randomUUID();renderQuestion();root.querySelector("#round-answer")?.focus();return;}
 if(a==="hint"){const h=root.querySelector("#solve-hint");h.hidden=!h.hidden;b.textContent=h.hidden?"힌트 보기":"힌트 닫기";b.setAttribute("aria-expanded",String(!h.hidden));}
 if(a==="prev")move(index-1);if(a==="next")move(index+1);if(a==="pick")move(Number(b.dataset.i));if(a==="submit")void submit();if(a==="back")selectView("bank");if(a==="reload")location.reload();
 if(a==="mock"){const r=rounds[Number(b.dataset.i)],items=bank.filter(q=>q.year===r.exam_year&&q.round===r.round_number);void beginMock(items);}
 if(a==="cancel-active-mock"){if(confirm("진행 중 시험을 종료할까요?"))void cancelMock(activeMock).then(ok=>{if(ok)renderMock();});}
 if(a==="random"){const n=Number(root.querySelector("#random-count").value),items=shuffle(filterPool(bank,filters.random)).slice(0,n);if(items.length)begin(items[0],items);}
 if(a==="wrong-all"||a==="wrong-one"){const items=filterPool(unresolved(),filters.wrong);begin(a==="wrong-all"?items[0]:items.find(q=>q.id===b.dataset.id),items);}
});
root.addEventListener("change",e=>{const el=e.target,prefix=el.dataset.kindFilter,field=el.dataset.filterField;if(el.id==="random-count"){randomCount=el.value;return;}if(!filters[prefix]||!["kind","year","round"].includes(field))return;filters[prefix][field]=el.value;if(prefix==="random")refreshRandomCount();else{renderWrong();root.querySelector("#wrong-"+field)?.focus({preventScroll:true});}});
nav.addEventListener("click",e=>{const b=e.target.closest("[data-view]");if(b&&browser)selectView(b.dataset.view);});
window.addEventListener("pagehide",()=>{videos.close();clearTimer();bank=[];queue=[];records.clear();root.replaceChildren();document.querySelector(".question-browser")?.replaceChildren();});
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
async function init(){
 const requested=new URLSearchParams(location.search).get("id");
 await loadVideoCapability();
 rounds=await rpc("portal_practice_round_list");if(!Array.isArray(rounds))throw Error("Invalid rounds");
 const sets=await Promise.all(rounds.map(async r=>{const data=await rpc("portal_practice_round_questions",{p_year:r.exam_year,p_round:r.round_number});if(!Array.isArray(data)||data.length!==20||data.some((q,i)=>q.number!==i+1||!Array.isArray(q.parts)))throw Error("Invalid questions");return data.map(q=>({...q,year:r.exam_year,round:r.round_number,id:key(r.exam_year,r.round_number,q.number)}));}));bank=sets.flat();await refreshProgress();
 const saved=history.state?.questionBrowser;
 if(saved&&saved.secondary&&!kindLabels.has(saved.secondary)){history.replaceState({...history.state,questionBrowser:{...saved,secondary:"",additional:"",page:0}},"");}
 browser=createQuestionBrowser({title:"전체 문제",questions:bank,navigation:{canNavigate:()=>mode!=="mock"&&!busy,onReturn:()=>selectView("bank"),onForward:(q,items)=>{view="bank";updateNav();begin(q,items);}},category:q=>String(q.year),categoryLabel:y=>y+"년",secondaryFilter:{label:"문제 유형 (전체 문항 수)",categoryLabel:"출제연도",options:kindOptions().map(([k,l])=>({value:k,label:l+" ("+bank.filter(q=>kindOf(q)===k).length+")"})),matches:(q,k)=>kindOf(q)===k},additionalFilter:{label:"시험 회차",options:roundNumbers().map(r=>({value:String(r),label:r+"회"})),matches:(q,r)=>String(q.round)===r},describe:q=>q.number+"번 · "+stem(q).slice(0,85),searchText:q=>[q.id,label(q),subjects(q),...q.parts.flatMap(p=>p.lines||p.rows?.flat()||[])].join(" "),metaText:q=>label(q)+" · "+subjects(q),progressFor,openQuestion:(q,items)=>begin(q,items)});
 document.querySelector(".question-browser").before(nav);
 document.querySelector("#qb-additional-select option[value=\"\"]").textContent="전체 회차";
 document.querySelector(".qb-progress-hint").hidden=true;
 const q=bank.find(q=>q.id===requested);if(q){updateNav();begin(q,bank);}else selectView("bank");
}
init().catch(()=>{root.innerHTML='<div class="bank-empty"><h2>자료를 불러오지 못했습니다.</h2><p>학습 권한을 확인하거나 다시 시도해 주세요.</p>'+button("다시 시도","reload")+'</div>';});
