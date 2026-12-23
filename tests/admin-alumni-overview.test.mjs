import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const source=readFileSync(new URL("../alumni/js/admin.js",import.meta.url),"utf8");
const html=readFileSync(new URL("../admin/alumni.html",import.meta.url),"utf8");
assert.match(html,/data-view="overview" aria-selected="true"/);
assert.match(html,/id="admin-table" class="table-wrap" hidden/);
assert.ok(html.indexOf('id="admin-overview"')<html.indexOf('id="admin-filter-panel"'));
const nodes=new Map(),listeners=new Map();
function element(name){
 return {name,hidden:false,value:"",textContent:"",innerHTML:"",dataset:{},events:{},
  replaceChildren(){this.innerHTML="";},append(){},remove(){nodes.delete(name);},
  addEventListener(event,fn){this.events[event]=fn;},setAttribute(key,value){this[key]=value;},
  querySelectorAll(){return [];},showModal(){this.open=true;},close(){this.open=false;},
  querySelector(){return element("button");},reset(){for(const field of Object.values(this.elements))field.value="";},
  elements:{always_open:{checked:false},...Object.fromEntries(["news_type","title","content","company","job_title","organization","position_title","school_name","degree_or_program","event_date","location","relationship","external_url"].map(k=>[k,{value:"",focus(){}}]))}};
}
const node=name=>{if(!nodes.has(name))nodes.set(name,element(name));return nodes.get(name);};
const tabNames=["overview","news","jobs","alumni","requests","mail_logs"];
const tabs=tabNames.map(view=>Object.assign(element(view),{dataset:{view}}));
const tab=view=>tabs.find(b=>b.dataset.view===view);
const status=(el,message)=>{el.textContent=message;el.hidden=false;};
const esc=value=>String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const UI={qs:selector=>selector.startsWith("[data-view=")?tab(selector.slice(11,-1)):selector==="#alumni-admin-charts"?nodes.get(selector)||null:node(selector),
 qsa:selector=>selector==="[data-view]"?tabs:[],esc,status,busy(){},yearOptions(){},options:{employmentStatus:["취업 중","구직 중"]}};
const news=[{news_id:"n-new",title:"최신 공개 소식",status:"APPROVED",created_at:"2026-11-28",mail_status:"NOT_REQUESTED"},{news_id:"n-pending",title:"승인 대기 소식",status:"PENDING",created_at:"2026-11-27",content:"상세 내용",mail_status:"WAITING"}];
const jobs=[{job_id:"j-pending",company:"회사 <테스트>",job_title:"개발자",status:"PENDING",always_open:true,created_at:"2026-11-28"}];
const apiCalls=[],rpcCalls=[];
const mailLogs=[
 {mail_kind:"동문소식",subject:"이전 안내",related_id:"N1",sent_at:"2026-11-25 11:30:00",recipient_count:"5",sent_count:"5",failed_count:"0",status:"SENT"},
 {mail_kind:"동문소식",subject:"대학원 합격 <테스트>",related_id:"N2",sent_at:"2026-11-27T16:15:00.000Z",recipient_count:"48",sent_count:"47",failed_count:"1",target_groups:"alumni|grade1",status:"PARTIAL_FAILED"},
 {mail_kind:"채용정보",subject:"채용 공고",related_id:"J1",sent_at:"2026-11-28T12:00:00.000Z",recipient_count:"38",sent_count:"38",failed_count:"0",target_groups:"grade2",status:"SENT"},
 {mail_kind:"채용정보",subject:"발송 실패",related_id:"J2",sent_at:"2026-11-28T13:00:00.000Z",recipient_count:"2",sent_count:"0",failed_count:"2",status:"PARTIAL_FAILED"}
];
let nextDirectory;
const rows=Array.from({length:26},(_,i)=>({alumni_id:"alumni-"+i,name:"졸업생 "+i,graduation_year:2025,status:"APPROVED",approval_status:"approved",employment_status:"취업 중",profile_link_count:i===0?3:1,profile_links_visible:i===0}));
const api={async request(action,{data}){
 apiCalls.push({action,data:{...data}});
 if(action==="adminList")return {data:data.view==="news"?news:data.view==="jobs"?jobs:data.view==="mail_logs"?mailLogs:[]};
 if(action==="adminNewsPublish")news.find(n=>n.news_id===data.news_id).status="APPROVED";
 if(action==="adminNewsEdit")Object.assign(news.find(n=>n.news_id===data.news_id),data.changes,{updated_at:"v2"});
 if(action==="adminNewsDelete")Object.assign(news.find(n=>n.news_id===data.news_id),{status:"DELETED",updated_at:"v3"});
 if(action==="adminNewsRestore")Object.assign(news.find(n=>n.news_id===data.news_id),{status:"HIDDEN",updated_at:"v4"});
 return {message:"완료"};
}};
const window={AlumniUI:UI,portalSupabaseClient:{async rpc(name,args){
 rpcCalls.push({name,args:{...args}});
 if(nextDirectory){const response=nextDirectory;nextDirectory=null;return response;}
 const result=args.p_year==="2024"?[]:rows;
 return {data:{rows:result.slice((args.p_page-1)*args.p_size,args.p_page*args.p_size),total:result.length,employment_values:["취업 중"],companies:1,mentor_count:0}};
}},portalAdminUI:{chartMount(){return node("#alumni-admin-charts");},renderKPIs(){},renderBars(){},groupCounts(){return [];}}};
const document={readyState:"complete",addEventListener(event,fn){listeners.set(event,fn);},createElement(){return element("chart");}};
const sandbox={window,document,AlumniUI:UI,AlumniAPI:api,confirm:()=>true,console,setTimeout,clearTimeout,FormData:class{constructor(form){this.entries=()=>Object.entries(form.elements).filter(([k])=>k!=="always_open").map(([k,v])=>[k,v.value]);}[Symbol.iterator](){return this.entries()[Symbol.iterator]();}}};
vm.runInNewContext(source,sandbox,{filename:"alumni/js/admin.js"});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const submit=()=>node("#admin-search-form").onsubmit({preventDefault(){}});
const change=(selector,value)=>{const el=node(selector);el.value=value;el.events[selector==="#admin-query"?"input":"change"]();};
await flush();
assert.deepEqual(apiCalls.map(x=>x.data.view),["news","jobs"]);
assert.equal(rpcCalls.length,0);
assert.equal(nodes.has("#alumni-admin-charts"),false);
const overview=node("#admin-overview-content").innerHTML;
assert.ok(overview.includes("승인 대기 소식"));
assert.ok(overview.indexOf("승인 대기 소식")<overview.indexOf("최신 공개 소식"));
assert.ok(overview.includes("회사 &lt;테스트&gt;"));
assert.match(node("#admin-overview-counts").innerHTML,/data-overview-count="news">1건/);
assert.match(node("#admin-overview-counts").innerHTML,/data-overview-count="jobs">1건/);
assert.equal(node("#admin-filter-panel").hidden,true);
assert.equal(node(".admin-create-actions").hidden,true);
assert.equal(node("#send-consent-invites").hidden,true);
tab("alumni").onclick();await flush();
assert.equal(node("#admin-filter-panel").hidden,false);
assert.equal(node("#send-consent-invites").hidden,false);
change("#admin-year","2025");change("#admin-query","테스트");
await flush();assert.equal(rpcCalls.length,0);
submit();await flush();
assert.equal(tab("alumni")["aria-selected"],"true");
assert.equal(node("#admin-overview").hidden,true);
assert.equal(rpcCalls.length,2,"search may fetch one extra batch for exact chart totals");
assert.equal(rpcCalls[0].args.p_year,"2025");
assert.equal(rpcCalls[0].args.p_search,"테스트");
assert.equal(node("#admin-table").hidden,false);
assert.match(node("#admin-summary").textContent,/검색 결과 26명/);
assert.match(node("#admin-table").innerHTML,/온라인 프로필: 3개 · 공개/);
assert.match(node("#admin-table").innerHTML,/온라인 프로필: 1개 · 비공개/);
assert.equal((node("#admin-table").innerHTML.match(/공개 프로필 ↗/g)||[]).length,1);
assert.ok(nodes.has("#alumni-admin-charts"));
change("#admin-year","2024");await flush();
assert.equal(node("#admin-table").hidden,true);
assert.equal(nodes.has("#alumni-admin-charts"),false);
assert.equal(rpcCalls.length,2);
submit();await flush();
assert.equal(rpcCalls.length,3);
assert.match(node("#admin-table").innerHTML,/조건에 맞는 데이터가 없습니다/);
tab("overview").onclick();await flush();
assert.equal(rpcCalls.length,3);
assert.ok(node("#admin-overview-content").innerHTML.includes("승인 대기 소식"));
const reviewButton={dataset:{action:"review",newsId:"n-pending"}};
await node("#admin-overview-content").onclick({target:{closest:()=>reviewButton}});
assert.equal(node("#admin-content-dialog").open,true);
assert.match(node("#admin-content-detail").innerHTML,/상세 내용/);
node("#admin-close-content").onclick();
const publishButton={dataset:{action:"adminNewsPublish",newsId:"n-pending"}};
await node("#admin-overview-content").onclick({target:{closest:()=>publishButton}});
assert.match(node("#admin-overview-counts").innerHTML,/data-overview-count="news">0건/);
assert.ok(node("#admin-overview-content").innerHTML.includes('data-news-id="n-pending" data-action="mail"'));
assert.equal(apiCalls.filter(x=>x.action==="adminNewsSendMail").length,0,"approval does not send mail");
tab("alumni").onclick();await flush();
assert.equal(node("#admin-table").hidden,true);
assert.equal(rpcCalls.length,3,"opening directory alone never searches");
let deliver;
nextDirectory=new Promise(resolve=>{deliver=resolve;});
submit();await flush();assert.equal(rpcCalls.length,4);
change("#admin-query","다른 검색");
deliver({data:{rows,total:26,employment_values:[],companies:1,mentor_count:0}});
await flush();assert.equal(node("#admin-table").hidden,true,"outdated directory response is discarded");
assert.equal(rpcCalls.length,4);
console.log("PASS: overview content/counts, pending priority, explicit directory search, criteria invalidation, stale response protection, approval and no automatic mail");

// Mail history: only actual logged dates (including failed attempts), grouped by KST.
tab("mail_logs").onclick();await flush();
const history=()=>node("#admin-table").innerHTML;
assert.equal(node("#admin-mail-log-filters").hidden,false);
assert.equal(node("#admin-year-field").hidden,true);
assert.deepEqual([...history().matchAll(/data-mail-day="([^"]+)"/g)].map(x=>x[1]),["2026-11-28","2026-11-25"]);
assert.match(history(),/data-mail-day="2026-11-28" open/);
assert.doesNotMatch(history(),/data-mail-day="2026-11-25" open/);
assert.match(history(),/2026\.11\.28 \(토\)/);
assert.match(history(),/대상 <strong>88<\/strong>건/);
assert.match(history(),/성공 <strong>85<\/strong>건/);
assert.match(history(),/실패 <strong>3<\/strong>건/);
assert.match(history(),/대학원 합격 &lt;테스트&gt;/);
assert.ok(history().indexOf("발송 실패")<history().indexOf("채용 공고"));
assert.match(history(),/01:15/,"UTC timestamp is grouped and formatted in KST");
assert.match(history(),/졸업생 · 1학년/);
assert.match(node("#admin-summary").textContent,/발송일 2일 · 발송 기록 4건 · 성공 90건 · 실패 3건/);
assert.equal(nodes.has("#alumni-admin-charts"),false);
change("#admin-mail-kind","채용정보");assert.equal((history().match(/class="mail-history-record"/g)||[]).length,2);
change("#admin-status-filter","FAILED");assert.match(history(),/발송 실패/);assert.doesNotMatch(history(),/채용 공고/);
node("#admin-reset-search").onclick();change("#admin-mail-from","2026-11-26");assert.doesNotMatch(history(),/2026-11-25/);
change("#admin-mail-to","2026-11-27");assert.match(history(),/조건에 맞는 메일 발송 기록이 없습니다/);
change("#admin-mail-to","2026-11-24");assert.match(node("#admin-summary").textContent,/시작일이 종료일보다 늦습니다/);
node("#admin-reset-search").onclick();change("#admin-query","대학원");assert.match(history(),/대학원 합격/);assert.doesNotMatch(history(),/채용 공고/);
node("#admin-reset-search").onclick();tab("news").onclick();await flush();
assert.equal(node("#admin-mail-log-filters").hidden,true);assert.equal(node("#admin-year-field").hidden,false);
assert.equal(node("#show-admin-job-form").hidden,true);assert.equal(node("#show-admin-news-form").hidden,false);assert.equal(node(".admin-utilities").hidden,true);
assert.equal(apiCalls.filter(x=>x.action==="adminNewsSendMail"||x.action==="adminJobSendMail").length,0);
console.log("PASS: mail history date groups, missing dates, KST boundary, default expansion, numeric totals, status/kind/date/title filters, reset, and no send side effect");

// News maintenance: edit in place, soft-delete, filter and restore to hidden (no mail).
const editItem=news.find(n=>n.news_id==="n-new");Object.assign(editItem,{news_type:"OTHER",content:"원래 내용",updated_at:"v1"});
const act=action=>node("#admin-table").onclick({target:{closest:()=>({dataset:{action,newsId:"n-new"}})}});
assert.match(node("#admin-table").innerHTML,/data-action="editNews"/);
assert.match(node("#admin-table").innerHTML,/data-action="deleteNews"/);
await act("editNews");assert.equal(node("#admin-news-edit-dialog").open,true);
const editForm=node("#admin-news-edit-form");assert.equal(editForm.elements.title.value,"최신 공개 소식");assert.equal(editForm.elements.content.value,"원래 내용");
editForm.elements.title.value="수정한 소식";await editForm.onsubmit({preventDefault(){}});
assert.equal(node("#admin-news-edit-dialog").open,false);assert.equal(editItem.status,"APPROVED");
assert.equal(apiCalls.find(x=>x.action==="adminNewsEdit").data.expected_updated_at,"v1");assert.match(node("#admin-table").innerHTML,/수정한 소식/);
await act("deleteNews");assert.equal(editItem.status,"DELETED");assert.doesNotMatch(node("#admin-table").innerHTML,/수정한 소식/);
change("#admin-status-filter","DELETED");assert.match(node("#admin-table").innerHTML,/수정한 소식/);assert.match(node("#admin-table").innerHTML,/data-action="restoreNews"/);assert.doesNotMatch(node("#admin-table").innerHTML,/data-action="mail"/);
await act("restoreNews");assert.equal(editItem.status,"HIDDEN");change("#admin-status-filter","");assert.match(node("#admin-table").innerHTML,/수정한 소식/);
assert.equal(apiCalls.filter(x=>x.action==="adminNewsSendMail").length,0);
console.log("PASS: news edit, deletion, deleted filter, hidden restoration, version and no automatic mail");
