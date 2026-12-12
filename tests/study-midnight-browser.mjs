import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
const base=process.env.PORTAL_BASE_URL||'http://127.0.0.1:8766';
const out=process.env.OUTPUT||'../study-screenshots';
const baseline=process.env.BASELINE==='1';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const evidence=[];
try {
 for(const width of [360,390,768,1280,1440]){
  const ctx=await browser.newContext({viewport:{width,height:1000}});
  await approvedStudent(ctx);
  await ctx.route(/https:\/\/(?!esm\.sh\/@supabase\/supabase-js@)/,route=>route.abort());
  const session={id:'qa-session',user_id:'fixture',started_at:'2026-11-30T10:00:00.000Z',status:'active',paused_at:null,break_seconds:0,duration_seconds:null,overnight_confirmed_at:null};
  await ctx.addInitScript(({session})=>{
   localStorage.setItem('__qa_supabase_storage_v2',JSON.stringify({study_sessions:[session],study_weekly_plans:[]}));
  },{session});
  const p=await ctx.newPage();
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.setFixedTime(new Date('2026-11-30T14:59:50.000Z'));
  await p.goto(base+'/study.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.querySelector('#study-live-label')?.textContent==='공부시간 기록 중',{},{timeout:15000});
  const panel=p.locator('section[aria-labelledby="study-today-heading"]');
  const button=p.locator('#study-session-primary');
  const snapshot=async(name)=>{
   await panel.scrollIntoViewIfNeeded();
   await panel.screenshot({path:out+'/'+width+'-'+name+'.png'});
   return await button.evaluate(el=>{const c=getComputedStyle(el);return Object.fromEntries(['fontFamily','fontSize','fontWeight','lineHeight','color','backgroundColor','borderRadius','padding','minHeight'].map(k=>[k,c[k]]));});
  };
  const before=await snapshot(baseline?'baseline':'before-midnight');
  if(!baseline){
   await p.clock.setFixedTime(new Date('2026-11-30T15:00:05.000Z'));
   await p.getByRole('button',{name:'계속 공부하기'}).waitFor({timeout:10000});
   await p.waitForFunction(()=>!document.getElementById('study-session-primary').disabled);
   assert.equal(await button.isEnabled(),true);
   assert.match(await p.locator('#study-live-label').innerText(),/자정/);
   assert.match(await p.locator('#study-today-total').innerText(),/5시간 00분/);
   assert.equal(await p.locator('#study-end').isVisible(),true);
   const after=await snapshot('after-midnight');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.equal(after.minHeight,before.minHeight);assert.equal(after.fontSize,before.fontSize);
   await button.click();
   await p.waitForFunction(()=>document.querySelector('#study-session-primary')?.textContent==='학습 진행 중');
   assert.equal(await button.isDisabled(),true);
   await p.clock.setFixedTime(new Date('2026-11-30T16:00:00.000Z'));
   p.once('dialog',d=>d.accept());
   await p.locator('#study-end').click();
   await p.waitForFunction(()=>document.querySelector('#study-session-primary')?.textContent==='학습 시작');
   assert.match(await p.locator('#study-weekday-total-0').innerText(),/6시간 00분/);
   assert.match(await p.locator('#study-weekday-total-1').innerText(),/0시간 00분/);
   evidence.push({width,before,after});
  }else evidence.push({width,before});
  assert.deepEqual(errors,[]);
  await ctx.close();console.log('PASS',width);
 }
 if(!baseline)for(const width of [390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:1000}});
  await approvedStudent(ctx);
  await ctx.route(/https:\/\/(?!esm\.sh\/@supabase\/supabase-js@)/,route=>route.abort());
  await ctx.addInitScript(()=>localStorage.setItem('__qa_supabase_storage_v2',JSON.stringify({study_sessions:[{id:'qa-paused',user_id:'fixture',status:'active',started_at:'2026-11-30T09:00:00.000Z',paused_at:'2026-11-30T12:30:00.000Z',break_seconds:0}],study_weekly_plans:[]})));
  const p=await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-11-30T14:59:50.000Z'));
  await p.goto(base+'/study.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.querySelector('#study-session-primary')?.textContent==='학습 재개');
  assert.match(await p.locator('#study-today-total').innerText(),/3시간 30분/);
  await p.clock.setFixedTime(new Date('2026-11-30T15:00:05.000Z'));
  await p.waitForFunction(()=>document.querySelector('#study-session-primary')?.textContent==='학습 시작');
  assert.match(await p.locator('#study-weekday-total-0').innerText(),/3시간 30분/);
  assert.match(await p.locator('#study-history').innerText(),/휴식 중 자동 종료/);
  const panel=p.locator('section[aria-labelledby="study-today-heading"]');
  await panel.screenshot({path:out+'/'+width+'-auto-closed.png'});
  await ctx.close();console.log('PASS paused',width);
 }
 if(!baseline)for(const width of [390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:1000}});
  await approvedStudent(ctx);
  await ctx.route(/https:\/\/(?!esm\.sh\/@supabase\/supabase-js@)/,route=>route.abort());
  await ctx.addInitScript(()=>{
   if(!localStorage.getItem('__finish_seeded')){
    localStorage.setItem('__qa_supabase_storage_v2',JSON.stringify({study_sessions:[{id:'qa-offline',user_id:'fixture',status:'active',started_at:'2026-11-30T10:00:00.000Z',paused_at:null,break_seconds:0}],study_weekly_plans:[]}));
    localStorage.setItem('__finish_seeded','1');
   }
   window.__qaFinishNetworkError=true;
  });
  const p=await ctx.newPage();
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.setFixedTime(new Date('2026-11-30T13:00:00.000Z'));
  await p.goto(base+'/study.html',{waitUntil:'domcontentloaded'});
  const end=p.locator('#study-end');
  await end.waitFor({timeout:15000});
  await p.waitForFunction(()=>!document.getElementById('study-end').disabled);
  await ctx.setOffline(true);
  p.once('dialog',d=>d.accept());await end.click();
  await p.waitForFunction(()=>document.querySelector('#study-session-primary')?.textContent==='종료 동기화 대기');
  assert.match(await p.locator('#study-today-total').innerText(),/3시간 00분 00초/);
  const getQueue=()=>p.evaluate(async()=>{const q=await import('/js/study-finish-outbox.mjs?v=20261212-1');return q.listFinishes('fixture');});
  const queued=await getQueue();assert.equal(queued.length,1);
  assert.equal(queued[0].clickedAt,'2026-11-30T13:00:00.000Z');
  await p.clock.setFixedTime(new Date('2026-11-30T13:01:00.000Z'));
  assert.match(await p.locator('#study-today-total').innerText(),/3시간 00분 00초/);
  await p.locator('section[aria-labelledby="study-today-heading"]').screenshot({path:out+'/'+width+'-finish-offline.png'});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await ctx.setOffline(false);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.querySelector('#study-session-primary')?.textContent==='종료 동기화 대기');
  assert.equal((await getQueue())[0].requestId,queued[0].requestId);
  await p.waitForFunction(()=>document.getElementById('study-status').textContent.includes('임시 저장되었습니다'));
  await p.evaluate(()=>{window.__qaFinishNetworkError=false;window.__qaFinishLostReceipt=true;});
  await p.locator('#study-reload').click();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('__qa_supabase_storage_v2')).study_sessions[0].status==='completed');
  assert.equal((await getQueue()).length,1,'lost receipt must not clear intent');
  await p.evaluate(()=>window.__qaFinishLostReceipt=false);
  await p.waitForFunction(()=>document.getElementById('study-status').textContent.includes('임시 저장되었습니다'));
  await p.locator('#study-reload').click();
  await p.waitForFunction(()=>document.querySelector('#study-session-primary')?.textContent==='학습 시작',{},{timeout:15000});
  assert.equal((await getQueue()).length,0);
  const rows=await p.evaluate(()=>JSON.parse(localStorage.getItem('__qa_supabase_storage_v2')).study_sessions);
  assert.equal(rows.length,1);assert.equal(rows[0].duration_seconds,10800);
  assert.equal(rows[0].ended_at,queued[0].clickedAt);
  await p.locator('section[aria-labelledby="study-today-heading"]').screenshot({path:out+'/'+width+'-finish-recovered.png'});
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS offline/reload/lost receipt',width);
 }
}finally{await browser.close();writeFileSync(out+'/'+(baseline?'baseline':'after')+'.json',JSON.stringify(evidence,null,2));}
