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
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
   await page.locator('.dashboard-action[href="practical-rounds.html"]').waitFor({timeout:20000});
   await page.waitForFunction(()=>document.querySelector('#home-today-count')?.textContent?.includes('2')||document.querySelector('#home-today-count')?.textContent==='1 / 3');
   const home=page.locator('#home-today');
   await home.screenshot({path:output+'/'+phase+'-home-'+width+'.png'});
   const shared=await styles(page.locator('#home-today-title'));
   const button=await styles(page.locator('#home-today-primary'));
   if(phase==='before')before={shared,button};
   else {
    assert.deepEqual(shared,before.shared,'home heading design preserved '+width);
    assert.deepEqual(button,before.button,'home CTA design preserved '+width);
    assert.equal(await page.locator('#home-custom-task-form,button[data-daily-task]').count(),0);
    await page.waitForFunction(()=>document.querySelector('#home-today-count')?.textContent==='2 / 2문제');
    assert.equal(await page.locator('#home-today-list li').count(),3);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'home overflow '+width);
   evidence.push({phase,width,page:'home',shared,button,errors:[...errors]});
   for(const service of ['coding','practical']){
    await page.goto(base+'/'+service+'.html',{waitUntil:'domcontentloaded'});
    await page.locator('.coding-dashboard-nav [data-view="progress"]').click({timeout:25000});
    await page.getByText('전체 학습 진행률',{exact:true}).first().waitFor({timeout:20000});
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
