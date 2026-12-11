// Explicitly versioned, restricted email formatting; legacy bodies are plain text.
export const RICH_PREFIX='#!portal-mail-format-v1\n';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const token=/\*\*([^*\n]+)\*\*|__([^_\n]+)__|\*([^*\n]+)\*/g;
export const isRichBody=s=>String(s).startsWith(RICH_PREFIX);
export function richPlain(value){const s=String(value??'');return isRichBody(s)?s.slice(RICH_PREFIX.length).replace(token,(_,b,u,i)=>b??u??i):s;}
export function richHtml(value){
 const s=String(value??''),rich=isRichBody(s),content=rich?s.slice(RICH_PREFIX.length):s;
 return content.split(/\r?\n/).map(line=>{
 let html='',last=0;if(rich)for(const m of line.matchAll(token)){html+=escape(line.slice(last,m.index));const tag=m[1]!==undefined?'strong':m[2]!==undefined?'u':'em';html+='<'+tag+'>'+escape(m[1]??m[2]??m[3])+'</'+tag+'>';last=m.index+m[0].length;}html+=escape(line.slice(last));
 return '<p style="margin:0 0 8px;line-height:1.75;overflow-wrap:anywhere">'+(html||'<br>')+'</p>';
 }).join('');
}
