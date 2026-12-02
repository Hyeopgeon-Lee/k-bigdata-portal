import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const base=process.env.PORTAL_BASE_URL||'http://127.0.0.1:8765';
const mail='/admin/accounts.html?view=approvals&approve=33333333-3333-4333-8333-333333333331';
const screenshots='ui-screenshots/portal-ops';
mkdirSync(screenshots,{recursive:true});
try{
 for(const width of [360,390,768,1280,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900}});
  await approvedStudent(ctx,{academic_year:2},false,true,true);
  const p=await ctx.newPage();
  await p.goto(base+'/admin/learning.html');
  await p.locator('#learning-tab-major').click();await p.locator('#mq-refresh').click();
  await p.waitForFunction(()=>document.querySelector('#mq-status')?.textContent.includes('스프링'));
  assert.equal(await p.locator('#mq-questions tbody tr').count(),10);
  assert.match(await p.locator('#mq-question-count').innerText(),/1 \/ 5.*41문항/);
  assert.match(await p.locator('#mq-students').innerText(),/2학년 학생 A/);
  await p.locator('[data-admin-grade="2"]').click();await p.locator('#mq-refresh').click();
  await p.waitForFunction(()=>document.querySelector('#mq-status')?.textContent.includes('2학년'));
  assert.doesNotMatch(await p.locator('#mq-students').innerText(),/테스트 학생/);
  await p.locator('#mq-period').selectOption('all');await p.locator('#mq-refresh').click();
  await p.waitForFunction(()=>document.querySelector('#mq-status')?.textContent.includes('스프링'));
  await p.locator('[data-mq-student]').first().click();
  await p.locator('#mq-details h3').waitFor();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'learning overflow '+width);
  await p.screenshot({path:screenshots+'/learning-'+width+'.png',fullPage:true});
  await p.goto(base+mail);
  await p.getByRole('button',{name:'가입 승인 확정'}).waitFor();
  assert.match(await p.locator('#mail-approval-member').innerText(),/2학년 가입 대기/);
  assert.doesNotMatch(await p.locator('#mail-approval-member').innerText(),/1학년 가입 대기/);
  assert.equal(await p.evaluate(()=>window.__approvalCalls?.length||0),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'approval overflow '+width);
  await p.screenshot({path:screenshots+'/approval-'+width+'.png',fullPage:true});
  await p.getByRole('button',{name:'가입 승인 확정'}).click();
  await p.getByText('2학년 가입 대기님 가입 승인 완료').waitFor();
  assert.equal(await p.evaluate(()=>window.__approvalCalls.length),1);
  await p.reload();
  await p.getByText('이미 가입 승인된 회원입니다.').waitFor();
  assert.equal(await p.evaluate(()=>window.__approvalCalls?.length||0),0);
  await ctx.close();console.log('PASS major summary and mail approval',width);
 }
 for(const [grade,status,time,canRead,canWrite] of [
  [1,'enrolled','2026-07-01T00:00:00+09:00',false,false],
  [2,'enrolled','2026-06-30T23:59:59+09:00',true,false],
  [2,'enrolled','2026-07-01T00:00:00+09:00',true,true],
  [2,'early_employment','2026-07-01T00:00:00+09:00',true,false],
 ]){
  const ctx=await browser.newContext();
  await approvedStudent(ctx,{academic_year:grade,enrollment_status:status});
  await ctx.addInitScript(()=>localStorage.setItem('__qa_supabase_storage_v2',JSON.stringify({job_application_settings:[{id:1,weekly_goal:5}],job_applications:[]})));
  const p=await ctx.newPage();await p.clock.setFixedTime(new Date(time));
  await p.goto(base+'/apply.html?mode=register');
  await p.locator('#ready-root[aria-busy=false]').waitFor();
  assert.equal(await p.locator('#portal-auth-layer').count(),1,'only one authentication layer may initialize');
  assert.equal(await p.locator('#apply-list').count()>0,canRead);
  assert.equal(await p.locator('#new-application').count()>0,canWrite);
  assert.equal(await p.locator('#apply-form').count()>0,canWrite);
  if(grade===1){await p.goto(base+mail);await p.locator('#admin-denied').waitFor({state:'visible'});assert.equal(await p.getByRole('button',{name:'가입 승인 확정'}).count(),0);}
  await ctx.close();console.log('PASS access',grade,status,time);
 }
}finally{await browser.close()}
