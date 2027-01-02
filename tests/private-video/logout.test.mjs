import assert from 'node:assert/strict';
import {endMediaSession,markMediaSession,revokePortalLogout} from '../../js/private-video-logout.mjs';
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
let notices=0;const notify=()=>{notices++;};
const noNetwork=()=>{throw Error('network should never be called');};
eq(await endMediaSession({storage,fetcher:noNetwork,notify}),true);eq(notices,1);
markMediaSession(storage);eq([...data.values()],['1']);
eq(await endMediaSession({storage,fetcher:noNetwork,notify}),true);eq(data.size,0);eq(notices,2);
markMediaSession(storage);eq(await endMediaSession({storage,notify:()=>{throw Error('fixture');}}),false);eq(data.size,0);
eq(await endMediaSession({storage:{removeItem(){throw Error('fixture');}},notify}),false);eq(notices,3);
for(const a of ['ok','return-error','throw','data-false'])for(const b of ['ok','return-error','throw']){
 let steps=[];const outcome=await revokePortalLogout({client:{rpc:async name=>{steps.push(name);if(a==='throw')throw Error();return {data:a==='data-false'?false:null,error:a==='return-error'?Error():null};},auth:{signOut:async()=>{steps.push('signOut');if(b==='throw')throw Error();return {error:b==='return-error'?Error():null};}}},endMedia:async()=>false});
 eq(steps,['revoke_portal_session','signOut']);eq(outcome,{portal:a==='ok',auth:b==='ok',media:false});
}
console.log('PASS logout result, local Blob cleanup (no network), and independent failure paths',n);
