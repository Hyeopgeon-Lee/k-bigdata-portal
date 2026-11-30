import {mkdir,writeFile,readFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
const out=resolve(import.meta.dirname,'../assets/c-wasm/v0.1.0');
const api='https://api.github.com/repos/cppstudio-io/wasm-clang-runtime/releases/tags/v0.1.0';
const pinned={
 'clang22-noeh':'e01346e33b31a3b3359a317450502bd4feb78cd6ca7fed08aca8601f9ff8834d',
 'lld22-noeh':'63c397c582e193aacd96fbdeb04b1bd32f47ae505f6dc4a569ed08a80ddfeff7',
 'sysroot22.tar':'d991c621cdf9b4640c2cd4aa21abb08491c2ae6ef9917cac5c6065553604bcec'
};
const sha=b=>createHash('sha256').update(b).digest('hex');
const get=async(url,options={})=>{const r=await fetch(url,{...options,signal:AbortSignal.timeout(180000)});if(!r.ok)throw Error(url+' HTTP '+r.status);return r;};
const names=Object.keys(pinned);
await mkdir(out,{recursive:true});
const validate=(name,raw)=>{if(sha(raw)!==pinned[name])throw Error('UNVERIFIED_RELEASE_DIGEST '+name);if(name!=='sysroot22.tar'&&!WebAssembly.validate(raw))throw Error('INVALID_WASM '+name);};
let existing;
try{existing=JSON.parse(await readFile(resolve(out,'manifest.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
if(existing){
 if(existing.tag!=='v0.1.0')throw Error('UNEXPECTED_MANIFEST');
 for(const name of names){
  const gz=await readFile(resolve(out,name+'.gz')),raw=gunzipSync(gz,{maxOutputLength:100*1024*1024}),entry=existing.files[name];
  validate(name,raw);
  if(entry?.sha256!==pinned[name]||entry?.gzipSha256!==sha(gz)||entry?.uncompressedBytes!==raw.length||entry?.compressedBytes!==gz.length)throw Error('INVALID_ASSET_MANIFEST '+name);
  console.log('Verified packaged asset:',name,raw.length,gz.length);
 }
}else{
 const release=await (await get(api,{headers:{'Accept':'application/vnd.github+json','User-Agent':'k-bigdata-portal-c17-build'}})).json();
 if(release.tag_name!=='v0.1.0')throw Error('UNEXPECTED_RELEASE');
 const manifest={release:release.html_url,tag:release.tag_name,files:{}};
 for(const name of names){
  const a=release.assets.find(x=>x.name===name);
  if(!a||a.size>100*1024*1024)throw Error('MISSING_RELEASE_ASSET '+name);
  const url='https://github.com/cppstudio-io/wasm-clang-runtime/releases/download/v0.1.0/'+name;
  if(a.browser_download_url!==url||a.digest!==`sha256:${pinned[name]}`)throw Error('UNEXPECTED_ASSET_METADATA '+name);
  const raw=Buffer.from(await (await get(url)).arrayBuffer());
  if(raw.length!==a.size)throw Error('INVALID_ASSET_SIZE '+name);
  validate(name,raw);
  const gz=gzipSync(raw,{level:9});
  await writeFile(resolve(out,name+'.gz.tmp'),gz);
  await rename(resolve(out,name+'.gz.tmp'),resolve(out,name+'.gz'));
  manifest.files[name]={source:url,uncompressedBytes:raw.length,sha256:sha(raw),compressedBytes:gz.length,gzipSha256:sha(gz)};
  console.log(name,raw.length,gz.length);
 }
 await writeFile(resolve(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
}
