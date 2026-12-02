const client=window.portalSupabaseClient;
if(window.portalAdminAllowed!==true||window.portalVerifiedContext?.isOwner!==true||!client)throw Error("OWNER_REQUIRED");
const $=id=>document.getElementById(id),list=$("faculty-list"),editor=$("faculty-editor"),status=$("faculty-status");
const labels={signup:"신규 가입 승인 요청",study:"자율학습 계획 종합 현황",learning:"주간 학급 학습 보고서",career:"취업 준비 주간 점검",alumni:"졸업생 게시물 승인 요청 (자동발송 미사용)"};
const states={sent:"발송 완료",failed:"발송 실패",pending:"대기",sending:"발송 중"};
let rows=[],busy=false;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const notice=text=>{status.textContent=text};
async function rpc(name,args){const {data,error}=await client.rpc(name,args);if(error)throw error;return data}
const errText=e=>({OWNER_NOT_AUTHORIZED:"최고 관리자만 이용할 수 있습니다.",INVALID_FACULTY:"이름과 이메일, 설정을 확인해 주세요.",EMAIL_ALREADY_USED:"이미 다른 포털 계정에서 사용 중인 이메일입니다.",OWNER_PROTECTED:"최고 관리자 계정은 변경할 수 없습니다.",LINKED_EMAIL_IMMUTABLE:"가입한 관리자 계정의 이메일은 변경할 수 없습니다."})[e?.message]||(e?.code==="23505"?"이미 등록된 이메일입니다.":"요청을 처리하지 못했습니다. 다시 시도해 주세요.");
function badge(text,cls=""){return el("span","faculty-badge "+cls,text)}
function render(){
 list.replaceChildren();
 if(!rows.length){list.append(el("p","","등록된 관리자가 없습니다."));return}
 for(const r of rows){
  const item=el("article","faculty-row"),copy=el("div"),head=el("h3","",r.name);
  const badges=el("div","faculty-badges");badges.append(badge(r.role==="owner"?"최고 관리자":"일반 관리자"));
  badges.append(badge(!r.enabled?"비활성":r.registered&&r.identity_valid?"가입 완료":r.registered?"계정 확인 필요":"가입 대기",r.enabled&&r.identity_valid?"good":"wait"));
  const receives=r.enabled&&r.email&&r.mail_verified&&r.mail_types?.length&&(r.identity_valid||!r.registered);
  badges.append(badge(receives?"메일 수신 설정 ("+r.mail_types.length+"종)":"메일 수신 대기",receives?"good":"wait"));
  copy.append(head,el("p","",r.email||"이메일 미등록"),badges);
  const b=el("button","faculty-secondary","상세 / 수정");b.type="button";b.onclick=()=>openEditor(r);
  item.append(copy,b);list.append(item);
 }
}
async function load(){try{rows=await rpc("faculty_admin_list")||[];render();notice("등록 관리자 "+rows.length+"명");}catch(e){notice(errText(e));}}
function openEditor(r=null){
 editor.replaceChildren();editor.hidden=false;
 const title=el("h3","",r?"관리자 상세 / 수정":"관리자 추가");title.id="faculty-editor-title";editor.append(title);
 const f=el("form");const field=(label,type,name,value)=>{const l=el("label","",label),i=el("input");i.type=type;i.name=name;i.value=value??"";l.append(i);f.append(l);return i};
 const name=field("관리자 성명","text","name",r?.name);name.required=true;name.minLength=2;name.maxLength=80;
 const email=field("이메일 (선택)","email","email",r?.email);email.maxLength=254;email.readOnly=!!r?.registered;
 const help=el("small","",r?.registered?"가입이 연결된 이메일은 변경할 수 없습니다.":"이메일이 없으면 이름만 저장할 수 있습니다. 가입 전 주소를 바꾸면 수신 확인이 초기화됩니다.");f.append(help);
 const check=(parent,label,on)=>{const l=el("label","faculty-check"),c=el("input");c.type="checkbox";c.checked=on;l.append(c,el("span","",label));parent.append(l);return c};
 const enabled=check(f,"계정 활성화 / 가입 허용",r?.enabled??true);enabled.disabled=r?.role==="owner";
 const verified=check(f,"이 주소의 실제 소유를 확인함 (가입 전 메일 수신 허용)",!!r?.mail_verified);verified.disabled=!!r?.registered||!email.value;
 email.addEventListener("input",()=>{verified.checked=false;verified.disabled=!email.value;});
 f.append(el("small","","학생 정보가 포함된 메일은 관리자 이메일 주소의 소유자를 직접 확인한 경우에만 가입 전에 수신하도록 설정하세요. 가입 후에는 이메일 인증으로 확인됩니다."));
 const kinds=el("fieldset");kinds.append(el("legend","","메일 수신 항목"));
 const checks=new Map(Object.entries(labels).map(([k,v])=>[k,check(kinds,v,r?r.mail_types.includes(k):true)]));f.append(kinds);
 const actions=el("div","faculty-actions"),save=el("button","faculty-primary","저장"),cancel=el("button","faculty-secondary","닫기");
 save.type="submit";cancel.type="button";cancel.onclick=()=>{editor.hidden=true;editor.replaceChildren();};actions.append(save,cancel);f.append(actions);
 const msg=el("p");msg.setAttribute("role","status");f.append(msg);editor.append(f);
 f.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;save.disabled=true;
  try{await rpc("faculty_admin_save",{p_id:r?.id??null,p_name:name.value.trim(),p_email:email.value.trim()||null,p_enabled:enabled.checked,p_mail_verified:verified.checked,p_mail_types:[...checks].filter(([,c])=>c.checked).map(([k])=>k)});
   editor.hidden=true;editor.replaceChildren();await load();notice("저장했습니다. · 등록 관리자 "+rows.length+"명");
  }catch(e){msg.textContent=errText(e)}finally{busy=false;save.disabled=false}
 };
 if(r){const history=el("section","faculty-history"),button=el("button","faculty-secondary","최근 메일 발송 기록 조회"),entries=el("div");button.type="button";button.onclick=async()=>{
  button.disabled=true;entries.textContent="조회 중…";try{const data=await rpc("faculty_admin_mail_history",{p_id:r.id});entries.replaceChildren();if(!data?.length){entries.textContent="발송 기록이 없습니다.";return}const ul=el("ul");for(const d of data){const li=el("li");li.append(el("span","",labels[d.kind]||d.kind),el("span","",states[d.status]||d.status),el("span","",new Date(d.at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})));ul.append(li)}entries.append(ul);}catch(e){entries.textContent=errText(e)}finally{button.disabled=false}};
  history.append(button,entries);editor.append(history)}
 name.focus();editor.scrollIntoView({block:"nearest"});
}
$("faculty-add").onclick=()=>openEditor();
await load();
