import {kstDate,kstWeekStart,percent,csvCell} from "../../js/lunch-logic.mjs";
const client=window.portalSupabaseClient,$=id=>document.getElementById(id),ui=window.portalAdminUI;
let snapshot=null,requestId=0;
$("lunch-from").value=kstWeekStart();$("lunch-to").value=kstDate();
const pct=(l,d)=>percent(l,d)===null?"—":percent(l,d)+"%";
const regions=["lunch-kpis","lunch-trend","lunch-days","lunch-foods","lunch-logs"];
function status(text,state){const el=$("lunch-admin-status");el.textContent=text;el.dataset.state=state;}
function empty(id,message){const p=document.createElement("p");p.className="lunch-empty";p.textContent=message;$(id).replaceChildren(p);}
function table(id,headers,rows,{statusColumn=-1,emptyMessage="집계된 데이터가 없습니다."}={}){
 if(!rows.length){empty(id,emptyMessage);return;}
 const target=$(id),table=document.createElement("table");table.className="users-table";
 const head=table.createTHead().insertRow();
 for(const h of headers){const th=document.createElement("th");th.scope="col";th.textContent=h;head.append(th);}
 const body=table.createTBody();
 for(const values of rows){
  const tr=body.insertRow();
  values.forEach((value,i)=>{
   const cell=tr.insertCell();cell.dataset.label=headers[i];
   const span=document.createElement("span");span.className="admin-cell-value";span.textContent=String(value??"");
   if(i===statusColumn){span.classList.add("lunch-pill");span.dataset.tone=({"성공":"success","미등록":"empty","오류":"error"})[value]||"empty";}
   cell.append(span);
  });
 }
 target.replaceChildren(table);
}
async function refresh(e){
 e?.preventDefault();const generation=++requestId;
 snapshot=null;$("lunch-csv").disabled=true;$("lunch-query").disabled=true;
 $("lunch-summary").textContent="";for(const id of regions)$(id).replaceChildren();
 const from=$("lunch-from").value,to=$("lunch-to").value,grade=$("lunch-grade").value;
 if(!from||!to||from>to||(Date.parse(to)-Date.parse(from))/86400000>366){
  status("조회 기간을 확인해 주세요. 최대 367일까지 조회할 수 있습니다.","error");$("lunch-query").disabled=false;return;
 }
 status("조회 중입니다.","loading");
 try{
  const {data,error}=await client.rpc("lunch_stats",{p_from:from,p_to:to,p_grade:grade?Number(grade):null});
  if(generation!==requestId)return;if(error||!data)throw error||Error("missing stats");
  snapshot=data;const days=data.days||[],foods=data.foods||[];
  const likes=days.reduce((s,d)=>s+Number(d.likes),0),dislikes=days.reduce((s,d)=>s+Number(d.dislikes),0),total=likes+dislikes;
  $("lunch-summary").textContent="전체 식단 평가 "+total+"건 · 만족도 "+pct(likes,dislikes);
  ui.renderKPIs($("lunch-kpis"),[["전체 평가",total,"건"],["좋아요",likes,"건"],["싫어요",dislikes,"건"],["만족도",percent(likes,dislikes),"%"]]);
  ui.renderBars($("lunch-trend"),"일별 만족도 추이",days.map(d=>[d.served_on,percent(d.likes,d.dislikes)]),{unit:"%",max:100,caption:"평가가 없는 날짜는 —로 표시합니다."});
  table("lunch-days",["날짜","메뉴","좋아요","싫어요","만족도"],days.map(d=>[d.served_on,d.registered?d.menu.join(" · "):"미등록",d.likes,d.dislikes,pct(d.likes,d.dislikes)]),{emptyMessage:"조회 기간에 등록된 식단이 없습니다."});
  const ranked=foods.filter(f=>Number(f.likes)+Number(f.dislikes)>=5).sort((a,b)=>percent(b.likes,b.dislikes)-percent(a.likes,a.dislikes));
  table("lunch-foods",["순위","음식","좋아요","싫어요","만족도"],ranked.map((f,i)=>[i+1,f.name,f.likes,f.dislikes,pct(f.likes,f.dislikes)]).concat(foods.filter(f=>Number(f.likes)+Number(f.dislikes)<5).map(f=>["표본 부족",f.name,f.likes,f.dislikes,"—"])));
  table("lunch-logs",["확인 시간","상태","내용"],(data.logs||[]).map(l=>[new Date(l.checked_at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"}),{success:"성공",empty:"미등록",error:"오류"}[l.status]||l.status,l.detail]),{statusColumn:1,emptyMessage:"아직 수집 이력이 없습니다."});
  status("조회 완료","success");$("lunch-csv").disabled=false;
 }catch{if(generation===requestId){snapshot=null;for(const id of regions)$(id).replaceChildren();status("조회 실패: 관리자 권한 및 네트워크 상태를 확인해 주세요.","error");}}
 finally{if(generation===requestId)$("lunch-query").disabled=false;}
}
$("lunch-filter").addEventListener("submit",refresh);
$("lunch-csv").addEventListener("click",()=>{
 if(!snapshot)return;
 const rows=[["종류","날짜/음식","메뉴","좋아요","싫어요","만족도"],...(snapshot.days||[]).map(d=>["일별",d.served_on,d.menu.join(" · "),d.likes,d.dislikes,pct(d.likes,d.dislikes)]),...(snapshot.foods||[]).map(f=>["음식별",f.name,"",f.likes,f.dislikes,pct(f.likes,f.dislikes)])];
 const url=URL.createObjectURL(new Blob(["\ufeff"+rows.map(r=>r.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
 const a=document.createElement("a");a.href=url;a.download="lunch-statistics.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
refresh();
