import {mkdir,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {resolve} from 'node:path';
const out=resolve(import.meta.dirname,'../assets/c-wasm/v0.1.0');
const api='https://api.github.com/repos/cppstudio-io/wasm-clang-runtime/releases/tags/v0.1.0';
const sha=b=>createHash('sha256').update(b).digest('hex');
const get=async(url,options={})=>{const r=await fetch(url,{...options,signal:AbortSignal.timeout(180000)});if(!r.ok)throw Error(url+' HTTP '+r.status);return r;};
const release=await (await get(api,{headers:{'Accept':'application/vnd.github+json','User-Agent':'k-bigdata-portal-c17-build'}})).json();
if(release.tag_name!=='v0.1.0')throw Error('UNEXPECTED_RELEASE');
await mkdir(out,{recursive:true});
const names=['clang22-noeh','lld22-noeh','sysroot22.tar'],manifest={release:release.html_url,tag:release.tag_name,files:{}};
for(const name of names){
 const a=release.assets.find(x=>x.name===name);
 if(!a||a.size>100*1024*1024)throw Error('MISSING_RELEASE_ASSET '+name);
 const url='https://github.com/cppstudio-io/wasm-clang-runtime/releases/download/v0.1.0/'+name;
 if(a.browser_download_url!==url)throw Error('UNEXPECTED_ASSET_URL');
 const raw=Buffer.from(await (await get(url)).arrayBuffer());
 if(raw.length!==a.size||a.digest!==`sha256:${sha(raw)}`)throw Error('UNVERIFIED_RELEASE_DIGEST '+name);
 if(name!=='sysroot22.tar'&&!WebAssembly.validate(raw))throw Error('INVALID_WASM '+name);
 const gz=gzipSync(raw,{level:9});
 await writeFile(resolve(out,name+'.gz.tmp'),gz);
 await rename(resolve(out,name+'.gz.tmp'),resolve(out,name+'.gz'));
 manifest.files[name]={source:url,uncompressedBytes:raw.length,sha256:sha(raw),compressedBytes:gz.length,gzipSha256:sha(gz)};
 console.log(name,raw.length,gz.length);
}
await writeFile(resolve(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
