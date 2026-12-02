import * as C from './competition-common.mjs?v=20261203-competition-1';
const root=document.querySelector('#competition-root');
const {esc,table,cards,panel,options,field,area,button,badge,reportBadge,rate,bar,reportBody,empty}=C;
let data={},week=new URLSearchParams(location.search).get("week"),busy=false;
const currentReport=()=>data.reports?.find(r=>r.week_start===week);
function render(){
 if(!data.selected){root.innerHTML=panel('공모전 참여 현황',empty('현재 배정된 공모전 팀이 없습니다.'));return;}
 const c=data.selected,m=data.member,t=data.team;
 const end=C.today()<c.starts_on?c.starts_on:C.today()>c.ends_on?c.ends_on:C.today();
 const start=(data.reports||[]).reduce((a,r)=>r.week_start<a?r.week_start:a,m.joined_on);
 const weeks=C.weekList(c,end,start);
 if(!week||!weeks.includes(week))week=weeks[0]||data.week;
 const report=currentReport(),write=data.writable&&week>=C.monday(m.joined_on)&&!report?.submitted_at;
 const ms=data.milestones||[],done=ms.filter(x=>x.completed_at).length;
 root.innerHTML='<div class="competition-toolbar">'+C.competitionSelect(data)+'</div>'+
 panel(t.name, '<p><strong>'+esc(t.project_name)+'</strong> '+badge(C.cycleStatus[c.status])+'</p>'+'<p class="ready-muted">나의 역할: '+esc((m.leader?'팀장 · ':'')+(m.role||'미지정'))+'</p>'+cards([['개발 진척도',ms.length?rate(done,ms.length)+'%':'단계 미등록'],['이번 주 보고',C.reportState(data.reports?.find(r=>r.week_start===data.week))]])+
 (data.members?.length?'<details class="competition-details"><summary>팀원 구성 · '+data.members.length+'명</summary>'+table(['이름','학년','역할'],data.members.map(x=>[esc(x.full_name),x.grade+'학년',esc((x.leader?'팀장 · ':'')+(x.role||'미지정'))]))+'</details>':'')+
 (!data.writable?'<p class="ready-muted">현재는 이전 기록을 조회할 수 있습니다.</p>':''))+
 panel('주간보고','<div class="competition-toolbar"><label>작성 주차<select id="competition-week">'+options(weeks.map(w=>[w,C.weekLabel(w)]),week)+'</select></label><div>'+reportBadge(report)+'</div></div>'+
 '<p class="ready-muted">제출 마감: '+esc(week===data.week?C.dateTime(data.due_at):report?.due_at?C.dateTime(report.due_at):'해당 주차 마감 이후 제출은 지각으로 기록됩니다.')+'</p>'+
 (write?'<form id="competition-report-form" class="ready-form competition-form">'+area('이번 주 수행 내용','work',report?.work)+area('개발 결과 및 성과','outcome',report?.outcome)+area('문제점 및 지원 요청 (선택)','blockers',report?.blockers,2000)+area('다음 주 수행 계획','next_plan',report?.next_plan)+field('작업 증빙 링크 (선택)','evidence_url',report?.evidence_url,'url','maxlength="2048"')+'<div class="competition-wide competition-actions"><button type="submit" name="mode" value="draft" class="ready-secondary">임시저장</button><button type="submit" name="mode" value="submit">제출하기</button></div></form>':report?reportBody(report)+ (report.submitted_at?'<p class="ready-muted">제출 시각 '+esc(C.dateTime(report.submitted_at))+'</p>':''):empty('등록된 보고서가 없습니다.')))+
 panel('개발 단계',bar(rate(done,ms.length),'개발 진척도')+'<p class="ready-muted">'+done+' / '+ms.length+'개 완료</p>'+table(['개발 단계','목표일','상태'],ms.map(x=>[esc(x.title),esc(x.due_on),data.writable&&m.leader?'<label><input type="checkbox" data-milestone="'+esc(x.id)+'" '+C.check(x.completed_at)+'> '+(x.completed_at?'완료':'진행 중')+'</label>':badge(x.completed_at?'완료':'진행 중',x.completed_at?'good':'normal')])) )+
 panel('공모전 일정',table(['일정','기간','상태'],(data.schedules||[]).map(s=>[esc(s.title)+(s.description?'<p>'+esc(s.description)+'</p>':'')+(s.url?C.safeLink(s.url):''),esc(s.starts_on+' ~ '+s.due_on),badge(s.completed?'완료':s.due_on<C.today()?'지연':'예정',s.completed?'good':s.due_on<C.today()?'warn':'normal')])) )+
 (m.leader&&data.members?.length?panel('팀원 이번 주 보고',data.members.map(x=>{const r=data.team_reports?.find(r=>r.user_id===x.user_id);return '<details class="competition-details"><summary><span>'+esc(x.full_name)+'</span>'+reportBadge(r)+'</summary>'+(r?reportBody({...r,blockers:'',feedback:''}):empty('미제출'))+'</details>'}).join('')):'')+
 panel('나의 보고서 제출 이력',table(['주차','상태','제출 시각','상세'],(data.reports||[]).map(x=>[esc(C.weekLabel(x.week_start)),reportBadge(x),esc(C.dateTime(x.submitted_at)),button('상세 보기','data-week="'+esc(x.week_start)+'"',true)])));
}
async function load(id=null){data=await C.rpc('competition_student_snapshot',{p_id:id});render();root.setAttribute('aria-busy','false')}
async function mutate(action,p,control){if(busy)return;busy=true;try{if(control)control.disabled=true;await C.rpc('competition_student_mutate',{p_action:action,p:{competition_id:data.selected.id,...p}});await load(data.selected.id);C.setNotice(action==='report'?(p.submit?'주간보고를 제출했습니다.':'임시저장했습니다.'):'저장했습니다.')}catch(e){C.setNotice(C.errorText(e),true);if(action==='milestone'&&control)control.checked=!control.checked;}finally{busy=false;if(control)control.disabled=false;}}
root.addEventListener('change',async e=>{if(busy)return;const el=e.target;if(el.id==='competition-select'){week=null;try{await load(el.value);C.setNotice()}catch(e){C.setNotice(C.errorText(e),true)}}else if(el.id==='competition-week'){week=el.value;render()}else if(el.dataset.milestone)void mutate('milestone',{id:el.dataset.milestone,completed:el.checked},el)});
root.addEventListener('click',e=>{const b=e.target.closest('[data-week]');if(b&&!busy){week=b.dataset.week;render();root.querySelector('#competition-week')?.scrollIntoView({block:'center'})}});
root.addEventListener('submit',e=>{if(e.target.id!=='competition-report-form')return;e.preventDefault();const p=Object.fromEntries(new FormData(e.target)),submit=e.submitter?.value==='submit';if(submit&&['work','outcome','next_plan'].some(k=>!String(p[k]||'').trim())){C.setNotice('수행 내용, 결과 및 다음 주 계획을 입력해 주세요.',true);return}if(submit&&!confirm('주간보고를 제출할까요? 제출 이후에는 수정할 수 없습니다.'))return;void mutate('report',{...p,week_start:week,submit},e.submitter)});
try{await load(new URLSearchParams(location.search).get('id')||null);C.setNotice()}catch(e){C.setNotice(C.errorText(e),true);root.setAttribute('aria-busy','false')}
