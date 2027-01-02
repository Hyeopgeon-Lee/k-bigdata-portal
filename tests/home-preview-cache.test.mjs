import assert from 'node:assert/strict';
import {test} from 'node:test';
import {HOME_CACHE_KEY,SHORTCUT_TTL,DAILY_TTL,verifiedScope,readHomePreview,writeHomePreview,prepareHomePreviewCache,clearHomePreviewCache,invalidateHomePreview,homeStudent,homeAlumni} from '../js/home-preview-cache.mjs';
const account=(id='a',profile={})=>({portalVerifiedUserId:id,portalLearning:{read:true,write:true,expires:Date.now()+3600000},portalVerifiedContext:{user:{id},isAdmin:false,profile:{approval_status:'approved',signup_type:'student',academic_year:1,enrollment_status:'enrolled',...profile}}});
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
test('tab cache only usable after verified account, with strict TTL and account/role binding',()=>{
 const a=account(),b=account('b'),s=storage(),store=()=>s,now=Date.now();
 const opts={win:a,store,now};
 writeHomePreview('shortcuts',{favorites:['practical'],recent:[]},opts);
 writeHomePreview('daily',{day:'2026-12-08',count:2},opts);
 assert.equal(readHomePreview('daily',DAILY_TTL,{...opts,now:now+DAILY_TTL-1}).value.count,2);
 assert.equal(readHomePreview('daily',DAILY_TTL,{...opts,now:now+DAILY_TTL}),null);
 assert.equal(readHomePreview('shortcuts',SHORTCUT_TTL,{...opts,now:now+SHORTCUT_TTL}),null);
 for(const win of [{},b,{...a,portalHomeRevalidating:true},{...a,portalLearning:{...a.portalLearning,read:false}},account('a',{academic_year:2}),account('a',{approval_status:'pending'})]){
  assert.equal(readHomePreview('shortcuts',SHORTCUT_TTL,{...opts,win}),null);
 }
 invalidateHomePreview('daily',{store});assert.equal(readHomePreview('daily',DAILY_TTL,opts),null);
 assert.equal(readHomePreview('shortcuts',SHORTCUT_TTL,opts).value.favorites[0],'practical');
 prepareHomePreviewCache({win:b,store});assert.equal(s.getItem(HOME_CACHE_KEY),undefined);
 writeHomePreview('shortcuts',{favorites:[],recent:[]},opts);clearHomePreviewCache(store);assert.equal(s.getItem(HOME_CACHE_KEY),undefined);
});
test('role gates exclude admin, alumni, missing grade and unauthorized account; storage errors fall back',()=>{
 const a=account();assert.ok(homeStudent(a));assert.equal(homeAlumni(a),false);
 const graduate=account('a',{enrollment_status:'graduated'});assert.ok(homeAlumni(graduate));assert.equal(homeStudent(graduate),false);
 assert.equal(homeStudent(account('a',{academic_year:null})),false);
 assert.equal(homeStudent({...a,portalVerifiedContext:{...a.portalVerifiedContext,isAdmin:true}}),false);
 assert.equal(verifiedScope({...a,portalLearning:{...a.portalLearning,expires:Date.now()-1}}),null);
 const store=()=>{throw Error('denied')};
 assert.doesNotThrow(()=>writeHomePreview('daily',{day:'2026-12-08',count:1},{win:a,store}));
 assert.equal(readHomePreview('daily',DAILY_TTL,{win:a,store}),null);
});

test('daily cache keeps only valid own-round identifier, not raw payload',()=>{const win=account(),s=storage(),store=()=>s,opts={win,store,now:Date.now()};writeHomePreview('daily',{day:'2026-12-08',count:2,latest_id:'IND-P-2099-R1-Q001',answer:'synthetic secret'},opts);assert.equal(readHomePreview('daily',DAILY_TTL,opts).value.latest_id,'IND-P-2099-R1-Q001');assert.ok(!s.getItem(HOME_CACHE_KEY).includes('synthetic secret'));writeHomePreview('daily',{day:'2026-12-08',count:1,latest_id:'../invalid'},opts);assert.equal(readHomePreview('daily',DAILY_TTL,opts).value.latest_id,null);});
