import {RICH_PREFIX,richHtml} from "./mail-format.mjs?v=20261212-editor-1";
const initialized=new WeakSet();
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
export function installAdminEditors(root){
 if(!root||root.dataset.adminEditors==='on')return;
 root.dataset.adminEditors='on';
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('../css/admin-editor.css?v=20261212-editor-1',import.meta.url);document.head.append(style);
 function mount(area){
  if(initialized.has(area)||area.hidden||area.type==='hidden'||area.dataset.editor==='off')return;
  initialized.add(area);
  const label=area.parentElement?.tagName==='LABEL'?area.parentElement:null,anchor=label||area;
  const shell=el('div','admin-editor-shell');if(label)for(const c of label.classList)if(c.includes('wide')||c.includes('span'))shell.classList.add(c);
  anchor.before(shell);shell.append(anchor);
  const toolbar=el('div','admin-editor-toolbar');toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','텍스트 편집 도구');shell.append(toolbar);
  const counter=el('span','admin-editor-count');counter.setAttribute('aria-live','off');
  const rich=area.name==='body'&&area.form?.id==='mail-form';
  const hint=el('span','admin-editor-hint',rich?'메일 서식은 미리보기에서 확인':'일반 텍스트 편집');const meta=el('div','admin-editor-meta');meta.append(hint,counter);shell.append(meta);
  const buttons=[];let history=[area.value],index=0,internal=false,composing=false;
  const preview=rich?el('div','admin-editor-preview'):null;if(preview){preview.hidden=true;preview.setAttribute('aria-label','메일 내용 미리보기');shell.append(preview);}
  const limit=()=>area.maxLength>0?area.maxLength:Infinity;
  const isRich=()=>rich&&area.dataset.adminRich==='true';
  function update(){const length=area.value.length+(isRich()?RICH_PREFIX.length:0);counter.textContent=length.toLocaleString('ko-KR')+(Number.isFinite(limit())?' / '+limit().toLocaleString('ko-KR')+'자':'자');counter.dataset.overLimit=String(length>limit());for(const b of buttons)b.disabled=area.disabled||area.readOnly;if(preview&&!preview.hidden)preview.innerHTML=richHtml((isRich()?RICH_PREFIX:'')+area.value);}
  function remember(){if(internal||composing)return;const value=area.value;if(value===history[index])return;history=history.slice(0,index+1);history.push(value);if(history.length>40)history.shift();index=history.length-1;}
  function notify(){area.dispatchEvent(new Event('input',{bubbles:true}));update();}
  function apply(value,start,end){if(value.length+(isRich()?RICH_PREFIX.length:0)>limit())return;area.value=value;area.focus();area.setSelectionRange(start,end);notify();}
  function insert(transform){const s=area.selectionStart,e=area.selectionEnd;const selected=area.value.slice(s,e),out=transform(selected);apply(area.value.slice(0,s)+out+area.value.slice(e),s,s+out.length);}
  function lines(fn){let s=area.selectionStart,e=area.selectionEnd;const v=area.value;s=v.lastIndexOf('\n',Math.max(0,s-1))+1;const next=v.indexOf('\n',e);e=next<0?v.length:next;const out=v.slice(s,e).split('\n').map(fn).join('\n');apply(v.slice(0,s)+out+v.slice(e),s,s+out.length);}
  function historyMove(delta){const next=index+delta;if(next<0||next>=history.length)return;index=next;internal=true;area.value=history[index];area.focus();area.setSelectionRange(area.value.length,area.value.length);notify();internal=false;}
  function button(name,label,action){const b=el('button','admin-editor-tool',label);b.type='button';b.title=name;b.setAttribute('aria-label',name);b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('click',()=>{if(!area.disabled&&!area.readOnly)action();});toolbar.append(b);buttons.push(b);return b;}
  button('실행 취소','↶',()=>historyMove(-1));button('다시 실행','↷',()=>historyMove(1));
  if(rich){for(const [name,caption,mark] of [['굵게','B','**'],['기울임','I','*'],['밑줄','U','__']])button(name,caption,()=>{if(area.selectionStart===area.selectionEnd)return;const previous=area.dataset.adminRich;area.dataset.adminRich='true';if(area.value.length+mark.length*2+RICH_PREFIX.length>limit()){area.dataset.adminRich=previous||'false';return;}insert(t=>mark+t+mark);});}
  button('글머리 기호','• 목록',()=>lines(v=>'• '+v.replace(/^• /,'')));button('번호 목록','1. 목록',()=>lines((v,i)=>(i+1)+'. '+v.replace(/^\d+\. /,'')));button('들여쓰기','들여쓰기',()=>lines(v=>'  '+v));button('내어쓰기','내어쓰기',()=>lines(v=>v.replace(/^ {1,2}/,'')));
  const expand=button('편집 영역 확대','확대',()=>{const expanded=shell.classList.toggle('admin-editor-expanded');expand.textContent=expanded?'축소':'확대';expand.setAttribute('aria-pressed',String(expanded));});expand.setAttribute('aria-pressed','false');
  if(preview){const toggle=button('메일 서식 미리보기','미리보기',()=>{preview.hidden=!preview.hidden;toggle.setAttribute('aria-pressed',String(!preview.hidden));update();});toggle.setAttribute('aria-pressed','false');}
  area.addEventListener('compositionstart',()=>{composing=true;});area.addEventListener('compositionend',()=>{composing=false;remember();update();});
  area.addEventListener('input',()=>{remember();update();});area.addEventListener('focus',()=>{remember();update();});
  area.form?.addEventListener('reset',()=>queueMicrotask(()=>{history=[area.value];index=0;delete area.dataset.adminRich;update();}));
  new MutationObserver(update).observe(area,{attributes:true,attributeFilter:['disabled','readonly','maxlength']});update();
 }
 function scan(node){if(node.nodeType!==1)return;if(node.matches('textarea'))mount(node);node.querySelectorAll('textarea').forEach(mount);}
 scan(root);new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)scan(node);}).observe(root,{childList:true,subtree:true});
}
