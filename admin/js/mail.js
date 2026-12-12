import {RICH_PREFIX} from "./mail-format.mjs?v=20261212-editor-1";
if(window.portalAdminAllowed!==true)throw Error('ADMIN_ACCESS_DENIED');
const $=s=>document.querySelector(s),db=window.portalSupabaseClient,form=$('#mail-form');
const call=async(p_action,p_data={})=>{const {data,error}=await db.rpc('portal_mail_admin',{p_action,p_data});if(error)throw Error(error.message);return data;};
const fmt=x=>new Date(x).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
const text=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e;};
const msg=x=>$('#mail-message').textContent=x;
let requestId=crypto.randomUUID();
form.addEventListener('input',()=>{requestId=crypto.randomUUID();});
const data=()=>{const d=Object.fromEntries(new FormData(form));if(form.elements.body.dataset.adminRich==="true")d.body=RICH_PREFIX+d.body;d.request_id=requestId;d.groups=[...form.querySelectorAll('[name=groups]:checked')].map(e=>e.value);d.repeat=['daily','weekly'].includes(d.mode)?d.mode:'none';d.event_id=d.mode==='event'?d.event_id:'';d.scheduled_at=d.mode==='now'?new Date().toISOString():d.scheduled_at?d.scheduled_at+':00+09:00':'';d.until=d.repeat!=='none'&&d.until?d.until+':00+09:00':'';return d;};
function mode(){const m=form.elements.mode.value; $('[data-mail-date]').hidden=['now','event'].includes(m);$('[data-mail-until]').hidden=!['daily','weekly'].includes(m);$('[data-mail-event]').hidden=m!=='event';}
form.elements.mode.onchange=mode;mode();
async function load(){try{const r=await call('list');$('#mail-state').textContent=r.enabled?'예약 발송 활성화':'예약 발송 일시정지 · 자동 발송되지 않음';const select=form.elements.event_id,old=select.value;select.replaceChildren(new Option('행사 선택',''));for(const e of r.events)select.add(new Option(e.title+' · '+fmt(e.starts_at),e.id));select.value=old;
const root=$('#mail-list');root.replaceChildren();for(const c of r.campaigns){const a=text('article','');a.className='event-card';a.append(text('h3',c.subject),text('p',fmt(c.scheduled_at)+' · '+c.groups.join(', ')+' · '+({scheduled:'예약',running:'발송 중',sent:'완료',partial:'일부 실패',blocked:'차단',cancelled:'취소',expired:'시간 만료'}[c.status]||c.status)),text('p','성공 '+c.sent_count+'건 / 실패·불명 '+c.failed_count+'건 '+(c.result_note||'')));if(['scheduled','blocked'].includes(c.status)){const b=text('button','예약 취소');b.type='button';b.className='button--secondary';b.onclick=async()=>{if(confirm('이 예약을 취소하시겠습니까?'))try{await call('cancel',{id:c.id});await load();}catch(e){msg(e.message)}};a.append(b);}root.append(a);}if(!r.campaigns.length)root.append(text('p','예약된 이메일이 없습니다.'));}catch(e){msg(e.message);}}
$('#mail-preview').onclick=async()=>{try{const r=await call('preview',data());msg('현재 발송 대상 '+r.count+'명');}catch(e){msg(e.message)}};
form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('[type=submit]');b.disabled=true;try{const d=data();if(d.body.length>4000)throw Error('서식 포함 본문은 4,000자 이내로 입력하세요.');if(d.mode==='event'&&!d.event_id)throw Error('연계 행사를 선택하세요.');if(d.repeat!=='none'&&!d.until)throw Error('반복 종료 일시를 선택하세요.');const r=await call('preview',d);if(!r.count)throw Error('발송 대상이 없습니다.');if(!confirm('현재 '+r.count+'명 대상 예약을 등록하시겠습니까? 실제 발송 인원은 달라질 수 있습니다.'))return;const saved=await call('schedule',d);msg(saved.duplicate?'이미 등록된 요청입니다.':saved.scheduled+'건 예약 등록 완료');await load();}catch(e){msg(e.message)}finally{b.disabled=false}};
$('#mail-pause').onclick=async()=>{if(confirm('신규 예약 발송을 일시정지하시겠습니까?'))try{await call('pause');await load();}catch(e){msg(e.message)}};
$('#mail-resume').hidden=window.portalVerifiedContext?.isOwner!==true;
$('#mail-resume').onclick=async()=>{if(confirm('신규 예약 발송을 재개하시겠습니까? 예약 시각에 실제 이메일이 발송될 수 있습니다.'))try{await call('resume');await load();}catch(e){msg(e.message)}};
$('#mail-refresh').onclick=load;await load();
