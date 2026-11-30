// C17 compiler adapter using cppstudio-io/wasm-clang-runtime v0.1.0
// (Clang/LLD 22.1.8 noeh). Use browser_wasi_shim instead of upstream memfs:
// compilation gets a fresh virtual filesystem; execution gets strictly stdio.
import WASI from './vendor/browser-wasi-shim/wasi.js';
import {File,Directory,PreopenDirectory,OpenFile,ConsoleStdout} from './vendor/browser-wasi-shim/fs_mem.js';

export const C_ENGINE='wasm-clang-runtime-0.1.0-clang-22.1.8';
export const MAX_OUTPUT=12000;
export const C_ASSET_NAMES=['clang22-noeh','lld22-noeh','sysroot22.tar'];
const enc=new TextEncoder(),dec=new TextDecoder();
const clean=s=>s.replace(/\x1b\[[0-9;]*m/g,'').slice(0,4000);
class OutputLimit extends Error {}
function outputBuffer(limit=MAX_OUTPUT){
 let size=0,chunks=[];
 return {write(bytes){size+=bytes.byteLength;if(size>limit)throw new OutputLimit('출력 한도 초과');chunks.push(bytes.slice());},
 text(){const out=new Uint8Array(size>limit?chunks.reduce((n,c)=>n+c.length,0):size);let offset=0;for(const c of chunks){out.set(c,offset);offset+=c.length;}return dec.decode(out);}};
}
function stdio(stdin='',limit=MAX_OUTPUT){
 const stdout=outputBuffer(limit),stderr=outputBuffer(limit);
 return {stdout,stderr,fds:[new OpenFile(new File(enc.encode(stdin),{readonly:true})),new ConsoleStdout(b=>stdout.write(b)),new ConsoleStdout(b=>stderr.write(b))]};
}
// The upstream SDK is a POSIX PAX tar archive (extended paths and timestamps).
// Respect PAX/GNU long path records without extracting to a host filesystem.
function paxFields(data){
 const fields=Object.create(null);let p=0;
 while(p<data.length){
  const space=data.indexOf(32,p);if(space<0)throw Error('INVALID_PAX_RECORD');
  const length=Number(dec.decode(data.subarray(p,space))),end=p+length;
  if(!Number.isSafeInteger(length)||end<=space+1||end>data.length||data[end-1]!==10)throw Error('INVALID_PAX_RECORD');
  const field=dec.decode(data.subarray(space+1,end-1)),eq=field.indexOf('=');
  if(eq<1)throw Error('INVALID_PAX_FIELD');fields[field.slice(0,eq)]=field.slice(eq+1);p=end;
 }
 return fields;
}
export function parseSysroot(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length>100*1024*1024)throw Error('INVALID_SYSROOT');
 const files=[],seen=new Set();let extended={};
 for(let p=0;p+512<=bytes.length;){
  const h=bytes.subarray(p,p+512);if(h.every(b=>b===0))break;
  const str=(a,b)=>dec.decode(h.subarray(a,b)).split('\0')[0].trim();
  const name=str(0,100),prefix=h[262]===0?str(345,500):"",headerName=(prefix?prefix+'/':'')+name;
  const sizeText=str(124,136);if(!/^[0-7]+$/.test(sizeText))throw Error('INVALID_TAR_SIZE');
  const size=parseInt(sizeText,8),start=p+512,type=h[156];
  if(!Number.isSafeInteger(size)||start+size>bytes.length)throw Error('INVALID_TAR_ENTRY');
  const data=bytes.subarray(start,start+size);p=start+Math.ceil(size/512)*512;
  if(type===120){extended={...extended,...paxFields(data)};continue;}
  if(type===103){paxFields(data);continue;} // global metadata (timestamps, ownership) is not needed
  if(type===76){extended.path=dec.decode(data).split('\0')[0].replace(/\n$/,'');continue;}
  if(type===75)continue; // GNU long link target; symlinks are not exposed
  const raw=extended.path||headerName;
  if(extended.size!==undefined&&Number(extended.size)!==size)throw Error('UNSUPPORTED_PAX_SIZE');
  extended={};
  const path=raw.replace(/^\.\//,'').replace(/^\/+|\/+$/g,'');
  if(path.split('/').some(x=>x==='..'||(x==='.'&&type!==53))||path.includes('\\')||path.includes('\0'))throw Error('INVALID_TAR_ENTRY');
  if((type===0||type===48)&&!path.split('/').at(-1).startsWith('._')){
   if(!path)throw Error('INVALID_TAR_PATH');if(seen.has(path))throw Error('DUPLICATE_TAR_ENTRY');seen.add(path);files.push([path,data]);
  }else if(![0,48,53,49,50].includes(type))throw Error('UNSUPPORTED_TAR_ENTRY '+raw);
 }
 if(!files.length)throw Error('EMPTY_SYSROOT');
 return files;
}
function makeRoot(files){
 const map=new Map();
 for(const [path,bytes] of files){
  const parts=path.split('/');let dir=map;
  for(const part of parts.slice(0,-1)){if(!dir.has(part))dir.set(part,new Directory(new Map()));dir=dir.get(part).contents;}
  dir.set(parts.at(-1),new File(bytes,{readonly:true}));
 }
 const fix=(directory)=>{for(const entry of directory.contents.values())if(entry instanceof Directory){entry.parent=directory;fix(entry);}};
 const root=new PreopenDirectory('/',map);fix(root.dir);return root;
}
async function start(module,args,io,root){
 const wasi=new WASI(args,[],root?[...io.fds,root]:io.fds,{debug:false});
 const allowed=new Set(["args_sizes_get","args_get","environ_sizes_get","environ_get","proc_exit","fd_read","fd_write","fd_close","fd_fdstat_get","fd_prestat_get","fd_filestat_get","fd_seek","fd_tell","fd_fdstat_set_flags","clock_time_get","clock_res_get","random_get","sched_yield","poll_oneoff"]);
 const imports={};
 for(const i of WebAssembly.Module.imports(module)){
  if(!['wasi_snapshot_preview1','wasi_unstable'].includes(i.module)||i.kind!=='function')throw Error('UNSUPPORTED_WASM_IMPORT '+i.module+'.'+i.name);
  (imports[i.module]??={})[i.name]=(root||allowed.has(i.name))&&wasi.wasiImport[i.name]?wasi.wasiImport[i.name]:()=>76;
 }
 const instance=await WebAssembly.instantiate(module,imports);
 return wasi.start(instance);
}
// Build C instead of C++: direct cc1 + wasm-ld flags matching upstream toolchain.
// Compiled student module has a linker-enforced 64MiB linear-memory maximum.
export async function compileC({clang,lld,files},source){
 const root=makeRoot(files),name='main.c',obj='main.o',wasm='main.wasm';
 root.dir.contents.set(name,new File(enc.encode(source)));
 const io=stdio('',32000);
 let exit;
 try{
  exit=await start(clang,['clang','-cc1','-triple','wasm32-unknown-wasi','-emit-obj','-isysroot','/',
   '-internal-isystem','/include/wasm32-wasip1','-internal-isystem','/include','-internal-isystem','/lib/clang/22/include',
   '-ferror-limit','12','-Werror=implicit-function-declaration','-std=c17','-O0','-o',obj,'-x','c',name],io,root);
 }catch(e){const diagnostic=io.stderr.text()+io.stdout.text();if(/error:/i.test(diagnostic))return {status:'syntax',message:clean(diagnostic)};throw e;}
 if(exit!==0||!root.dir.contents.has(obj))return {status:'syntax',message:clean(io.stderr.text()||io.stdout.text()||'C17 컴파일 실패')};
 const link=stdio('',32000);
 try{exit=await start(lld,['wasm-ld','--export-dynamic','--max-memory=67108864','-z','stack-size=1048576','-L/lib/wasm32-wasip1','/lib/wasm32-wasip1/crt1.o',obj,'-lc','-lclang_rt.builtins','-o',wasm],link,root);}
 catch(e){const diagnostic=link.stderr.text()+link.stdout.text();if(/error:/i.test(diagnostic))return {status:'syntax',message:clean(diagnostic)};throw e;}
 if(exit!==0||!root.dir.contents.has(wasm))return {status:'syntax',message:clean(link.stderr.text()||link.stdout.text()||'링크 오류')};
 return {status:'ready',module:await WebAssembly.compile(root.dir.contents.get(wasm).data)};
}
export async function executeC(module,stdin){
 const io=stdio(stdin);
 try{
  const exitCode=await start(module,['main.wasm'],io);
  return {status:exitCode===0?'ok':'runtime',output:io.stdout.text(),message:exitCode===0?'':'프로그램 종료 코드: '+exitCode};
 }catch(e){return {status:e instanceof OutputLimit?'output_limit':'runtime',output:io.stdout.text(),message:e instanceof OutputLimit?'출력은 12,000바이트까지 지원합니다.':String(e.message||e).slice(0,300)};}
}
