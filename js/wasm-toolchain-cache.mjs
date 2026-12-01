// Public immutable toolchain assets only. No student source or result enters this cache.
// Pins correspond to the checked-in manifests; tests verify both manifests and file digests.
const TOOLCHAINS={
  "c": {
    "root": "../assets/c-wasm/v0.1.0/",
    "revision": 2026120101,
    "fingerprint": "ed23d9e6f2a39868",
    "files": {
      "clang22-noeh": {
        "bytes": 36100574,
        "sha256": "e01346e33b31a3b3359a317450502bd4feb78cd6ca7fed08aca8601f9ff8834d",
        "gzipBytes": 13668502,
        "gzipSha256": "6b5405233d52161483ba546fdfbe2123d9260b085c2b0a1a4e60070f5dcc72aa"
      },
      "lld22-noeh": {
        "bytes": 19183252,
        "sha256": "63c397c582e193aacd96fbdeb04b1bd32f47ae505f6dc4a569ed08a80ddfeff7",
        "gzipBytes": 7694456,
        "gzipSha256": "4e3dc7cabf81053e76e687f40145aa0004daa466cbfbf30c39495d3121e925e3"
      },
      "sysroot22.tar": {
        "bytes": 39876608,
        "sha256": "d991c621cdf9b4640c2cd4aa21abb08491c2ae6ef9917cac5c6065553604bcec",
        "gzipBytes": 6910129,
        "gzipSha256": "b779871e2b596151d873c55237ae3f273a5096879ab0df7584849cdc9337077c"
      }
    }
  },
  "java": {
    "root": "../assets/java-wasm/v0.2.0-p1/",
    "revision": 2026120101,
    "fingerprint": "a9a32aaacfe144ff",
    "files": {
      "compiler.wasm": {
        "bytes": 7854442,
        "sha256": "8c37bce1c6fceeaffeffe93e10834309b67c8b6fb58c6f8a24547afe8be67f5d",
        "gzipBytes": 2319129,
        "gzipSha256": "3c98d0b35927c600c47efc29ca877a2b523814a366928cce8a02f6b29197f13e"
      },
      "sdk.bin": {
        "bytes": 1261778,
        "sha256": "738a82b7d7e7ff8d98b07bb076785da7035847a166afb8446fd150c4efce6103",
        "gzipBytes": 224888,
        "gzipSha256": "bb8658ae09631db629f85a9ea838f4c47275decd5f251c1805464f6b664e7825"
      },
      "runtime.bin": {
        "bytes": 23710714,
        "sha256": "781cd520691e5f2b5ae7b8feb00101dd3f5c7c4c1f9d1ac63fe5e781e0af8d47",
        "gzipBytes": 16997975,
        "gzipSha256": "65f1764ebf75ca184c50ccc740c30d013603fde7dfe54ec3012e82d5ab2e1ab6"
      }
    }
  }
};

const CACHE_PREFIX='kbigdata-wasm-runtime:';
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
export function toolchainCacheName(language){
 const config=TOOLCHAINS[language];
 if(!Object.hasOwn(TOOLCHAINS,language))throw Error('지원하지 않는 실행기');
 return `${CACHE_PREFIX}${language}:${config.revision}:${config.fingerprint}`;
}
async function readExact(stream,length,onProgress=()=>{}){
 if(!stream)throw Error('실행기 파일 본문 없음');
 const reader=stream.getReader(),bytes=new Uint8Array(length);let offset=0;
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;
   if(offset+value.byteLength>length)throw Error('실행기 파일 크기 초과');
   const before=offset;bytes.set(value,offset);offset+=value.byteLength;
   if(offset===length||Math.floor(before/524288)!==Math.floor(offset/524288))onProgress(offset);
  }
  if(offset!==length)throw Error('실행기 파일 크기 불일치');
  return bytes;
 }finally{try{await reader.cancel();}catch{}}
}
async function verifyResponse(response,expected,onProgress,onVerify){
 if(response.status!==200)throw Error('실행기 파일 로드 실패');
 const compressed=await readExact(response.body,expected.gzipBytes,onProgress);
 onVerify();
 if(await digest(compressed)!==expected.gzipSha256)throw Error('실행기 압축 파일 무결성 검사 실패');
 const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
 const raw=await readExact(stream,expected.bytes);
 if(await digest(raw)!==expected.sha256)throw Error('실행기 무결성 검사 실패');
 return {compressed,raw};
}
async function tryOpen(cacheName){try{return await globalThis.caches?.open(cacheName)??null;}catch{return null;}}

// Only known, version-pinned C and Java resources may pass this loader. Cache API
// is optional: blocked/quota-limited browsers fall back to normal HTTP caching.
// A corrupt cached response is never executed or persisted again.
export async function loadToolchainAsset(language,name,onStatus=()=>{}){
 const config=TOOLCHAINS[language];
 if(!Object.hasOwn(TOOLCHAINS,language)||!Object.hasOwn(config.files,name))throw Error('등록되지 않은 실행기 파일');
 const expected=config.files[name],url=new URL(config.root+name+'.gz',import.meta.url).href;
 const report=(stage,bytes)=>onStatus({stage,file:name,bytes,totalBytes:expected.gzipBytes});
 report('cache_lookup');
 const cache=await tryOpen(toolchainCacheName(language));
 let cached=null,repair=false;
 if(cache){try{cached=await cache.match(url);}catch{}}
 if(cached){
  try{
   const {raw}=await verifyResponse(cached,expected,()=>{},()=>report('verify_cache'));
   report('cache_hit',expected.gzipBytes);
   return raw;
  }catch{
   repair=true;
   try{await cache.delete(url);}catch{}
  }
 }
 // A cache miss may still use the browser HTTP cache. A bad response must be
 // retried once with a forced fresh request, not the same stale HTTP entry.
 let lastError;
 for(const mode of repair?['reload']:['force-cache','reload']){
  try{
   report(mode==='reload'?'download':'fetch',0);
   const response=await fetch(url,{cache:mode,credentials:'omit',redirect:'error'});
   const result=await verifyResponse(response,expected,bytes=>report(mode==='reload'?'download':'fetch',bytes),()=>report('verify'));
   // Write only after both compressed and decompressed hashes pass. Never store
   // arbitrary Response headers, requests with credentials, or unverified bytes.
   if(cache){try{await cache.put(url,new Response(result.compressed,{headers:{'Content-Type':'application/gzip'}}));}catch{}}
   return result.raw;
  }catch(e){lastError=e;}
 }
 throw Error(`${name}: ${lastError?.message||'실행기 파일 확인 실패'}`);
}

// Keep the current version and any newer version (an older open tab may still
// run). Delete only this language's explicitly namespaced, older revisions.
// Call after all assets/initialization succeed; unsupported storage is harmless.
export async function pruneOldToolchainCaches(language){
 if(!Object.hasOwn(TOOLCHAINS,language))return;
 const config=TOOLCHAINS[language],prefix=CACHE_PREFIX+language+':';
 try{
  if(!globalThis.caches)return;
  for(const name of await caches.keys()){
   if(!name.startsWith(prefix))continue;
   const match=/^(\d{10}):[0-9a-f]{16}$/.exec(name.slice(prefix.length));
   if(match&&Number(match[1])<config.revision){try{await caches.delete(name);}catch{}}
  }
 }catch{}
}
