// Shared, bounded PC pagination. Keep the mobile list controls service-specific.
export function pageWindow(page,total,size=5){
  if(total<=0)return [];
  const start=Math.min(Math.max(0,page-Math.floor(size/2)),Math.max(0,total-size));
  return Array.from({length:Math.min(size,total)},(_,i)=>start+i);
}
export function renderStudyPagination(nav,{page,total,pageSize,onChange}){
  const pages=Math.ceil(total/pageSize);
  nav.className="study-page-nav";
  nav.setAttribute("aria-label","문제 목록 페이지");
  nav.hidden=pages<=1;
  nav.replaceChildren();
  if(!total)return;
  const controls=document.createElement("div"),summary=document.createElement("p");
  controls.className="study-page-buttons";
  summary.className="study-page-summary";
  summary.setAttribute("aria-live","polite");
  summary.textContent="전체 "+total+"문제 중 "+(page*pageSize+1)+"~"+Math.min((page+1)*pageSize,total)+"번 · "+(page+1)+" / "+pages+" 페이지";
  function button(target,label,text,disabled=false,current=false){
    const b=document.createElement("button");
    b.type="button";b.textContent=text;b.setAttribute("aria-label",label);
    b.disabled=disabled;
    if(current)b.setAttribute("aria-current","page");
    b.dataset.page=String(target);
    b.onclick=()=>{if(target!==page&&!b.disabled)onChange(target);};
    controls.append(b);
  }
  button(0,"첫 페이지","«",page===0);
  button(page-1,"이전 페이지","‹",page===0);
  for(const n of pageWindow(page,pages))button(n,(n+1)+" 페이지",String(n+1),false,n===page);
  button(page+1,"다음 페이지","›",page===pages-1);
  button(pages-1,"마지막 페이지","»",page===pages-1);
  nav.append(summary,controls);
}
