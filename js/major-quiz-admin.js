import {bigdataQuestions} from "../data/bigdata-quiz.js?v=20261207-bigdata-1";
import {springQuestions} from '../data/spring-quiz.js?v=20261202-spring-quiz-2';
import {esc,table as readyTable} from './ready-common.mjs?v=20261201-cleanup-2';
const table=(heads,rows,extra='')=>readyTable(heads,rows).replace('class="ready-scroll"','class="learn-table-wrap"').replace('class="ready-table"','class="learn-table '+extra+'"');
const root=document.querySelector('#major-quiz-teacher'),ui=window.portalAdminUI,db=window.portalSupabaseClient;
if(window.portalAdminAllowed!==true)throw Error('ADMIN_SESSION_REQUIRED');
const subjects={spring:{label:'스프링',questions:springQuestions},bigdata:{label:'빅데이터 처리 기술',questions:bigdataQuestions}};
const rate=(a,b)=>b?Math.round(1000*a/b)/10:null;
const formatRate=(a,b)=>b?rate(a,b)+'%':'—';
const fmtTime=sec=>Math.floor(sec/3600)+'시간 '+Math.floor(sec/60)%60+'분';
const questionLabel=(id)=>{const n=(subjects[filters?.subject||"spring"].questions).findIndex(q=>q.id===id);return n>=0?(n+1)+'번':id};
const $=s=>root.querySelector(s);
const pageSize=10,detailPageSize=25;
let active=false,sequence=0,detailSequence=0,selected=null,filters=null,students=[],questions=[],questionPage=0,questionCount=0;
export function quizPeriod(mode,now=Date.now()){
 const local=new Date(now+32400000),y=local.getUTCFullYear(),m=local.getUTCMonth(),d=local.getUTCDate(),dow=(local.getUTCDay()+6)%7;
 const start=mode==='all'?null:new Date(Date.UTC(y,m,mode==='week'?d-dow:1)-32400000).toISOString();
 return {start,end:new Date(now).toISOString()};
}
function initialize(){
 root.innerHTML='<section class="learn-section"><div class="learning-section-head"><h2>전공퀴즈 학습통계</h2><button type="button" class="study-outline learning-refresh" id="mq-refresh">조회</button></div><div class="learning-filters learning-filters--two"><label>전공과목<select id="mq-subject">'+Object.entries(subjects).map(([k,s])=>'<option value="'+k+'">'+esc(s.label)+'</option>').join('')+'</select></label><label>조회 기간<select id="mq-period"><option value="week">이번 주</option><option value="month">이번 달</option><option value="all">전체 누적</option></select></label></div><p id="mq-status" class="learn-status" role="status" aria-live="polite"></p><div id="mq-kpis"></div><div class="learning-grade-chart-grid"><div id="mq-daily"></div><div id="mq-rate"></div></div></section><section class="learn-section"><h2>학생별 학습현황</h2><p id="mq-student-note"></p><div id="mq-students"></div></section><section class="learn-section"><h2>문항별 정답률</h2><div id="mq-weak"></div><div id="mq-questions"></div><nav id="mq-question-pager" class="learning-pager" aria-label="문항별 통계 페이지" hidden><button type="button" class="study-outline" id="mq-question-prev">이전</button><span id="mq-question-count" role="status" aria-live="polite"></span><button type="button" class="study-outline" id="mq-question-next">다음</button></nav></section>';
 for(const sel of ['#mq-subject','#mq-period'])$(sel).addEventListener('change',reset);
 $('#mq-refresh').addEventListener('click',load);
 $('#mq-question-prev').addEventListener('click',()=>renderQuestions(questionPage-1));
 $('#mq-question-next').addEventListener('click',()=>renderQuestions(questionPage+1));
 ui.onGrade(()=>{if(window.portalLearningTabs?.isActive('major'))reset()});
 root.addEventListener('click',e=>{
  const btn=e.target.closest('[data-mq-student],[data-mq-page]');if(!btn)return;
  if(btn.hasAttribute('data-mq-student'))toggleStudent(Number(btn.dataset.mqStudent));
  else if(selected!==null)void detail(Number(btn.dataset.mqPage));
 });
}
function studentList(){
 $('#mq-students').innerHTML=students.length?'<ul class="learning-student-list">'+students.map((s,i)=>'<li class="learning-student-item"><div class="learning-student-row"><div class="learning-student-name"><strong>'+esc(s.full_name)+'</strong><small>'+esc(s.academic_year)+'학년</small>'+(Number(s.attempts)===0?'<span class="learning-status-badge">미참여</span>':'')+'</div><div class="learning-student-metrics"><span>진도 <b>'+esc(s.solved)+'/'+questionCount+'</b></span><span>정답률 <b>'+formatRate(Number(s.correct),Number(s.attempts))+'</b></span></div><button type="button" class="study-outline learning-detail-toggle" data-mq-student="'+i+'" aria-label="'+esc(s.full_name)+' 상세" aria-expanded="false" aria-controls="mq-student-panel-'+i+'">상세 <span aria-hidden="true">⌄</span></button></div><div id="mq-student-panel-'+i+'" class="learning-student-detail" hidden></div></li>').join('')+'</ul>':'<p class="learning-empty">해당 학생이 없습니다.</p>';
}
function toggleStudent(index){
 const wasOpen=selected===index;
 if(selected!==null){
  const last=$('[data-mq-student="'+selected+'"]'),panel=$('#mq-student-panel-'+selected);
  if(last){last.setAttribute('aria-expanded','false');last.innerHTML='상세 <span aria-hidden="true">⌄</span>';}
  if(panel){panel.hidden=true;panel.replaceChildren();}
 }
 detailSequence++;selected=null;
 if(wasOpen||!students[index])return;
 const s=students[index],btn=$('[data-mq-student="'+index+'"]'),panel=$('#mq-student-panel-'+index);
 selected=index;btn.setAttribute('aria-expanded','true');btn.innerHTML='닫기 <span aria-hidden="true">⌃</span>';
 panel.hidden=false;panel.innerHTML='<dl class="learning-detail-grid">'+[
  ['풀이 횟수',esc(s.attempts)+'회'],['풀이 시간',fmtTime(Number(s.seconds))],['미해결 오답',esc(s.wrong)+'문항'],['학습 진도',formatRate(Number(s.solved),questionCount)]
 ].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl><div id="mq-details" aria-live="polite"></div>';
 void detail(0);
}
function renderQuestions(page=0){
 const pages=Math.max(1,Math.ceil(questions.length/pageSize));
 questionPage=Math.min(pages-1,Math.max(0,page));
 $('#mq-questions').innerHTML=questions.length?table(['문항','참여 학생','풀이 횟수','정답률','최근 오답 학생'],questions.slice(questionPage*pageSize,(questionPage+1)*pageSize).map(q=>[esc(questionLabel(q.question_id)),esc(q.participants)+'명',esc(q.attempts)+'회',formatRate(Number(q.correct),Number(q.attempts)),esc(q.wrong_students)+'명']),'mq-question-table'):'<p class="learning-empty">집계할 문항이 없습니다.</p>';
 $('#mq-question-pager').hidden=pages<=1;
 $('#mq-question-prev').disabled=questionPage===0;
 $('#mq-question-next').disabled=questionPage>=pages-1;
 $('#mq-question-count').textContent=(questionPage+1)+' / '+pages+' 페이지 · '+questions.length+'문항';
}
function reset(){sequence++;detailSequence++;selected=null;students=[];questions=[];questionPage=0;$('#mq-question-pager').hidden=true;$('#mq-status').textContent='조회 조건을 선택하고 조회 버튼을 눌러주세요.';$('#mq-student-note').textContent='';for(const id of ['mq-kpis','mq-daily','mq-rate','mq-students','mq-weak','mq-questions'])$('#'+id).replaceChildren();}
async function load(){
 const req=++sequence,subject=$('#mq-subject').value,period=$('#mq-period').value,range=quizPeriod(period),grade=ui.getGrade();
 filters={subject,range,grade};selected=null;detailSequence++;students=[];questions=[];questionPage=0;
 $('#mq-status').textContent='학습통계를 불러오는 중…';$('#mq-student-note').textContent='';$('#mq-question-pager').hidden=true;
 for(const id of ['mq-kpis','mq-daily','mq-rate','mq-students','mq-weak','mq-questions'])$('#'+id).replaceChildren();
 try{
  const {data,error}=await db.rpc('portal_major_quiz_summary',{p_subject:subject,p_start:range.start,p_end:range.end,p_grade:grade?Number(grade):null});
  if(error||!data||!Array.isArray(data.students)||!Array.isArray(data.questions))throw error||Error('INVALID_SUMMARY');if(req!==sequence)return;
  const n=Number(data.questionCount),a=Number(data.attempts),c=Number(data.correct);
  ui.renderKPIs($('#mq-kpis'),[['전체 문항',n,'문항'],['학습 참여',data.participants,'명'],['풀이 횟수',a,'회'],['정답률',rate(c,a),'%']]);
  const daily=Array.isArray(data.daily)?data.daily:[],days=new Map();
  if(period==='all'){for(const row of daily){const month=row.day.slice(0,7);days.set(month,(days.get(month)||0)+Number(row.attempts));}}
  else{for(let t=Date.parse(range.start);t<Date.parse(range.end);t+=86400000){const day=new Date(t+32400000).toISOString().slice(0,10);days.set(day.slice(5),Number(daily.find(r=>r.day===day)?.attempts||0));}}
  ui.renderBars($('#mq-daily'),period==='all'?'월별 풀이 횟수':'일자별 풀이 횟수',[...days],{unit:'회'});
  ui.renderDonut($('#mq-rate'),'정답·오답 비율',[['정답',c],['오답',a-c]],{unit:'회'});
  const no=data.students.filter(s=>Number(s.attempts)===0).length;
  $('#mq-student-note').innerHTML='승인된 재학생 <strong>'+esc(data.cohortSize)+'명</strong> · 기간 내 미참여 <strong>'+no+'명</strong> · 풀이 시간 '+fmtTime(Number(data.seconds))+'<small class="learning-scope-note">진도·미해결 오답은 조회 종료 시점까지 누적</small>';
  students=data.students;questionCount=n;studentList();
  const weak=data.questions.filter(q=>Number(q.attempts)>0).sort((x,y)=>rate(Number(x.correct),Number(x.attempts))-rate(Number(y.correct),Number(y.attempts))||Number(y.wrong_students)-Number(x.wrong_students)).slice(0,10);
  ui.renderBars($('#mq-weak'),'정답률이 낮은 문항 TOP 10',weak.map(q=>[questionLabel(q.question_id),rate(Number(q.correct),Number(q.attempts)),'warning']),{unit:'%',max:100});
  questions=data.questions;renderQuestions();
  $('#mq-status').textContent=(grade?grade+'학년':'전체 학년')+' · '+subjects[subject].label+' · 한국시간 기준';
 }catch{if(req===sequence)$('#mq-status').textContent='학습통계를 조회하지 못했습니다. 다시 시도해 주세요.';}
}
async function detail(offset){
 const req=sequence,dreq=++detailSequence,index=selected,user=students[index]?.user_id,filter=filters,mount=$('#mq-details');
 if(!mount||!user)return;
 mount.textContent='풀이 기록 확인 중…';
 try{
  let q=db.from('major_quiz_attempts').select('question_id,selected_index,correct,elapsed_seconds,attempted_at').eq('user_id',user).eq('subject',filter.subject).lt('attempted_at',filter.range.end);
  if(filter.range.start)q=q.gte('attempted_at',filter.range.start);
  const {data,error}=await q.order('attempted_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+detailPageSize);
  if(error)throw error;if(req!==sequence||dreq!==detailSequence||index!==selected||!mount.isConnected)return;
  const more=data.length>detailPageSize,rows=data.slice(0,detailPageSize);
  mount.innerHTML='<h3>학생 상세 풀이 기록</h3>'+(rows.length?table(['문항','선택 답','판정','풀이 시간','일시'],rows.map(r=>[esc(questionLabel(r.question_id)),esc(r.selected_index+1)+'번',r.correct?'정답':'오답',esc(r.elapsed_seconds)+'초',esc(new Date(r.attempted_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}))]),'mq-attempt-table'):'<p class="learning-empty">조회 기간에 풀이 기록이 없습니다.</p>')+'<div class="learning-pager">'+(offset?'<button class="study-outline" type="button" data-mq-page="'+(offset-detailPageSize)+'">이전</button>':'')+(more?'<button class="study-outline" type="button" data-mq-page="'+(offset+detailPageSize)+'">다음</button>':'')+'</div>';
 }catch{if(req===sequence&&dreq===detailSequence&&index===selected&&mount.isConnected)mount.textContent='풀이 기록을 조회하지 못했습니다.';}
}
export async function activateMajorQuiz(){if(!active){initialize();active=true;}reset();}
