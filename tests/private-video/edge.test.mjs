import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createPilotHandler} from '../../supabase/functions/practice-video-pilot/core.mjs';
const base='https://fixture.supabase.co',origin='https://portal.k-bigdata.kr',id='IND-P-2099-R1-Q001',jwt='a.b.c',bytes=new TextEncoder().encode('fixture bytes'),sha=createHash('sha256').update(bytes).digest('hex');
const meta={version:1,size_bytes:bytes.length,sha256:sha},manifest={...meta,caption_bytes:bytes.length,caption_sha256:sha};
const resJSON=x=>new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}});
let calls=[],mode='ok',kind='mp4',n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++};
const handler=createPilotHandler({base,anonKey:'fixture-anon',serviceKey:'fixture-service',fetcher:async(url,opt)=>{
 calls.push({url,opt});
 if(url.endsWith('/portal_practice_video_reserve')){
  eq(opt.headers.Authorization,'Bearer '+jwt);eq(opt.headers.apikey,'fixture-anon');eq(opt.redirect,'manual');
  if(mode==='deny')return resJSON(null);if(mode==='unauth')return new Response(null,{status:401});if(mode==='redirect')return new Response(null,{status:302,headers:{Location:'https://forbidden.example'}});
  return resJSON(mode==='oversize'?{...meta,size_bytes:26214401}:mode==='badmeta'?{...meta,version:2}:mode==='badsha'?{...meta,sha256:'f'.repeat(64)}:meta);
 }
 if(url.includes('/storage/v1/object/authenticated/')){
  eq(url,base+'/storage/v1/object/authenticated/practice-video-pilot-private/'+id+'/v1.'+kind);eq(opt.headers.Authorization,'Bearer fixture-service');eq(opt.redirect,'manual');
  if(mode==='missing')return new Response(null,{status:404});if(mode==='too-long')return new Response(new Uint8Array(bytes.length+1));if(mode==='too-short')return new Response(bytes.slice(0,1));return new Response(bytes);
 }
 if(url.endsWith('/portal_practice_video_access')){eq(opt.headers.Authorization,'Bearer '+jwt);return resJSON(mode==='revoked'?null:mode==='changed'?{...manifest,version:2}:manifest);}
 throw Error('unexpected');
}});
const req=(obj={id,version:1,kind},opts={})=>new Request(base+'/functions/v1/practice-video-pilot',{method:opts.method||'POST',headers:{Origin:opts.origin??origin,Authorization:opts.auth??'Bearer '+jwt,'Content-Type':opts.type??'application/json'},...((opts.method==='OPTIONS'||opts.method==='GET')?{}:{body:JSON.stringify(obj)})});
async function check(obj,opts,status,count){calls=[];const response=await handler(req(obj,opts));eq(response.status,status);eq(calls.length,count);assert.match(response.headers.get('cache-control'),/no-store/);n++;return response;}
await check(undefined,{origin:'https://evil.example'},403,0);
await check(undefined,{origin:''},403,0);
await check(undefined,{method:'GET'},405,0);
await check(undefined,{method:'OPTIONS'},204,0);
await check(undefined,{auth:'Bearer malformed'},401,0);
await check(undefined,{auth:''},401,0);
await check(undefined,{type:'text/plain'},400,0);
await check({id:'../bad',version:1,kind}, {},400,0);
await check({id,version:0,kind},{},400,0);
await check({id,version:1,kind:'../x'},{},400,0);
await check({id,version:1,kind,path:'evil'},{},400,0);
await check({id:'x'.repeat(600),version:1,kind},{},400,0);
for(const m of ['deny','unauth','redirect','oversize','badmeta']){mode=m;await check(undefined,{},403,1);}
mode='missing';await check(undefined,{},404,2);
mode='badsha';await check(undefined,{},502,2);
mode='too-long';await check(undefined,{},503,2);
mode='too-short';await check(undefined,{},502,2);
for(const m of ['revoked','changed']){mode=m;await check(undefined,{},403,3);}
mode='ok';
for(const k of ['mp4','vtt']){kind=k;const r=await check(undefined,{},200,3);eq(r.headers.get('access-control-allow-origin'),origin);eq(r.headers.get('vary'),'Origin, Authorization');eq(r.headers.get('content-length'),String(bytes.length));eq(new Uint8Array(await r.arrayBuffer()),bytes);eq(r.headers.get('content-type').split(';')[0],k==='mp4'?'video/mp4':'text/vtt');}
console.log('PASS owner-JWT Edge gates, bounded private download, hash, post-read recheck, no-store, fixed object path',n);
