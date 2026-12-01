import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {loadToolchainAsset,toolchainCacheName,pruneOldToolchainCaches} from '../js/wasm-toolchain-cache.mjs';

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const roots={c:'v0.1.0',java:'v0.2.0-p1'};
const file=(lang,name)=>new URL(`../assets/${lang}-wasm/${roots[lang]}/${name}`,import.meta.url);
const sdk=await readFile(file('java','sdk.bin.gz'));
const sdkURL=file('java','sdk.bin.gz').href,javaCache=toolchainCacheName('java');
function setup(t,{failure,network=async()=>new Response(sdk)}={}){
 const originalFetch=globalThis.fetch,originalCaches=globalThis.caches,buckets=new Map(),requests=[];
 const storage={
  async open(name){
   if(failure==='open')throw Error('blocked');
   if(!buckets.has(name))buckets.set(name,new Map());
   const bucket=buckets.get(name);
   return {
    async match(url){if(failure==='match')throw Error('blocked');return bucket.get(url)?.clone();},
    async put(url,response){if(failure==='put')throw Error('quota');bucket.set(url,response.clone());},
    async delete(url){return bucket.delete(url);}
   };
  },
  async keys(){return [...buckets.keys()];},
  async delete(name){return buckets.delete(name);}
 };
 globalThis.caches=failure==='absent'?undefined:storage;
 globalThis.fetch=async(url,options)=>{requests.push({url,options});return network(url,options);};
 t.after(()=>{globalThis.fetch=originalFetch;if(originalCaches===undefined)delete globalThis.caches;else globalThis.caches=originalCaches;});
 return {buckets,requests,storage};
}
test('pinned manifest fingerprints, compressed and raw hashes for all six actual assets',async t=>{
 const {requests,buckets}=setup(t,{network:async url=>new Response(await readFile(new URL(url)))});
 for(const lang of Object.keys(roots)){
  const manifest=await readFile(file(lang,'manifest.json'));
  assert.ok(toolchainCacheName(lang).endsWith(hash(manifest).slice(0,16)));
  const pins=JSON.parse(manifest).files??JSON.parse(manifest);
  for(const [name,pin] of Object.entries(pins)){
   const gz=await readFile(file(lang,name+'.gz'));
   assert.equal(gz.length,(pin.gzipBytes??pin.compressedBytes));assert.equal(hash(gz),pin.gzipSha256);
   const raw=await loadToolchainAsset(lang,name);
   assert.equal(raw.length,(pin.bytes??pin.uncompressedBytes));assert.equal(hash(raw),pin.sha256);
   assert.equal(buckets.get(toolchainCacheName(lang)).size,Object.keys(pins).indexOf(name)+1);
  }
 }
 assert.equal(requests.length,6);
 assert.ok(requests.every(r=>r.options.cache==='force-cache'&&r.options.credentials==='omit'&&r.options.redirect==='error'));
});
test('warm cache avoids fetch; corruption triggers one forced fresh request',async t=>{
 const {requests,buckets}=setup(t);const stages=[];
 const load=()=>loadToolchainAsset('java','sdk.bin',s=>stages.push(s.stage));
 assert.equal(hash(await load()),hash(gunzipSync(sdk)));
 assert.equal(requests.length,1);stages.length=0;
 assert.equal(hash(await load()),hash(gunzipSync(sdk)));
 assert.equal(requests.length,1);assert.deepEqual(stages,['cache_lookup','verify_cache','cache_hit']);
 const damaged=Buffer.from(sdk);damaged[100]^=1;
 buckets.get(javaCache).set(sdkURL,new Response(damaged));stages.length=0;
 assert.equal(hash(await load()),hash(gunzipSync(sdk)));
 assert.equal(requests.length,2);assert.equal(requests[1].options.cache,'reload');
 assert.ok(stages.includes('download'));
 assert.equal(hash(Buffer.from(await buckets.get(javaCache).get(sdkURL).clone().arrayBuffer())),hash(sdk));
});
test('bad network body retried and never persisted',async t=>{
 const {requests,buckets}=setup(t,{network:async()=>new Response(new Uint8Array([1,2,3]))});
 await assert.rejects(loadToolchainAsset('java','sdk.bin'),/크기 불일치/);
 assert.deepEqual(requests.map(r=>r.options.cache),['force-cache','reload']);
 assert.equal(buckets.get(javaCache).size,0);
});
test('corrupt cache with failed network does not retain invalid entry',async t=>{
 const {requests,buckets,storage}=setup(t,{network:async()=>new Response('bad',{status:503})});
 await (await storage.open(javaCache)).put(sdkURL,new Response('bad'));
 await assert.rejects(loadToolchainAsset('java','sdk.bin'),/로드 실패/);
 assert.equal(requests.length,1);assert.equal(requests[0].options.cache,'reload');assert.equal(buckets.get(javaCache).size,0);
});
for(const failure of ['absent','open','match','put'])test(`unavailable Cache API (${failure}) falls back safely`,async t=>{
 const {requests}=setup(t,{failure});
 assert.equal(hash(await loadToolchainAsset('java','sdk.bin')),hash(gunzipSync(sdk)));
 assert.equal(requests.length,1);
});
test('not an arbitrary URL cache and prune only older matching revisions',async t=>{
 const {requests,buckets,storage}=setup(t);
 for(const [lang,name] of [['java','../secret'],['python','sdk.bin'],['java','constructor']]){
  await assert.rejects(loadToolchainAsset(lang,name),/등록되지 않은/);
 }
 assert.equal(requests.length,0);
 const old='kbigdata-wasm-runtime:java:2020010101:0000000000000000';
 const keep=[javaCache,'kbigdata-wasm-runtime:java:9999999999:0000000000000000','kbigdata-wasm-runtime:c:2020010101:0000000000000000','kbigdata-wasm-runtime:java:custom','other-cache'];
 for(const n of [old,...keep])await storage.open(n);
 await pruneOldToolchainCaches('java');assert.deepEqual([...buckets.keys()],keep);
});
