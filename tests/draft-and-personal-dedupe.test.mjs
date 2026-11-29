import test from 'node:test';
import assert from 'node:assert/strict';
const flush=async()=>{for(let i=0;i<15;i++)await Promise.resolve();};
test('draft saves coalesce identical content and never cross an account switch',async()=>{
 const originalSet=globalThis.setTimeout,originalClear=globalThis.clearTimeout;
 const timers=new Map();let next=0;const writes=[];
 globalThis.setTimeout=fn=>{const id=++next;timers.set(id,fn);return id;};
 globalThis.clearTimeout=id=>timers.delete(id);
 globalThis.portalLearning={read:true,write:true,expires:Date.now()+60000};
 globalThis.portalVerifiedUserId='A';
 globalThis.portalSupabaseClient={from:()=>({upsert:async row=>{writes.push(row);return {error:null};}})};
 try{
  const {debounceCloudDraft}=await import('../js/learning-activity.mjs');
  const run=async()=>{const fns=[...timers.values()];timers.clear();for(const fn of fns)fn();await flush();};
  debounceCloudDraft('coding','JAVA-001','text');debounceCloudDraft('coding','JAVA-001','text');
  assert.equal(timers.size,1);
  await run();assert.equal(writes.length,1);
  debounceCloudDraft('coding','JAVA-001','text');assert.equal(timers.size,0);
  debounceCloudDraft('coding','JAVA-001','old account');
  globalThis.portalVerifiedUserId='B';await run();assert.equal(writes.length,1);
  debounceCloudDraft('coding','JAVA-001','new account');await run();
  assert.deepEqual(writes.map(x=>[x.user_id,x.draft_text]),[['A','text'],['B','new account']]);
 }finally{globalThis.setTimeout=originalSet;globalThis.clearTimeout=originalClear;}
});
test('recent service saves are owner-scoped and deduplicated; old state is hidden',async()=>{
 const writes=[];const events=new EventTarget();
 globalThis.window=events;
 globalThis.portalLearning={read:true,write:true,expires:Date.now()+60000};
 globalThis.portalVerifiedUserId='A';
 globalThis.portalSupabaseClient={from:()=>({upsert:async row=>{writes.push(row);return {error:null};}})};
 const data=new Map();
 Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)}});
 const {recordService,getRecent}=await import('../js/portal-personal.js');
 recordService('coding');recordService('coding');await flush();
 assert.equal(writes.length,1);assert.deepEqual(getRecent(),['coding']);
 globalThis.portalVerifiedUserId='B';assert.deepEqual(getRecent(),[]);
 recordService('coding');await flush();
 assert.equal(writes.length,2);assert.deepEqual(writes.map(x=>x.user_id),['A','B']);
 globalThis.portalVerifiedUserId='A';
 recordService('room');globalThis.portalVerifiedUserId='B';await flush();
 assert.equal(writes.length,2);
});
