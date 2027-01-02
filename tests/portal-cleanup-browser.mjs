import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
const output='ui-screenshots/portal-cleanup';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const evidence=[];
const styles=async locator=>locator.evaluate(e=>Object.fromEntries(['fontFamily','fontSize','fontWeight','lineHeight','color','backgroundColor','borderRadius','padding'].map(k=>[k,getComputedStyle(e)[k]])));
try{
 for(const width of [360,390,768,1280,1440]){
  let before;
  for(const phase of ['before','after']){
   const base=phase==='before'?'http://127.0.0.1:8766':'http://127.0.0.1:8765';
   const context=await browser.newContext({viewport:{width,height:900}});
   await approvedStudent(context,{academic_year:1});
   await context.addInitScript(()=>{
    const now=new Date().toISOString();
    localStorage.setItem('__qa_supabase_storage_v2',JSON.stringify({learning_attempts:[
     {bank:'practical',question_id:'P-001',user_id:'fixture',result:'correct',submitted_at:now},
     {bank:'practical',question_id:'P-002',user_id:'fixture',result:'incorrect',submitted_at:now}
    ]}));
    {let c;Object.defineProperty(window,'portalSupabaseClient',{configurable:true,get(){return c;},set(client){c=client;const old=c.rpc.bind(c);c.rpc=async(name,args)=>name==='portal_practice_round_daily'?{data:{day:new Date(Date.now()+9*3600000).toISOString().slice(0,10),count:1,latest_id:'IND-P-2099-R1-Q001'},error:null}:old(name,args);}});}
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
   const practicalAction=page.locator('.dashboard-action[href="practical.html"], .dashboard-action[href="practical-rounds.html"]');
   await practicalAction.first().waitFor({timeout:20000});assert.equal(await practicalAction.count(),1);
   const mainHref=await practicalAction.getAttribute('href'),roundOnly=mainHref==='practical-rounds.html';
   if(phase==='after')assert.equal(mainHref,'practical-rounds.html','only new round menu in candidate');
   else assert.ok(['practical.html','practical-rounds.html'].includes(mainHref),'baseline version has one expected menu');
   await page.waitForFunction(({expected})=>document.querySelector('#home-today-count')?.textContent===expected,{expected:roundOnly?'1 / 2문제':'2 / 2문제'});
   const home=page.locator('#home-today');
   await home.screenshot({path:output+'/'+phase+'-home-'+width+'.png'});
   const shared=await styles(page.locator('#home-today-title'));
   const button=await styles(page.locator('#home-today-primary'));
   if(phase==='before')before={shared,button};
   else {
    assert.deepEqual(shared,before.shared,'home heading design preserved '+width);
    assert.deepEqual(button,before.button,'home CTA design preserved '+width);
    assert.equal(await page.locator('#home-custom-task-form,button[data-daily-task]').count(),0);
    assert.equal(await page.locator('#home-today-count').textContent(),'1 / 2문제','one new round, two retired rows ignored');
    assert.equal(await page.locator('#home-today-list li').count(),3);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'home overflow '+width);
   evidence.push({phase,width,page:'home',shared,button,errors:[...errors]});
   for(const service of ['coding','practical']){
    await page.goto(base+'/'+service+'.html',{waitUntil:'domcontentloaded'});
    await page.locator('.coding-dashboard-nav [data-view="progress"]').click({timeout:25000});
    if(roundOnly&&service==='practical'){await page.getByText('기존 실기 통계는 종료되었습니다. 회차별 실기에서 학습현황을 확인하세요.',{exact:true}).waitFor({timeout:20000});assert.equal(await page.locator('#practical-dashboard a[href="practical-rounds.html"]').count(),1);assert.equal(await page.getByText('전체 학습 진행률',{exact:true}).count(),0);}
    else await page.getByText('전체 학습 진행률',{exact:true}).first().waitFor({timeout:20000});
    await page.screenshot({path:output+'/'+phase+'-'+service+'-'+width+'.png',fullPage:true});
    // Subsequent PRs compare against a main branch where cleanup is already deployed.
    // Require absence in the candidate regardless of whether the baseline still had it.
    const goalCount=await page.getByText('오늘의 학습 목표',{exact:true}).count();
    if(phase==='after')assert.equal(goalCount,0);else assert.ok(goalCount<=1);
    if(service==='coding')for(const name of ['Python','C언어','Java','SQL'])assert.equal(await page.getByText(name+' 풀이 유형',{exact:true}).count(),1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),service+' overflow '+width);
    evidence.push({phase,width,page:service,errors:[...errors]});
   }
   assert.deepEqual(errors,[],'no page errors '+phase+' '+width);
   await context.close();
  }
 }
 console.log('PASS: five widths, home automatic progress, goals removed, four language charts retained');
}finally{writeFileSync(output+'/evidence.json',JSON.stringify(evidence,null,2));await browser.close();}
