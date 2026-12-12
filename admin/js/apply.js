import {esc,table,cards,panel,labels,active,weekRows,monthRows,weeks,goalRate,link,counts,db,readAll,readGoal,jobFields,recommendation} from '../../js/apply-common.mjs?v=20261202-apply-1';
import {kstDate,seasonYear,seasonStart,seasonEnd,inSeason,seasonRows} from '../../js/apply-policy.mjs?v=20261203-portal-ops-1';
const root=document.querySelector('#ready-root'),status=document.querySelector('#ready-status'),ui=window.portalAdminUI;root.classList.add('apply-admin-root');
const year=seasonYear();
let roster=[],rows=[],goal=5,filter='',generation=0,listPage=1,busy=false;
const $=s=>root.querySelector(s);
function notice(msg='',error=false){status.textContent=msg;status.hidden=!msg;status.dataset.error=String(error)}
function queryPanel(){
 return panel('2학년 입사지원 조회','<p class="ready-muted">관리 대상: 승인된 2학년 학생 · '+year+'학년도</p><div class="ready-controls"><label>학생 검색<input type="search" id="apply-search" value="'+esc(filter)+'" placeholder="이름·학번"></label><button type="button" id="apply-query">조회</button></div>');
}
function bindQuery(){
 const reset=()=>{generation++;listPage=1;$('#apply-results')?.replaceChildren();notice('조회 조건을 선택하고 조회 버튼을 눌러주세요.')};
 $('#apply-search').oninput=e=>{filter=e.target.value;reset()};
 $('#apply-search').onkeydown=e=>{if(e.key==='Enter')void load()};
 $('#apply-query').onclick=load;
}
function landing(){
 root.innerHTML=queryPanel()+'<div id="apply-results"></div>';
 bindQuery();notice('조회 조건을 선택하고 조회 버튼을 눌러주세요.');root.setAttribute('aria-busy','false');
}
function render(){
 const current=year===seasonYear(), operating=current&&inSeason(kstDate(),year);
 const currentMembers=roster.filter(isManagedSecondYear),members=currentMembers,memberIds=new Set(members.map(p=>p.user_id));
 const selected=seasonRows(active(rows),year).filter(r=>memberIds.has(r.user_id)),ids=new Set(selected.map(r=>r.user_id));
 const targets=operating?currentMembers.filter(p=>p.enrollment_status==='enrolled'):[],targetIds=new Set(targets.map(p=>p.user_id)),weekly=operating?weekRows(selected):[],targetWeek=weekly.filter(r=>targetIds.has(r.user_id)),met=targets.filter(p=>targetWeek.filter(r=>r.user_id===p.user_id).length>=goal).length;
 const end=new Date(seasonEnd(year)+'T00:00:00Z');end.setUTCDate(end.getUTCDate()-1);
 const currentCards=operating?[['목표 대상',targets.length+'명'],['이번 주',weekly.length+'건'],['이번 달',monthRows(selected).length+'건'],['목표 달성률',goalRate(targetWeek.length,targets.length*goal)+'%'],['목표 달성 학생',met+' / '+targets.length+'명']]:[['지원 학생',ids.size+'명']];
 root.innerHTML=queryPanel()+'<div id="apply-results"><p class="ready-muted">'+seasonStart(year)+' ~ '+end.toISOString().slice(0,10)+' · '+(operating?'운영 중':current?'운영 전':'운영 종료')+'</p>'+
 panel('입사지원 현황',cards([...currentCards,['누적',selected.length+'건'],...(current?[['조기취업',currentMembers.filter(p=>p.enrollment_status==='early_employment').length+'명']]:[])])+(current?'<form id="goal-form" class="ready-controls"><label>개인 주간 목표<input type="number" name="goal" min="1" max="100" required value="'+goal+'"></label><button type="submit">목표 저장</button></form><p class="ready-muted">목표 집계: 승인된 2학년 재학생 · 조기취업자 제외</p>':'<p class="ready-muted">이전 학년도는 보존된 입사지원 기록 기준으로 조회합니다.</p>'))+
 '<div class="apply-layout"><div id="weekly-chart"></div><div id="status-chart"></div></div>'+panel('학생별 지원 현황','<p id="apply-list-count" role="status"></p><div id="student-list" class="admin-member-list"></div><div id="apply-pager" class="users-pagination"></div>')+panel('전체 지원 내역','<details><summary class="admin-member-summary">전체 지원 내역 보기</summary><div id="application-list"></div></details>')+'</div>';
 const weekEnd=operating?kstDate():selected.reduce((last,r)=>r.applied_date>last?r.applied_date:last,seasonStart(year));
 const monday=day=>{const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)};
 ui.renderBars($('#weekly-chart'),'최근 6주 지원 추이',weeks(selected,monday(weekEnd)));ui.renderDonut($('#status-chart'),'지원 진행 상태',counts(selected,r=>labels[r.application_status]),{unit:'건'});
 const m=members.filter(p=>[p.full_name,p.student_no].some(v=>String(v||'').includes(filter))),mids=new Set(m.map(p=>p.user_id));
 const rowsTable=(records,includeName=false)=>table([...(includeName?['학생']:[]),'기업','직무','지원일','진행 상태','추천 구분','공고'],records.map(r=>[...(includeName?[esc(m.find(p=>p.user_id===r.user_id)?.full_name||'학생')]:[]),esc(r.company),esc(r.position),esc(r.applied_date),esc(labels[r.application_status]),esc(recommendation(r)),link(r)]));
 function renderLists(){
  const pages=Math.max(1,Math.ceil(m.length/25));listPage=Math.max(1,Math.min(listPage,pages));$('#apply-list-count').textContent='조회 '+m.length+'명';
  $('#student-list').innerHTML=m.length?m.slice((listPage-1)*25,listPage*25).map(p=>{
   const r=selected.filter(x=>x.user_id===p.user_id),w=weekRows(r).length,academic=current?(({enrolled:'재학',early_employment:'조기취업',leave:'휴학',graduated:'졸업'})[p.enrollment_status]||'기타'):'이전 학년도';
   return '<details class="apply-student-record"><summary class="admin-member-row admin-member-summary"><span class="admin-member-identity"><strong>'+esc(p.full_name)+'</strong><small>'+esc(p.student_no||'학번 미등록')+' · '+esc(academic)+'</small></span><span class="admin-member-metrics">'+(operating?'이번 주 '+w+'건 · ':'')+'누적 '+r.length+'건'+(targetIds.has(p.user_id)?' · 목표 '+goalRate(w,goal)+'%':'')+'</span><span class="admin-member-action member-detail-label">상세</span></summary><div class="admin-member-extra"><p>'+(operating?'이번 달 '+monthRows(r).length+'건 · ':'')+'누적 '+r.length+'건</p>'+rowsTable(r)+'</div></details>';
  }).join(''):'<p class="ready-muted">조회된 학생이 없습니다.</p>';
  $('#apply-pager').innerHTML=pages>1?'<button type="button" id="apply-prev" '+(listPage===1?'disabled':'')+'>이전</button><span>'+listPage+' / '+pages+'</span><button type="button" id="apply-next" '+(listPage===pages?'disabled':'')+'>다음</button>':'';
  $('#apply-prev')?.addEventListener('click',()=>{listPage--;renderLists()});$('#apply-next')?.addEventListener('click',()=>{listPage++;renderLists()});
 }
 const full=$('#application-list');full.parentElement.addEventListener('toggle',()=>{if(full.parentElement.open&&!full.childElementCount)full.innerHTML=rowsTable(selected.filter(r=>mids.has(r.user_id)),true)});
 bindQuery();renderLists();

}
root.addEventListener('submit',async e=>{if(e.target.id!=='goal-form')return;e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{const n=Number(new FormData(e.target).get('goal'));const {data,error}=await db().from('job_application_settings').update({weekly_goal:n}).eq('id',1).select('weekly_goal');if(error||data?.length!==1)throw error||Error('denied');goal=data[0].weekly_goal;render();notice('주간 목표를 저장했습니다.')}catch{notice('목표를 저장하지 못했습니다.',true)}finally{b.disabled=false}});
const isManagedSecondYear=p=>p.signup_type==='student'&&Number(p.academic_year)===2&&p.approval_status==='approved'&&['enrolled','early_employment','leave'].includes(p.enrollment_status);
async function readRoster(){const list=[];for(let page=1;;page++){const {data,error}=await db().rpc('admin_user_list',{p_type:'student',p_grade:2,p_approval:'approved',p_status:'all',p_page:page,p_size:100});if(error||!Array.isArray(data?.rows))throw error||Error('roster');list.push(...data.rows);if(list.length>=data.total||data.rows.length===0)return list.filter(isManagedSecondYear)}}
async function readManagedApplications(members){
 const ids=[...new Set(members.map(p=>p.user_id))],records=[];
 for(let i=0;i<ids.length;i+=100){
  const batch=ids.slice(i,i+100);
  records.push(...await readAll(()=>db().from('job_applications').select(jobFields).in('user_id',batch).gte('applied_date',seasonStart(year)).lt('applied_date',seasonEnd(year)).order('applied_date',{ascending:false}).order('id')));
 }
 return records.sort((a,b)=>String(b.applied_date).localeCompare(String(a.applied_date))||String(a.id).localeCompare(String(b.id)));
}
async function load(){
 if(busy)return;busy=true;root.setAttribute('aria-busy','true');
 const button=$('#apply-query'),request=++generation;button.disabled=true;$('#apply-results').replaceChildren();notice('입사지원 현황 조회 중…');
 try{const [members,nextGoal]=await Promise.all([readRoster(),readGoal()]);const records=await readManagedApplications(members);if(request!==generation)return;[roster,rows,goal]=[members,records,nextGoal];if(request!==generation)return;listPage=1;render();notice()}catch{if(request===generation)notice('입사지원 현황을 조회하지 못했습니다. 다시 조회해 주세요.',true)}finally{busy=false;root.setAttribute('aria-busy','false');const b=$('#apply-query');if(b)b.disabled=false;}
}
landing();
