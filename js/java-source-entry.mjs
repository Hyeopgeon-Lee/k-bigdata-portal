// Resolve the virtual source file and launch class for Java 17 single-file exercises.
// Only inspect the source; the original submission is always passed unchanged to javac.
const identifier=/^[\p{L}\p{Nl}\p{Sc}\p{Pc}][\p{L}\p{Nl}\p{Sc}\p{Pc}\p{Nd}\p{Mn}\p{Mc}\p{Cf}]*$/u;
const typeKeywords=new Set(['class','interface','enum','record']);
const error=message=>({ok:false,message});

// Java processes eligible Unicode escapes before comments and string literals.
// Preserve eligibility for consecutive raw backslashes, per Java's lexical rules.
function lexicalSource(source){
 let out='',slashes=0,escapedBackslash=false;
 for(let i=0;i<source.length;i++){
  const c=source[i];
  if(c==='\\'&&(slashes%2===0||escapedBackslash)&&source[i+1]==='u'){
   const m=/^u+([0-9a-fA-F]{4})/.exec(source.slice(i+1));
   if(m){const decoded=String.fromCharCode(parseInt(m[1],16));out+=decoded;i+=m[0].length;slashes=decoded==='\\'?slashes+1:0;escapedBackslash=decoded==='\\';continue;}
  }
  out+=c;slashes=c==='\\'?slashes+1:0;escapedBackslash=false;
 }
 return out;
}
function tokens(source){
 // Keep punctuation/identifiers; treat quoted literals and comments as opaque.
 // This also hides text block braces and fake declarations.
 const re=/\s+|\/\/[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$)|"""(?:\\[\s\S]|(?!""")[\s\S])*(?:"""|$)|"(?:\\[\s\S]|[^"\\\r\n])*(?:"|$)|'(?:\\[\s\S]|[^'\\\r\n])*(?:'|$)|[\p{L}\p{Nl}\p{Sc}\p{Pc}][\p{L}\p{Nl}\p{Sc}\p{Pc}\p{Nd}\p{Mn}\p{Mc}\p{Cf}]*|\.\.\.|[^\s]/gu;
 return [...lexicalSource(source).matchAll(re)].map(m=>m[0]).filter(t=>!/^\s|^\/\//.test(t)&&!t.startsWith('/*')).map(t=>t.startsWith('"')||t.startsWith("'")?'#literal':t);
}
const simpleName=t=>typeof t==='string'&&identifier.test(t);
function mainArgs(ts){
 // Match the conventional Java 17 launcher signature, including varargs,
 // an array declarator after the parameter name, and qualified String.
 if(ts[0]==='final')ts=ts.slice(1);
 if(ts.slice(0,5).join('')==='java.lang.String')ts=ts.slice(5);
 else if(ts[0]==='String')ts=ts.slice(1);
 else return false;
 return (ts.length===3&&ts[0]==='['&&ts[1]===']'&&simpleName(ts[2]))||
  (ts.length===3&&simpleName(ts[0])&&ts[1]==='['&&ts[2]===']')||
  (ts.length===2&&ts[0]==='...'&&simpleName(ts[1]));
}
export function resolveJavaSubmission(source){
 const ts=tokens(source),types=[];
 let depth=0,parens=0,header=[],current=null,member=[],packageName='';
 for(let i=0;i<ts.length;i++){
  const t=ts[i];
  if(depth===0&&parens===0&&t==='package'){
   const names=[];let j=i+1;
   while(simpleName(ts[j])){names.push(ts[j++]);if(ts[j]!=='.')break;j++;}
   if(!names.length||ts[j]!==';')return error('패키지 선언을 확인해 주세요.');
   packageName=names.join('.');i=j;header=[];continue;
  }
  if(depth===0&&parens===0&&typeKeywords.has(t)&&ts[i-1]!=='.'&&simpleName(ts[i+1])){
   current={name:ts[i+1],public:header.includes('public'),main:false};types.push(current);header=[];i++;continue;
  }
  if(depth===1&&parens===0&&current&&t==='main'&&ts[i-1]==='void'&&ts[i+1]==='('&&member.includes('public')&&member.includes('static')){
   let end=i+2;while(end<ts.length&&ts[end]!==')'&&ts[end]!=='{'&&ts[end]!==';')end++;
   if(ts[end]===')'&&mainArgs(ts.slice(i+2,end)))current.main=true;
  }
  if(t==='('){parens++;}
  else if(t===')'){parens=Math.max(0,parens-1);}
  else if(t==='{'&&parens===0){depth++;if(depth===1)member=[];}
  else if(t==='}'&&parens===0){depth--;if(depth===0){current=null;header=[];}if(depth===1)member=[];}
  else if(t===';'&&parens===0){if(depth===0)header=[];if(depth===1)member=[];}
  else if(parens===0){if(depth===0)header.push(t);else if(depth===1)member.push(t);}
 }
 const publicTypes=types.filter(t=>t.public),mainTypes=types.filter(t=>t.main);
 if(publicTypes.length>1)return error('하나의 Java 소스 파일에는 public 클래스(또는 타입)를 하나만 선언할 수 있습니다.');
 if(!mainTypes.length)return error('실행할 클래스를 찾지 못했습니다. 클래스에 public static void main(String[] args) 메서드를 작성해 주세요.');
 // Prefer the public launch class, as on a conventional Java file. Otherwise
 // require an unambiguous launch class; helper classes do not need a main.
 const launch=publicTypes.find(t=>t.main)??(mainTypes.length===1?mainTypes[0]:null);
 if(!launch)return error('실행할 main 메서드가 여러 클래스에 있습니다. 실행 클래스를 하나로 정해 주세요.');
 const fileType=publicTypes[0]??launch;
 const entry=(packageName?packageName.replaceAll('.','/')+'/':'')+fileType.name+'.java';
 const mainClass=(packageName?packageName+'.':'')+launch.name;
 return {ok:true,request:{entry,files:[{path:entry,content:source}],mainClass,optimization:'debug'}};
}
