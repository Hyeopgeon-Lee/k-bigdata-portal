import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const base=process.env.PORTAL_BASE_URL||'http://127.0.0.1:8765';
const out='ui-screenshots/competition';mkdirSync(out,{recursive:true});
const cycle={id:'00000000-0000-4000-8000-000000000001',name:'한이음 드림업',academic_year:2027,starts_on:'2027-03-01',ends_on:'2027-11-30',status:'active',due_weekday:5,due_time:'23:59:00',reminder_enabled:false,reminder_first_hours:10,reminder_second_hours:58};
const team={id:'team-a',name:'A팀',project_name:'학과 프로젝트 통합 관리 서비스',result:''};
const roster=Array.from({length:9},(_,i)=>({user_id:i===0?'fixture':'user'+i,full_name:['테스트 학생','김학생','박학생','이학생','최학생','정학생','한학생','류학생','장학생'][i],student_no:'90001000'+i,grade:i===3||i===4||i===7?2:1}));
const members=roster.slice(0,5).map((r,i)=>({...r,id:'member'+i,team_id:team.id,role:i===0?'백엔드 개발':'개발',leader:i===0,joined_on:'2027-03-01',left_on:null,eligible:true}));
const week='2027-03-08',due='2027-03-12T14:59:00Z';
const report={id:'report-1',user_id:'user1',week_start:week,submitted_at:'2027-03-10T01:00:00Z',due_at:due,work:'서비스 API 설계',outcome:'테스트 완료',next_plan:'기능 구현',blockers:'인증 도움 요청',evidence_url:'https://example.test/test',feedback:''};
const milestone={id:'milestone-1',team_id:team.id,title:'API 구현',due_on:'2027-03-15',completed_at:null};
const schedule={id:'schedule-1',competition_id:cycle.id,team_id:null,title:'중간보고서 제출',starts_on:'2027-07-01',due_on:'2027-07-17',description:'중간보고서 및 시연 영상',url:'https://example.test/report',completed:false};
const fixture={admin:{competitions:[cycle],selected:cycle,week,due_at:due,teams:[team],roster,members,targets:members,reports:[report],previous_targets:[],previous_submitted:[],milestones:[milestone],schedules:[schedule],logs:[]},student:{competitions:[cycle],selected:cycle,week,due_at:due,writable:true,member:members[0],team,members,reports:[],team_reports:[report],milestones:[milestone],schedules:[schedule]},home:{tasks:[{competition_id:cycle.id,name:cycle.name,week_start:week,due_at:due}],schedules:[schedule]}};
const styles={};
try{
 for(const admin of [false,true])for(const width of [360,390,768,1280,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900}});await approvedStudent(ctx,{academic_year:2},false,admin,admin);
  await ctx.addInitScript(f=>{window.__competitionFixture=JSON.parse(JSON.stringify(f));window.__competitionCalls=[];localStorage.setItem("__qa_supabase_storage_v2",JSON.stringify({job_application_settings:[{id:1,weekly_goal:5}],job_applications:[]}));},fixture);
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.clock.setFixedTime(new Date('2027-03-10T10:00:00+09:00'));
  // Existing READY/application panels are the visual baseline.
  await p.goto(base+(admin?'/admin/apply.html':'/apply.html'),{waitUntil:'domcontentloaded'});
  await p.locator('#ready-root .ready-panel').first().waitFor({timeout:15000});
  const baseline=await p.evaluate(()=>{const s=getComputedStyle(document.querySelector('.ready-panel')||document.body);return {fontFamily:s.fontFamily,color:s.color,padding:s.padding,borderRadius:s.borderRadius}});
  await p.goto(base+(admin?'/admin/competition.html':'/competition.html'),{waitUntil:'domcontentloaded'});
  await p.locator('#competition-root .ready-panel').first().waitFor({timeout:15000});
  assert.equal(await p.locator('#competition-root').getAttribute('aria-busy'),'false');
  const check=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+width+' '+admin);
  await check();
  styles[(admin?'admin':'student')+'-'+width]={baseline,competition:await p.evaluate(()=>{const s=getComputedStyle(document.querySelector('#competition-root .ready-panel'));return {fontFamily:s.fontFamily,color:s.color,padding:s.padding,borderRadius:s.borderRadius}})};
  assert.deepEqual(styles[(admin?'admin':'student')+'-'+width].competition,baseline,'common panel style contract');
  await p.screenshot({path:out+'/'+(admin?'admin':'student')+'-'+width+'.png',fullPage:true});
  if(admin){
   await p.locator('[data-tab=teams]').click();await p.locator('button[data-open=team]').first().click();await p.locator('form[data-action=team]').waitFor();await check();
   await p.screenshot({path:out+'/team-'+width+'.png',fullPage:true});await p.locator('[data-close-form]').click();
   await p.locator('[data-tab=reports]').click();await p.locator('details.competition-details').filter({hasText:'김학생'}).locator('summary').click();
   await p.locator('form[data-action=feedback] textarea').fill('API 구현 계속 진행');await p.locator('form[data-action=feedback] button[type=submit]').click();await p.getByText('저장했습니다.',{exact:true}).waitFor();
   await p.locator('[data-tab=schedule]').click();await p.locator('[data-open=schedule]').first().click();await check();await p.locator('[data-close-form]').click();
   await p.locator('[data-tab=mail]').click();await p.getByText('자동 발송 비활성',{exact:true}).waitFor();await check();
  }else{
   await p.locator('#competition-report-form textarea[name=work]').fill('API 구현');
   await p.locator('button[value=draft]').click();await p.getByText('임시저장했습니다.',{exact:true}).waitFor();assert.equal(await p.locator('textarea[name=work]').inputValue(),'API 구현');
   await p.locator('textarea[name=outcome]').fill('테스트 완료');await p.locator('textarea[name=next_plan]').fill('통합 테스트');
   await p.locator('button[value=submit]').click();await p.getByText('주간보고를 제출했습니다.',{exact:true}).waitFor();assert.equal(await p.locator('#competition-report-form').count(),0);
   await p.locator('[data-milestone]').check();await check();
  }
  assert.equal(errors.length,0,errors.join('; '));await ctx.close();console.log('PASS',admin?'admin':'student',width);
 }
 writeFileSync(out+'/styles.json',JSON.stringify(styles,null,2));
 const ctx=await browser.newContext();await approvedStudent(ctx);const p=await ctx.newPage();await p.goto(base+'/admin/competition.html');await p.locator('#admin-denied').waitFor({state:'visible'});assert.equal(await p.locator('#admin-secure').isVisible(),false);await ctx.close();
 const homeCtx=await browser.newContext();await approvedStudent(homeCtx,{academic_year:1});await homeCtx.addInitScript(f=>{window.__competitionFixture=f;window.__competitionCalls=[]},fixture);const home=await homeCtx.newPage();
 await home.goto(base+'/index.html');await home.locator('#competition-tasks a').waitFor();assert.ok(await home.locator('#competition-schedule a').isVisible());
 await home.goto(base+'/schedule.html');await home.locator('#competition-schedule a').waitFor();await homeCtx.close();
 console.log('PASS non-admin denied; home/schedule authenticated projection');writeFileSync(out+'/styles.json',JSON.stringify(styles,null,2));
}finally{await browser.close()}
