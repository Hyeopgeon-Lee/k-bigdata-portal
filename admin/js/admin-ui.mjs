/* Shared, admin-only UI. Charts are rendered locally from authorized query results;
 * no external chart library, analytics service, or fabricated data. */
const KEY="portal.admin.grade.v1";
const valid=value=>["","1","2"].includes(String(value??""))?String(value??""):"";
export function readGrade(){
 try{return valid(localStorage.getItem(KEY));}catch{return "";}
}
let grade=readGrade();
const listeners=new Set();
const notify=()=>{for(const handler of listeners)handler(grade);};
export function setGrade(value){
 const next=valid(value);if(next===grade)return;
 grade=next;try{localStorage.setItem(KEY,grade);}catch{}
 const url=new URL(location.href);
 if(url.searchParams.has("grade")){url.searchParams.set("grade",grade);history.replaceState(history.state,"",url);}

 for(const button of document.querySelectorAll("[data-admin-grade]"))button.setAttribute("aria-pressed",String(button.dataset.adminGrade===grade));
 notify();
}
export function onGrade(handler){listeners.add(handler);return ()=>listeners.delete(handler);}
export const getGrade=()=>grade;
export const gradeLabel=value=>value?value+"학년":"전체 학년";
const element=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e;};
const format=n=>Number(n).toLocaleString("ko-KR",{maximumFractionDigits:1});
const normal=value=>value!==null&&value!==undefined&&value!==""&&Number.isFinite(Number(value))&&Number(value)>=0?Number(value):null;
const colors=["#245e9d","#53a5a0","#8196df","#d08b35","#8b6fae","#8798a9"];
function chartPanel(root,title,caption){
 if(!root)return null;
 const section=element("section","admin-chart");
 section.append(element("h3","admin-chart-title",title));if(caption)section.append(element("p","admin-chart-caption",caption));
 root.replaceChildren(section);return section;
}
export function renderBars(root,title,rows,{unit="건",caption="",max=null}={}){
 const panel=chartPanel(root,title,caption);if(!panel)return;
 if(!rows.length){panel.append(element("p","admin-chart-empty","집계된 데이터가 없습니다."));return;}
 const values=rows.map(r=>normal(r[1])),limit=max??Math.max(1,...values.filter(v=>v!==null));
 const list=element("div","admin-chart-bars");
 rows.forEach(([label,value,tone,href],i)=>{
  const count=values[i],row=element(href?"a":"div","admin-chart-row"+(href?" admin-chart-drilldown":"")),head=element("div","admin-chart-label");
  if(href){row.href=href;row.setAttribute("aria-label",label+" 상세 목록 보기");}
  head.append(element("span","",label),element("strong","",count===null?"—":format(count)+unit));
  const track=element("div","admin-chart-track"),bar=element("span","admin-chart-fill");
  track.setAttribute("aria-hidden","true");bar.style.width=(count===null?0:Math.min(100,100*count/Math.max(limit,1)))+"%";
  bar.style.background=tone==="warning"?"#b56b1b":colors[i%colors.length];track.append(bar);
  row.append(head,track);list.append(row);
 });
 panel.append(list);
}
export function renderDonut(root,title,rows,{unit="명",caption=""}={}){
 const panel=chartPanel(root,title,caption);if(!panel)return;
 const counts=rows.map(r=>normal(r[1])),total=counts.reduce((a,b)=>a+(b??0),0);
 if(counts.some(v=>v===null)){panel.append(element("p","admin-chart-empty","일부 집계값을 조회하지 못했습니다."));return;}
 const grid=element("div","admin-donut-layout"),circle=element("div","admin-donut"),center=element("span","admin-donut-center",format(total)+unit);
 circle.setAttribute("aria-hidden","true");let offset=0;
 const stops=counts.flatMap((v,i)=>{const start=offset;offset+=total?100*v/total:0;return [colors[i%colors.length]+" "+start+"%",colors[i%colors.length]+" "+offset+"%"];});
 if(total)circle.style.background="conic-gradient("+stops.join(",")+")";
 circle.append(center);const legend=element("ul","admin-chart-legend");
 rows.forEach(([label],i)=>{const row=element("li"),swatch=element("span","admin-chart-swatch");swatch.style.background=colors[i%colors.length];row.append(swatch,element("span","",label),element("strong","",format(counts[i])+unit));legend.append(row);});
 grid.append(circle,legend);panel.append(grid);
}
export function renderKPIs(root,items){
 if(!root)return;
 const grid=element("div","admin-kpis");
 for(const [label,value,unit="",href] of items){
  const tile=element(href?"a":"article","admin-kpi");if(href)tile.href=href;
  tile.append(element("span","admin-kpi-label",label),element("strong","admin-kpi-value",normal(value)===null?"—":format(value)+unit));
  if(href)tile.append(element("span","admin-kpi-link","상세 보기 →"));
  grid.append(tile);
 }
 root.replaceChildren(grid);
}
export function chartMount(anchor,id,position="afterend"){
 if(!anchor)return null;
 let root=document.getElementById(id);if(root)return root;
 root=element("div","admin-chart-mount");root.id=id;anchor.insertAdjacentElement(position,root);return root;
}
export const matchesGrade=(profile,value)=>!value||String(profile?.academic_year)===value;
export function groupCounts(rows,key){
 const counts=new Map();for(const row of rows){const label=key(row)||"미설정";counts.set(label,(counts.get(label)||0)+1);}
 return [...counts].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0]),"ko"));
}
export function setupAdminUI(){
 const panel=document.getElementById("admin-secure"),page=document.body.dataset.adminPage;
 for(const node of panel.querySelectorAll("[data-owner-only]"))node.hidden=window.portalVerifiedContext?.isOwner!==true;
 const query=new URLSearchParams(location.search);
 if(query.has("grade"))setGrade(query.get("grade"));
 // Build the same task-oriented navigation for every authorized admin page.
 const groups=[
  ["학생 관리",[["accounts.html?view=approvals","가입 승인"],["accounts.html?view=students","사용자 관리"]]],
  ["학습 관리",[["learning.html","학급 학습관리"],["certifications.html","자격증 관리"],["mock-exam.html","모의고사 생성"]]],
  ["취업 관리",[["ready.html","취업 준비"],["apply.html","입사지원"]]],
  ["공모전 관리",[["competition.html","공모전 관리"]]],
  ["학과 운영",[["rooms.html","프로젝트실 예약"],["help.html","학과 요청"],["lunch.html","학식 관리"],["events.html","행사·특강"],["mail.html","이메일 관리"]]],
  ["졸업생 관리",[["alumni.html","졸업생 네트워크"]]],
  ["시스템 관리",window.portalVerifiedContext?.isOwner===true?[["faculty.html","관리자 관리"],["index.html#admin-monitor","운영 상태"]]:[]]
 ];
 const oldNav=panel.querySelector('.admin-menu[aria-label="관리자 업무 메뉴"]');
 const nav=element("nav","admin-menu admin-work-sidebar");nav.id="admin-work-nav";nav.setAttribute("aria-label","관리자 업무 메뉴");
 const sidebar=element("aside","admin-sidebar");const workspace=element("div","admin-workspace");
 const toggle=element("button","admin-nav-toggle","관리자 업무 메뉴");toggle.type="button";toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-controls",nav.id);
 toggle.onclick=()=>{const open=toggle.getAttribute("aria-expanded")!=="true";toggle.setAttribute("aria-expanded",String(open));nav.classList.toggle("admin-nav-open",open);};
 const current=new URL(location.href);
 const same=href=>{const target=new URL(href,location.href);return target.pathname===current.pathname&&(!target.pathname.endsWith("/accounts.html")||target.searchParams.get("view")===(current.searchParams.get("view")||"students"))&&(!target.pathname.endsWith("/index.html")||target.hash===location.hash);};
 function taskLink(href,label){const a=element("a","",label);a.href=href;if(same(href))a.setAttribute("aria-current","page");return a;}
 const home=taskLink("index.html","관리자 대시보드");home.classList.add("admin-menu-home");nav.append(home);
 const search=element("input","admin-menu-search");search.type="search";search.placeholder="관리 업무 검색";search.setAttribute("aria-label","관리 업무 검색");nav.append(search);
 const favorites=element("section","admin-work-group admin-work-favorites");favorites.append(element("h2","","즐겨찾기"));const favoriteList=element("div","admin-work-links");favorites.append(favoriteList);nav.append(favorites);
 const allowed=new Map(groups.flatMap(([,items])=>items));
 const key="portal.admin.favorites.v1";
 let selected=[];try{const raw=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(raw))selected=[...new Set(raw.filter(v=>typeof v==="string"&&allowed.has(v)))];}catch{}
 const pins=new Map();
 function renderFavorites(){
  favoriteList.replaceChildren();if(!selected.length)favoriteList.append(element("p","admin-work-empty","별표로 자주 쓰는 메뉴를 추가하세요."));
  for(const href of selected)favoriteList.append(taskLink(href,allowed.get(href)));
  for(const [href,b] of pins){const on=selected.includes(href);b.textContent=on?"★":"☆";b.setAttribute("aria-pressed",String(on));b.setAttribute("aria-label",allowed.get(href)+(on?" 즐겨찾기 해제":" 즐겨찾기 추가"));}
 }
 const sections=[];
 for(const [label,items] of groups){
  if(!items.length)continue;
  const group=element("section","admin-work-group");group.append(element("h2","",label));
  const links=element("div","admin-work-links");
  for(const [href,title] of items){
   const row=element("div","admin-work-linkrow");row.dataset.search=(label+" "+title).toLowerCase();const a=taskLink(href,title);
   const pin=element("button","admin-work-pin","☆");pin.type="button";pins.set(href,pin);
   pin.onclick=()=>{selected=selected.includes(href)?selected.filter(x=>x!==href):[...selected,href];try{localStorage.setItem(key,JSON.stringify(selected));}catch{}renderFavorites();};
   row.append(a,pin);links.append(row);
  }
  group.append(links);nav.append(group);sections.push(group);
 }
 renderFavorites();
 window.addEventListener("hashchange",()=>{for(const a of nav.querySelectorAll("a")){if(same(a.getAttribute("href")))a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");}});
 const noResults=element("p","admin-work-empty","일치하는 관리 업무가 없습니다.");noResults.hidden=true;nav.append(noResults);
 search.addEventListener("input",()=>{const q=search.value.trim().toLowerCase();let found=0;favorites.hidden=Boolean(q);for(const group of sections){let visible=0;for(const row of group.querySelectorAll(".admin-work-linkrow")){row.hidden=!row.dataset.search.includes(q);if(!row.hidden)visible++;}group.hidden=!visible;found+=visible;}noResults.hidden=found>0||!q;});
 sidebar.append(toggle,nav);
 if(oldNav)oldNav.remove();
 for(const child of [...panel.children])workspace.append(child);
 panel.append(sidebar,workspace);panel.classList.add("admin-work-layout");
 if(["home","index","accounts","learning","certifications","rooms","help"].includes(page)){
  const section=element("section","admin-grade-panel");
  section.setAttribute("aria-label","공통 학년 필터");
  const heading=element("div","admin-grade-heading");heading.append(element("strong","","학년별 조회"),element("span","","다른 관리 화면에서도 선택 유지"));
  const group=element("div","admin-grade-group");group.setAttribute("role","group");group.setAttribute("aria-label","학년 선택");
  for(const [v,label] of [["","전체"],["1","1학년"],["2","2학년"]]){
   const b=element("button","admin-grade-choice",label);b.type="button";b.dataset.adminGrade=v;b.setAttribute("aria-pressed",String(grade===v));b.onclick=()=>setGrade(v);group.append(b);
  }
  section.append(heading,group);
  workspace.prepend(section);
 }
 window.portalAdminUI={getGrade,setGrade,onGrade,gradeLabel,renderBars,renderDonut,renderKPIs,chartMount,groupCounts,matchesGrade};
}
