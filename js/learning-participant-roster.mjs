// Names are requested only when opening the authorized drill-down. No persistence or export.
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const fmt=value=>Number(value).toLocaleString('ko-KR');
const resultLabels={active:'참여',inactive:'미참여',correct:'정답',incorrect:'오답',ungraded:'미판정'};
const accuracy=row=>Number(row.judged)>0?Math.round(100*Number(row.correct)/Number(row.judged)):null;
export function rosterArgs(context,filter){
 return {p_period:context.period,p_start:context.start,p_grade:Number(context.grade||0),p_cutoff:context.cutoff,
  p_target_grade:Number(filter.grade||0),p_subject:filter.subject||null,p_day:filter.day||null,
  p_question:filter.question||null,p_status:filter.status,p_expected:filter.count};
}
export function filterRoster(rows,query,sort){
 const found=rows.filter(row=>String(row.student).toLocaleLowerCase('ko-KR').includes(query.trim().toLocaleLowerCase('ko-KR')));
 const name=(a,b)=>String(a.student).localeCompare(String(b.student),'ko-KR')||Number(a.grade)-Number(b.grade);
 return found.sort((a,b)=>sort==='most'?Number(b.attempts)-Number(a.attempts)||name(a,b):
  sort==='least'?Number(a.attempts)-Number(b.attempts)||name(a,b):
  sort==='accuracy'?(accuracy(b)??-1)-(accuracy(a)??-1)||name(a,b):name(a,b));
}
export function createParticipantRoster({db,mount}){
 let dialog=null,sequence=0,trigger=null;
 function close(){
  ++sequence;
  if(dialog){const old=dialog;dialog=null;if(old.open)old.close();old.remove();}
  if(trigger?.isConnected)trigger.focus({preventScroll:true});trigger=null;
 }
 async function open(context,filter,source){
  if(window.portalAdminAllowed!==true)return;
  close();trigger=source;const request=++sequence;
  const d=el('dialog','lv-roster-dialog');dialog=d;d.setAttribute('aria-labelledby','lv-roster-title');
  const head=el('header','lv-roster-head'),heading=el('div');
  const title=el('h2','',''+filter.label);title.id='lv-roster-title';
  const scope=el('p','lv-roster-scope',(filter.grade?filter.grade+'학년':context.grade?context.grade+'학년':'전체 학년')+' · '+context.range);
  heading.append(title,scope);
  const x=el('button','lv-roster-button','닫기 ×');x.type='button';x.setAttribute('aria-label','학생 명단 닫기');x.addEventListener('click',close);
  head.append(heading,x);
  const tools=el('div','lv-roster-tools'),search=el('input','lv-select');
  search.type='search';search.placeholder='학생 이름 검색';search.setAttribute('aria-label','학생 이름 검색');
  const sort=el('select','lv-select');sort.setAttribute('aria-label','학생 명단 정렬');
  for(const [value,label] of [['name','이름순'],['most','풀이 많은 순'],['least','풀이 적은 순'],['accuracy','정답률 높은 순']]){
   const option=el('option','',label);option.value=value;sort.append(option);
  }
  tools.append(search,sort);tools.hidden=true;
  const status=el('p','lv-roster-status','학생 명단 조회 중…');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const list=el('div','lv-roster-list');list.setAttribute('role','list');list.setAttribute('aria-label','학생 명단');
  const content=el('div','lv-roster-content');content.append(status,list);
  d.append(head,tools,content);mount.append(d);d.showModal();x.focus();
  d.addEventListener('cancel',event=>{event.preventDefault();close();});
  d.addEventListener('click',event=>{if(event.target===d)close();});
  // Only the current dialog may receive the response.
  const failed=(message,retry=false)=>{
   status.textContent=message;list.replaceChildren();tools.hidden=true;
   if(retry){const b=el('button','lv-roster-button','다시 시도');b.type='button';b.addEventListener('click',()=>void open(context,filter,source));list.append(b);}
  };
  try{
   const {data,error}=await db.rpc('admin_learning_participant_roster',rosterArgs(context,filter));
   if(request!==sequence||dialog!==d)return;
   if(error)throw error;
   if(data?.status==='mismatch'){failed('현재 명단과 통계 인원수가 다릅니다. 명단을 닫고 통계를 새로고침해 주세요.');return;}
   if(data?.status==='unavailable'){failed('이 기간의 학생 명단을 확인할 수 없습니다. 확정 통계의 보존 기준을 확인해 주세요.');return;}
   if(data?.status!=='ok'||!Array.isArray(data.rows)||data.rows.length!==filter.count||Number(data.count)!==filter.count){failed('명단과 통계 인원수가 일치하지 않습니다. 통계를 새로고침해 주세요.');return;}
   const rows=data.rows;tools.hidden=false;
   const draw=()=>{
    const results=filterRoster(rows,search.value,sort.value);
    status.textContent='전체 '+fmt(rows.length)+'명 · 표시 '+fmt(results.length)+'명'+(data.basis==='historical'?' · 과거 학적 명단 및 보존 기록 기준':'');
    list.replaceChildren();
    if(!results.length){list.append(el('p','lv-empty',rows.length?'검색 결과가 없습니다.':'해당하는 학생이 없습니다.'));return;}
    for(const row of results){
     const entry=el('article','lv-roster-row');entry.setAttribute('role','listitem');
     const details=el('details','lv-roster-detail'),summary=el('summary','lv-roster-summary'),identity=el('div','lv-roster-identity');
     identity.append(el('strong','',row.student||'이름 미확인'),el('small','',row.grade+'학년 · '+fmt(row.attempts)+'회 풀이'));
     const right=el('div','lv-roster-metrics'),rate=accuracy(row),result=resultLabels[row.result]||'참여';
     right.append(el('span','lv-roster-result lv-result-'+(resultLabels[row.result]?row.result:'active'),result),
      el('strong','',rate===null?'—':rate+'%'),el('span','lv-roster-chevron','⌄'));
     summary.append(identity,right);
     const info=el('div','lv-roster-details');
     info.append(el('span','','고유 풀이 '+fmt(row.unique)+'문제'),el('span','','정답 '+fmt(row.correct)+' / 판정 '+fmt(row.judged)+'회'));
     if(row.latestAt)info.append(el('span','','최근 풀이 '+new Date(row.latestAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})));
     details.append(summary,info);entry.append(details);list.append(entry);
    }
   };
   search.addEventListener('input',draw);sort.addEventListener('change',draw);draw();
  }catch{if(request===sequence&&dialog===d)failed('학생 명단을 조회하지 못했습니다. 관리자 권한 또는 서버 상태를 확인해 주세요.',true);}
 }
 return {open,close};
}
