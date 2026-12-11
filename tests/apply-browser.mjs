import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const base=process.env.PORTAL_BASE_URL||'http://127.0.0.1:8765';
mkdirSync('ui-screenshots/apply',{recursive:true});
try{
 for(const admin of [false,true])for(const width of [360,390,768,1280,1440]){
 const ctx=await browser.newContext({viewport:{width,height:900}});
 await approvedStudent(ctx,{academic_year:2},false,admin,admin);
 await ctx.addInitScript(()=>{localStorage.setItem('__qa_supabase_storage_v2',JSON.stringify({job_application_settings:[{id:1,weekly_goal:5}],job_applications:[{id:'fixture-apply',user_id:'fixture',company:'테스트 기업',position:'백엔드 개발자',site:'사람인',job_url:'https://example.org/job/1',applied_date:new Date().toISOString().slice(0,10),application_status:'applied'}]}))});
 if(admin)await ctx.addInitScript(()=>{const d=JSON.parse(localStorage.getItem('__qa_supabase_storage_v2')||'{}');d.job_applications=[...(d.job_applications||[]),{id:'second-test',user_id:'22222222-2222-4222-8222-222222222221',company:'2학년 검증 기업',position:'개발',applied_date:'2026-12-02',application_status:'applied'},{id:'first-test',user_id:'11111111-1111-4111-8111-111111111111',company:'1학년 제외 기업',position:'개발',applied_date:'2026-12-02',application_status:'applied'},{id:'old-test',user_id:'22222222-2222-4222-8222-222222222221',company:'이전 학년도 제외 기업',position:'개발',applied_date:'2025-12-02',application_status:'applied'}];localStorage.setItem('__qa_supabase_storage_v2',JSON.stringify(d));});
 const p=await ctx.newPage();
 await p.clock.setFixedTime(new Date("2026-12-03T01:00:00+09:00"));
 await p.goto(base+(admin?'/admin/apply.html':'/apply.html'),{waitUntil:'domcontentloaded'});
 await p.locator('#ready-root .ready-panel').first().waitFor({timeout:15000});
 assert.equal(await p.locator('#ready-root').getAttribute('aria-busy'),'false');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), 'horizontal overflow '+width+' '+admin);
 if(admin){assert.equal(await p.locator('#weekly-chart').count(),0);await p.locator('#apply-query').click();await p.locator('#weekly-chart').waitFor();assert.equal(await p.locator('#apply-list-count').textContent(),'조회 2명');assert.equal(await p.locator('#student-list').getByText('테스트 학생',{exact:true}).count(),0);}
 assert.ok(await p.locator(admin?'#weekly-chart':'#ready-root .apply-chart').isVisible());
 if(!admin){await p.locator('#new-application').click();await p.locator('#apply-form').waitFor();await p.locator('#cancel-form').click();await p.locator('#apply-search').fill('없는 기업');assert.match(await p.locator('#apply-list').innerText(),/등록된 내역이 없습니다/);}
 else {assert.equal(await p.locator('[data-admin-grade]').count(),0);assert.equal(await p.locator('#apply-year').count(),0);assert.match(await p.locator('#ready-root .ready-panel').first().innerText(),/관리 대상: 승인된 2학년 학생/);await p.locator('#application-list').locator('..').locator('summary').click();assert.match(await p.locator('#application-list').innerText(),/2학년 검증 기업/);assert.doesNotMatch(await p.locator('#application-list').innerText(),/1학년 제외 기업|이전 학년도 제외 기업/);}
 await p.screenshot({path:'ui-screenshots/apply/'+(admin?'admin':'student')+'-'+width+'.png',fullPage:true});
 await ctx.close();console.log('PASS',admin?'admin':'student',width);
 }
 const ctx=await browser.newContext();await approvedStudent(ctx,{academic_year:2});const p=await ctx.newPage();await p.goto(base+'/admin/apply.html');await p.locator('#admin-denied').waitFor({state:'visible'});assert.equal(await p.locator('#admin-secure').isVisible(),false);await ctx.close();console.log('PASS non-admin denied');
}finally{await browser.close()}
