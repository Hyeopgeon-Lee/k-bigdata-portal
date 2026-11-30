// Render typed SQL fixture and execution data directly, never parse display strings.
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const same=(a,b)=>Object.is(a,b)||(ArrayBuffer.isView(a)&&ArrayBuffer.isView(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]));
const labels={added:'추가',updated:'수정',deleted:'삭제'};

export function rowChanges(columns,before,after){
 const key=columns.indexOf('id');
 const unchanged=rows=>rows.map(row=>({row,kind:null,changed:[]}));
 if(key<0)return {before:unchanged(before),after:unchanged(after)};
 const old=new Map(before.map(row=>[row[key],row])),next=new Map(after.map(row=>[row[key],row]));
 function describe(row,other,missing){
  const match=other.get(row[key]);
  if(!match)return {row,kind:missing,changed:[]};
  const changed=columns.flatMap((_,i)=>same(row[i],match[i])?[]:[i]);
  return {row,kind:changed.length?'updated':null,changed};
 }
 return {before:before.map(row=>describe(row,next,'deleted')),after:after.map(row=>describe(row,old,'added'))};
}
export function sqlTableViews(q,test,snapshot=test.expected){
 const dml=q.kind!=='SELECT';
 const initial=q.tables.map(name=>{
  const {columns,ddl}=q.schema[name];
  const rows=rowChanges(columns,test.values[name],dml?snapshot.state[name]:test.values[name]);
  return {name,columns,ddl,rows:rows.before};
 });
 const result=dml?q.tables.map(name=>{
  const {columns}=q.schema[name];
  return {name,columns,rows:rowChanges(columns,test.values[name],snapshot.state[name]).after};
 }):[{name:'조회 결과',columns:snapshot.result.columns,rows:snapshot.result.rows.map(row=>({row,kind:null,changed:[]}))}];
 return {initial,result};
}
function valueSpan(value){
 const span=el('span',value===null?'NULL':value===''?"''":ArrayBuffer.isView(value)?'0x'+Array.from(value,v=>v.toString(16).padStart(2,'0')).join(''):String(value),'sql-cell-value');
 if(value===null){span.classList.add('sql-cell-null');span.setAttribute('aria-label','NULL (값 없음)');}
 else if(value===''){span.classList.add('sql-cell-empty');span.setAttribute('aria-label','빈 문자열');}
 return span;
}
function legend(){
 const n=el('div',null,'sql-grid-legend');
 for(const kind of ['added','updated','deleted']){
  const tag=el('span',labels[kind],'sql-change-tag');tag.dataset.change=kind;n.append(tag);
 }
 n.append(el('span','변경된 행·셀 표시','sql-grid-meta'));return n;
}
export function renderSQLTable(view){
 const {name,columns,rows,ddl}=view;
 const section=el('section',null,'sql-grid-table');
 const heading=el('div',null,'sql-grid-heading');heading.append(el('strong',name),el('span',rows.length+'행 · '+columns.length+'열','sql-grid-meta'));section.append(heading);
 const wrap=el('div',null,'sql-grid-scroll');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',name+' 데이터 표');
 const table=el('table',null,'sql-data-table');const caption=el('caption',name+' ('+rows.length+'행, '+columns.length+'열)','sql-grid-caption');
 const thead=el('thead'),head=el('tr');for(const column of columns){const th=el('th');th.scope='col';th.append(el('span',column,'sql-cell-value'));head.append(th);}thead.append(head);
 const tbody=el('tbody'),key=Math.max(0,columns.indexOf('id'));
 for(const {row,kind,changed} of rows){
  const tr=el('tr');if(kind)tr.dataset.change=kind;
  for(let i=0;i<columns.length;i++){
   const td=el('td');const value=row[i];
   if(typeof value==='number')td.classList.add('sql-cell-number');
   if(kind==='updated'&&changed.includes(i))td.dataset.change='updated';
   td.append(valueSpan(value));
   if(kind&&i===key){const tag=el('span',labels[kind],'sql-change-tag');tag.dataset.change=kind;td.append(tag);}
   tr.append(td);
  }tbody.append(tr);
 }
 if(!rows.length){const tr=el('tr'),td=el('td','조회된 행이 없습니다.','sql-grid-empty');td.colSpan=Math.max(1,columns.length);tr.append(td);tbody.append(tr);}
 table.append(caption,thead,tbody);wrap.append(table);section.append(wrap);
 if(columns.length>=4)section.append(el('p','표가 잘리면 좌우로 밀어 전체 열을 확인하세요.','sql-grid-scroll-hint'));
 if(ddl){const details=el('details',null,'sql-grid-schema');details.append(el('summary','테이블 구조 (CREATE TABLE)'),el('pre',ddl));section.append(details);}
 return section;
}
function appendViews(container,views){for(const view of views)container.append(renderSQLTable(view));}
export function renderSQLProblem(q,input,output){
 const {initial,result}=sqlTableViews(q,q.tests[0]);
 input.replaceChildren();output.replaceChildren();
 if(q.kind!=='SELECT'){input.append(legend());output.append(legend());}
 appendViews(input,initial);appendViews(output,result);
}
export function renderSQLCase(container,q,test,actual){
 const {initial,result}=sqlTableViews(q,test);
 const add=(title,views)=>{
  const group=el('div',null,'sql-grid-case-group');group.append(el('span',title,'python-case-label'));
  const stack=el('div',null,'sql-grid-stack');if(q.kind!=='SELECT')stack.append(legend());appendViews(stack,views);group.append(stack);container.append(group);
 };
 add(q.kind==='SELECT'?'초기 테이블':'초기 테이블 (예상 변경 위치)',initial);add('예상 결과',result);
 if(actual)add('실행 결과',sqlTableViews(q,test,actual).result);
 else{container.append(el('span','실행 결과','python-case-label'),el('p','실행 결과가 없습니다.','sql-grid-empty-message'));}
}
