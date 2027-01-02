import assert from 'node:assert/strict';
import {endMediaSession,markMediaSession,revokePortalLogout} from '../../js/private-video-logout.mjs';
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
let calls=0,notices=0;const notify=()=>{notices++;};
const good=async(url,opts)=>{calls++;eq(url,'https://video.k-bigdata.kr/session/end');eq(opts.method,'POST');eq(opts.credentials,'include');eq(opts.cache,'no-store');eq(opts.keepalive,true);return {ok:true};};
eq(await endMediaSession({storage,fetcher:good,notify}),true);eq(calls,0);eq(notices,1);
markMediaSession(storage);eq([...data.values()],['1']);
eq(await endMediaSession({storage,fetcher:async()=>({ok:false}),notify}),false);eq(data.size,1);
eq(await endMediaSession({storage,fetcher:async()=>{throw Error('offline');},notify}),false);eq(data.size,1);
eq(await endMediaSession({storage,fetcher:good,secure:false}),true);eq(calls,0);eq(data.size,1);
eq(await endMediaSession({storage,fetcher:good,notify}),true);eq(calls,1);eq(data.size,0);
for(const a of ['ok','return-error','throw','data-false'])for(const b of ['ok','return-error','throw']){
 let steps=[];const outcome=await revokePortalLogout({client:{rpc:async name=>{steps.push(name);if(a==='throw')throw Error();return {data:a==='data-false'?false:null,error:a==='return-error'?Error():null};},auth:{signOut:async()=>{steps.push('signOut');if(b==='throw')throw Error();return {error:b==='return-error'?Error():null};}}},endMedia:async()=>false});
 eq(steps,['revoke_portal_session','signOut']);eq(outcome,{portal:a==='ok',auth:b==='ok',media:false});
}
console.log('PASS logout result, best-effort media purge, and independent failure paths',n);
