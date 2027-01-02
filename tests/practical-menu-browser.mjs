import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import {mkdirSync} from 'node:fs';
const base='http://127.0.0.1:8765',out='ui-screenshots/practical-menu-new';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};const roundId='IND-P-2099-R1-Q001';
try{
 for(const width of [360,390,768,1280,1440]){
 const ctx=await browser.newContext({viewport:{width,height:900}});await approvedStudent(ctx,{academic_year:2});
 await ctx.addInitScript(({roundId})=>{
  localStorage.setItem('__qa_supabase_storage_v2',JSON.stringify({user_favorites:[{user_id:'fixture',service_id:'practical',created_at:new Date().toISOString()}]}));
  let c;Object.defineProperty(window,'portalSupabaseClient',{configurable:true,get(){return c;},set(client){c=client;const old=c.rpc.bind(c);c.rpc=async(name,args)=>{
   const now=new Date().toISOString(),row={bank:'practical_round',question_id:roundId,result:'incorrect',grading_method:'server_round',submitted_at:now};
   if(name==='portal_practice_round_daily')return {data:{day:new Date(Date.now()+9*3600000).toISOString().slice(0,10),count:1,latest_id:roundId},error:null};
   if(name==='portal_practice_round_learning_summary')return {data:{question_count:40,count:1,recovered:0,period:[row],recent:[row],progress:[{...row,attempts_count:1,incorrect_count:1,correct_count:0}],review:[{...row,attempts_count:1,incorrect_count:1,correct_count:0}]},error:null};
   return old(name,args);
  };}});
 },{roundId});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
 await page.locator('#home-today-count').getByText('1 / 2문제',{exact:true}).waitFor({timeout:15000});
 await page.locator('#home-today-primary[href="practical-rounds.html?id='+roundId+'"]').waitFor({state:'visible'});
 await page.locator('#favorite-services a[href="practical.html"]').waitFor({state:'visible'});eq(await page.locator('#favorite-services a[href="practical.html"]').count(),1);
 await page.screenshot({path:out+'/home-'+width+'.png'});
 eq(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.goto(base+'/my-learning.html',{waitUntil:'domcontentloaded'});
 const recent=page.locator('#learn-recent a[href="practical-rounds.html?id='+roundId+'"]');await recent.waitFor();
 eq(await page.locator('#learn-review a[href="practical-rounds.html?id='+roundId+'"]').count(),1);
 eq(await page.locator('#learn-subjects').getByText('산업기사 실기',{exact:true}).count(),1);
 eq(await page.locator('#learn-subjects').getByText('1 / 40',{exact:true}).count(),1);
 eq(await page.locator('#learn-rates').getByText('산업기사 실기 (서버 채점)',{exact:true}).count(),1);
 await page.screenshot({path:out+'/learning-'+width+'.png'});
 eq(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);eq(errors,[]);
 await ctx.close();
 }
 for(const [width,admin] of [[390,true],[1280,true],[390,false]]){
  const ctx=await browser.newContext({viewport:{width,height:900}});await approvedStudent(ctx,{academic_year:2},false,admin,admin);
  await ctx.addInitScript(()=>{window.__roundChartFixture=true});const page=await ctx.newPage();await page.goto(base+'/admin/learning.html',{waitUntil:'domcontentloaded'});
  if(admin){const section=page.locator('[data-round-stats]');await section.waitFor({timeout:20000});eq(await section.getByText('산업기사 실기 기출문제 · 회차별',{exact:true}).count(),1);eq(await section.getByText('2회',{exact:true}).count(),1);const row=page.locator('.lv-subject').filter({has:page.getByText('산업기사 실기(회차별)',{exact:true})});eq(await row.count(),1);eq(await row.getByText('2회 풀이',{exact:true}).count(),1);eq(await row.locator('.lv-detail-button').count(),0);eq(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:out+'/admin-'+width+'.png'});}
  else {await page.waitForFunction(()=>document.documentElement.dataset.adminAccess==='denied');eq(await page.locator('[data-round-stats]').count(),0);}
  await ctx.close();
 }
 console.log('PASS consolidated menu, daily goal/latest resume, preserved old favorite, current-round review, authorized admin',n);
}finally{await browser.close();}
