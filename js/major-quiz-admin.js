import {springQuestions} from '../data/spring-quiz.js?v=20261202-spring-quiz-2';
import {esc,table as readyTable} from './ready-common.mjs?v=20261201-cleanup-2';
const table=(heads,rows)=>readyTable(heads,rows).replace('class="ready-scroll"','class="learn-table-wrap"').replace('class="ready-table"','class="learn-table"');
const root=document.querySelector('#major-quiz-teacher'),ui=window.portalAdminUI,db=window.portalSupabaseClient;
if(window.portalAdminAllowed!==true)throw Error('ADMIN_SESSION_REQUIRED');
const subjects={spring:{label:'스프링',questions:springQuestions}};
const rate=(a,b)=>b?Math.round(1000*a/b)/10:null;
const formatRate=(a,b)=>b?rate(a,b)+'%':'—';
const fmtTime=sec=>Math.floor(sec/3600)+'시간 '+Math.floor(sec/60)%60+'분';
const questionLabel=(id)=>{const n=subjects.spring.questions.findIndex(q=>q.id===id);return n>=0?(n+1)+'번':id};
const $=s=>root.querySelector(s);
let active=false,sequence=0,selected=null,filters=null;
export function quizPeriod(mode,now=Date.now()){
 const local=new Date(now+32400000),y=local.getUTCFullYear(),m=local.getUTCMonth(),d=local.getUTCDate(),dow=(local.getUTCDay()+6)%7;
 const start=mode==='all'?null:new Date(Date.UTC(y,m,mode==='week'?d-dow:1)-32400000).toISOString();
 return {start,end:new Date(now).toISOString()};
}
function initialize(){
 root.innerHTML='<section class="learn-section"><h2>전공퀴즈 학습통계</h2><div class="written-actions"><label>전공과목 <select id="mq-subject">'+Object.entries(subjects).map(([k,s])=>'<option value="'+k+'">'+esc(s.label)+'</option>').join('')+'</select></label><label>조회 기간 <select id="mq-period"><option value="week">이번 주</option><option value="month">이번 달</option><option value="all">전체 누적</option></select></label><button type="button" id="mq-refresh">새로고침</button></div><p id="mq-status" class="learn-status" role="status" aria-live="polite"></p><div id="mq-kpis"></div><div class="learning-grade-chart-grid"><div id="mq-daily"></div><div id="mq-rate"></div></div></section><section class="learn-section"><h2>학생별 학습현황</h2><p id="mq-student-note"></p><div id="mq-students" class="learn-table-wrap"></div><div id="mq-details"></div></section><section class="learn-section"><h2>문항별 정답률</h2><div id="mq-weak"></div><div id="mq-questions" class="learn-table-wrap"></div></section>';
 for(const sel of ['#mq-subject','#mq-period'])$(sel).addEventListener('change',load);
 $('#mq-refresh').addEventListener('click',load);
 ui.onGrade(()=>{if(window.portalLearningTabs?.isActive('major'))void load()});
 root.addEventListener('click',e=>{const btn=e.target.closest('[data-mq-student],[data-mq-page]');if(!btn)return;if(btn.dataset.mqStudent){selected=btn.dataset.mqStudent;void detail(0);}else void detail(Number(btn.dataset.mqPage));});
}
async function load(){
 const req=++sequence,subject=$('#mq-subject').value,period=$('#mq-period').value,range=quizPeriod(period),grade=ui.getGrade();
 filters={subject,range,grade};selected=null;$('#mq-details').replaceChildren();$('#mq-status').textContent='학습통계를 불러오는 중…';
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
  $('#mq-student-note').textContent='승인된 재학생 '+data.cohortSize+'명 · 기간 내 미참여 '+no+'명 · 풀이 시간 '+fmtTime(Number(data.seconds))+' · 진도와 미해결 오답은 조회 종료 시점까지의 누적 기록';
  $('#mq-students').innerHTML=table(['학생','학년','풀이 횟수','풀이 진도','정답률','미해결 오답','풀이 시간','상세'],data.students.map(s=>[esc(s.full_name),esc(s.academic_year)+'학년',esc(s.attempts)+'회',esc(s.solved)+' / '+n,formatRate(Number(s.correct),Number(s.attempts)),esc(s.wrong)+'문항',fmtTime(Number(s.seconds)),'<button type="button" class="study-outline" data-mq-student="'+esc(s.user_id)+'">보기</button>']));
  const weak=data.questions.filter(q=>Number(q.attempts)>0).sort((x,y)=>rate(Number(x.correct),Number(x.attempts))-rate(Number(y.correct),Number(y.attempts))||Number(y.wrong_students)-Number(x.wrong_students)).slice(0,10);
  ui.renderBars($('#mq-weak'),'정답률이 낮은 문항 TOP 10',weak.map(q=>[questionLabel(q.question_id),rate(Number(q.correct),Number(q.attempts)),'warning']),{unit:'%',max:100});
  $('#mq-questions').innerHTML=table(['문항','참여 학생','풀이 횟수','정답률','최근 오답 학생'],data.questions.map(q=>[esc(questionLabel(q.question_id)),esc(q.participants)+'명',esc(q.attempts)+'회',formatRate(Number(q.correct),Number(q.attempts)),esc(q.wrong_students)+'명']));
  $('#mq-status').textContent=(grade?grade+'학년':'전체 학년')+' · '+subjects[subject].label+' · 한국시간 기준';
 }catch{if(req===sequence)$('#mq-status').textContent='학습통계를 조회하지 못했습니다. 다시 시도해 주세요.';}
}
async function detail(offset){
 const req=sequence,user=selected,filter=filters,mount=$('#mq-details');mount.textContent='풀이 기록 확인 중…';
 try{
  let q=db.from('major_quiz_attempts').select('question_id,selected_index,correct,elapsed_seconds,attempted_at').eq('user_id',user).eq('subject',filter.subject).lt('attempted_at',filter.range.end);
  if(filter.range.start)q=q.gte('attempted_at',filter.range.start);
  const {data,error}=await q.order('attempted_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+24);
  if(error)throw error;if(req!==sequence||user!==selected)return;
  mount.innerHTML='<h3>학생 상세 풀이 기록</h3>'+table(['문항','선택 답','판정','풀이 시간','일시'],data.map(r=>[esc(questionLabel(r.question_id)),esc(r.selected_index+1)+'번',r.correct?'정답':'오답',esc(r.elapsed_seconds)+'초',esc(new Date(r.attempted_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}))]))+'<div class="written-actions">'+(offset?'<button type="button" data-mq-page="'+(offset-25)+'">이전</button>':'')+(data.length===25?'<button type="button" data-mq-page="'+(offset+25)+'">다음</button>':'')+'</div>';
 }catch{if(req===sequence&&user===selected)mount.textContent='풀이 기록을 조회하지 못했습니다.';}
}
export async function activateMajorQuiz(){if(!active){initialize();active=true;}await load();}
