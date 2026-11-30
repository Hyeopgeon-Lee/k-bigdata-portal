// A single registry for shared assets. Normalize local runtime imports and HTML/CSS URLs.
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export const root=fileURLToPath(new URL('../',import.meta.url));
export const versions=JSON.parse(readFileSync(new URL('./asset-versions.json',import.meta.url),'utf8'));
const ref=/(["'])((?:\.{1,2}\/|\/?(?:js|css|data|admin|alumni)\/)[^"'\s?#]+?\.(?:js|mjs|css))(?:\?v=([^"'\s#]+))?\1/g;
export function resolveAsset(file,relative){
 const p=path.posix.normalize(relative.startsWith('/')?relative.slice(1):path.posix.join(path.posix.dirname(file),relative));
 return existsSync(path.join(root,p))?p:null;
}
export function normalizeAssetRefs(file,source){
 return source.replace(ref,(full,quote,relative)=>{const version=versions[resolveAsset(file,relative)];return version?quote+relative+'?v='+version+quote:full;});
}
export function runtimeFiles(dir=root){
 return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
  if(e.name.startsWith('.')||['node_modules','ui-screenshots','test-results','vendor','tests','docs','scripts','assets','supabase','apps-script','db'].includes(e.name))return [];
  const f=path.join(dir,e.name);
  return e.isDirectory()?runtimeFiles(f):/\.(html|js|mjs|css)$/.test(e.name)?[path.relative(root,f).replaceAll('\\','/')]:[];
 });
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const fix=process.argv.includes('--fix'),drift=[],seen=new Map();
 for(const f of runtimeFiles()){
  const p=path.join(root,f),text=readFileSync(p,'utf8'),next=normalizeAssetRefs(f,text);
  if(text!==next){drift.push(f);if(fix)writeFileSync(p,next);}
  for(const m of next.matchAll(ref)){const asset=resolveAsset(f,m[2]);if(!asset)continue;if(!seen.has(asset))seen.set(asset,new Set());seen.get(asset).add(m[3]||'unversioned');}
 }
 const inconsistent=[...seen].filter(([,values])=>values.size>1).map(([asset,values])=>asset+': '+[...values].join(', '));
 if(inconsistent.length||(!fix&&drift.length)){console.error('Asset version drift:',[...drift,...inconsistent]);process.exitCode=1;}
 else console.log('Asset versions consistent; '+Object.keys(versions).length+' shared assets managed.');
}
