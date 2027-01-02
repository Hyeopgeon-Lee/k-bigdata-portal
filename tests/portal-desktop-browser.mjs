// Read-only comparison against the PR base with synthetic accounts. No live APIs.
import assert from 'node:assert/strict';
import {mkdirSync,readdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import {evaluateStudentReadiness,readinessGuide} from '../supabase/functions/ready-api/rules.mjs';
import {summarize,suggestedTasks} from '../supabase/functions/student-weekly-report/report.mjs';

const bases={before:process.env.PORTAL_BASELINE_URL||'http://127.0.0.1:8766',after:process.env.PORTAL_BASE_URL||'http://127.0.0.1:8765'};
// QR is a pre-auth entry, not an authenticated page and has no base revision.
// Its before/after login component comparison runs in portal-qr-browser.mjs.
const roots=['.','admin','alumni','notion'];
const paths=roots.flatMap(dir=>readdirSync(dir).filter(file=>file.endsWith('.html')).sort().map(file=>dir==='.'?file:dir+'/'+file)).filter(file=>file!=='qr.html');
const newPages=['apply.html','admin/apply.html','admin/mail.html','lunch.html','admin/lunch.html','practical-rounds.html','admin/practice-video.html'];
const changed=['mypage.html','study.html','my-learning.html','recruit.html','weekly-report.html','alumni/contact.html','alumni/detail.html'];
const out='ui-screenshots/desktop-audit';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const C_HEADING='이번 주 C언어 풀이 유형',JAVA_HEADING='이번 주 Java 풀이 유형',SQL_HEADING='이번 주 SQL 풀이 유형';
const week='2026-11-23',learning=summarize(week,[
 {bank:'coding',question_id:'JAVA-001',submitted_at:'2026-11-23T01:00:00Z',result:'correct'},
 {bank:'coding',question_id:'JAVA-002',submitted_at:'2026-11-24T01:00:00Z',result:'incorrect'}
],[],[],{weekdays:[1,2,3]});
const career={registered:true,status:'준비 양호',checked_at:'2026-11-30T00:15:00Z',github_days:4,repositories:2,readme:'README 보완 필요',portfolio:'최근 업데이트',documents:{resume:'1차 완성',cover_letter:'기본본 완성'},certificates:1,issues:[]};
const events=[{title:'학과 프로젝트 발표',start:'2026-12-02',end:'2026-12-02',time:'14:00',important:true}];
const report={report:{week_start:week,created_at:'2026-11-30T00:00:00Z',payload:{version:1,week_start:week,week_end:'2026-11-29',schedule_start:'2026-11-30',schedule_end:'2026-12-06',learning,career,calendar:{available:true,stale:false,checked_at:'2026-11-30T00:00:00Z',events},tasks:suggestedTasks(learning,career,events)},completed_tasks:[]},latest:week,weeks:[week]};
const profile={alumni_id:'fixture',name:'테스트 졸업생',graduation_year:2025,company:'테스트 회사',employment_status:'취업',job:'개발자',introduction:'후배를 위한 취업과 학습 정보',contact_allowed:true,status:'APPROVED'};
const job={job_id:'fixture',title:'개발자 채용',job_title:'개발자 채용',company:'테스트 회사',recruit_type:'신입',employment_type:'정규직',always_open:true,description:'테스트 채용 정보',status:'APPROVED',created_at:'2026-11-28'};
const news={news_id:'fixture',title:'테스트 동문소식',content:'학과 동문 소식 안내',news_type:'EMPLOYMENT',news_type_label:'취업',status:'APPROVED',created_at:'2026-11-28'};
const student={career_target:'백엔드 개발자',grade:'2',github_url:'https://github.com/fixture',notion_url:'https://www.notion.so/portfolio-12345678123456789876abcdef012345',resume_status:'작성중',cover_letter_status:'작성중'};
const readyBundle={member:{user_id:'fixture',full_name:'테스트 학생',student_no:'9000000101',academic_year:2,enrollment_status:'enrolled'},student,registered:true,write:true,consent:false,updated_at:'2026-11-30T00:00:00Z',evaluation:evaluateStudentReadiness(student,{repositoryCount:1}),checks:{},primary:{},repositories:[{repo_id:'fixture',repo_url:'https://github.com/fixture/project',is_primary:true,display_order:1}],repoChecks:[],certificates:[],plans:[],guide:readinessGuide(),notion_connection:{status:'AUTH_REQUIRED',configured:true}};
const readyAdmin={rows:[readyBundle],settings:{checking_enabled:true,weekly_mail_enabled:true},logs:[],snapshots:[]};
async function setup(context,role){
 // Register the catch-all first; mock routes below have higher priority.
 await context.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(Object.values(bases).some(base=>new URL(base).origin===u.origin))return route.continue();
   return route.fulfill({status:200,contentType:'text/plain',body:'',headers:{'Access-Control-Allow-Origin':'*'}});
 });
 await approvedStudent(context,role==='admin'?{signup_type:'admin'}:role==='alumni'?{signup_type:'alumni',graduation_year:2025,enrollment_status:'graduated',alumni_source_id:'fixture',mobile_phone:'01012345678'}:{academic_year:2,student_no:'9000000101',mobile_phone:'01012345678'},role==='alumni',role==='admin',role==='admin',true);
 await context.route('https://*/functions/v1/public-calendar-cache',route=>route.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({ok:true,events:[],updatedAt:'2026-11-30T00:00:00Z'})}));
 await context.route('https://script.google.com/**',route=>{
  const callback=new URL(route.request().url()).searchParams.get('callback');
  return route.fulfill({contentType:callback?'application/javascript':'application/json',body:callback?callback+'({ok:true,events:[]})':'{"ok":true,"events":[]}'});
 });
 await context.route('https://zjsindkakjfzmjgrkaou.supabase.co/functions/v1/alumni-network-api',route=>{
  const {action,data}=route.request().postDataJSON()||{};
  const payload=({home:{alumni:[profile],jobs:[job],news:[news]},list:[profile],alumniDetail:{profile,jobs:[job],news:[news]},jobDetail:job,newsDetail:news,adminList:data?.view==='jobs'?[job]:data?.view==='news'?[news]:[profile],verifyJobAlumni:profile,verifyNewsAlumni:profile})[action]??[];
  return route.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({success:true,data:payload})});
 });
 await context.route('**/js/ready.js?v=*',async route=>{
  const response=await route.fetch(),data=route.request().url().includes('/admin/js/')?readyAdmin:readyBundle;
  await route.fulfill({response,body:'window.portalSupabaseClient.functions.invoke=async()=>({data:'+JSON.stringify(data)+',error:null});\n'+await response.text()});
 });
 await context.route('**/js/weekly-report.js?v=*',async route=>{
  const response=await route.fetch();
  await route.fulfill({response,body:'window.portalSupabaseClient.functions.invoke=async()=>({data:'+JSON.stringify(report)+',error:null});\n'+await response.text()});
 });
}
const roleFor=path=>path.startsWith('admin/')||['teacher-learning.html','alumni/admin.html'].includes(path)?'admin':path.startsWith('alumni/')?'alumni':'student';
const queryFor=path=>['alumni/detail.html','alumni/job-detail.html','alumni/news-detail.html'].includes(path)?'?id=fixture':'';
async function inspect(path,width,variant,role){
 const context=await browser.newContext({viewport:{width,height:900},locale:'ko-KR',timezoneId:'Asia/Seoul'});
 try{
  await setup(context,role);
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(bases[variant]+'/'+path+queryFor(path),{waitUntil:'domcontentloaded',timeout:30000});
  if(path==='lunch.html'){
   await page.locator('#lunch-items li').first().waitFor({state:'visible',timeout:20000});
   await page.locator('#lunch-rating').waitFor({state:'visible'});
   const btn=page.getByRole('button',{name:'전체 식단 좋아요',exact:true});
   await btn.click();await page.locator('#lunch-feedback').getByText('평가를 저장했습니다.').waitFor();
   assert.equal(await btn.getAttribute('aria-pressed'),'true');
   await btn.click();await page.locator('#lunch-feedback').getByText('평가를 취소했습니다.').waitFor();
   assert.equal(await btn.getAttribute('aria-pressed'),'false');
  } else if(role==='admin'&&path!=='mypage.html'){
   await page.waitForFunction(()=>document.documentElement.dataset.adminAccess==='approved'&&!document.getElementById('learning-lock'),null,{timeout:20000});
   await page.locator('#admin-secure').waitFor({state:'visible'});
   if(['teacher-learning.html','admin/learning.html'].includes(path))await page.locator('#learning-grade-overview .learning-viz').waitFor({state:'visible'});
  }
  else if(path.startsWith('alumni/')&&path!=='alumni/event-unsubscribe.html')await page.waitForFunction(()=>document.documentElement.dataset.alumniPortalAuth==='approved',null,{timeout:20000});
  else if(!path.includes('/'))await page.waitForFunction(()=>document.documentElement.dataset.portalAccess==='approved'&&!document.querySelector('script[data-module]')&&!document.getElementById('learning-lock'),null,{timeout:20000});
  // This is a new authenticated page with no base counterpart; on the local
  // HTTP fixture the media management RPC correctly fails closed.
  if(path==='admin/practice-video.html'){
   await page.locator('#video-admin-status').getByText('영상 관리 권한 또는 HTTPS 연결을 확인해 주세요.').waitFor({state:'visible'});
   assert.equal(await page.locator('#video-admin-list article').count(),0,'no private manifest without pilot permission');
  }
  if(path==='admin/lunch.html'){await page.locator('#lunch-days table').waitFor({state:'visible'});assert.match(await page.locator('#lunch-summary').innerText(),/만족도 80%/);assert.equal(await page.locator('#lunch-csv').isEnabled(),true);}
  if(path==='admin/lunch.html'&&variant==='after'){
   const select=page.locator('#lunch-grade');
   const props=['fontFamily','fontSize','fontWeight','lineHeight','borderTopWidth','borderTopColor','borderRadius','backgroundColor','backgroundImage','padding','appearance','minHeight'];
   const style=loc=>loc.evaluate((e,p)=>Object.fromEntries(p.map(k=>[k,getComputedStyle(e)[k]])),props);
   const reference=await context.newPage();
   try{
    await reference.goto(bases.after+'/admin/mail.html',{waitUntil:'domcontentloaded'});
    await reference.waitForFunction(()=>document.documentElement.dataset.adminAccess==='approved');
    const refSelect=reference.locator('select[name="category"]');
    await refSelect.waitFor({state:'visible'});
    assert.deepEqual(await style(select),await style(refSelect),'shared admin select contract');
    assert.deepEqual(await style(page.locator('#lunch-from')),await style(reference.locator('input[name="scheduled_at"]')),'shared date input contract');
    await reference.screenshot({path:out+'/lunch-reference-mail-'+width+'.png',fullPage:true});
   }finally{await reference.close();}
   assert.equal(await page.locator('#lunch-kpis .admin-kpi').count(),4);
   assert.equal(await page.locator('#lunch-trend .admin-chart').count(),1);
   await select.selectOption('2');await page.locator('#lunch-query').click();await page.locator('#lunch-admin-status').getByText('조회 완료').waitFor();
   await select.focus();assert.equal(await select.evaluate(e=>document.activeElement===e),true);
  }
  if(path==='alumni/contact.html')await page.locator('#contact-form').waitFor({state:'visible'});
  if(path==='alumni/detail.html')await page.locator('#detail').waitFor({state:'visible'});
  if(path==='mypage.html'){
   await page.waitForFunction(()=>document.querySelector('#my-page-name')?.textContent==='Student');
   if(role==='student'){
    await page.locator('#my-page-transfer-panel').waitFor({state:'visible'});
    await page.waitForFunction(()=>!document.querySelector('#my-page-transfer-options').disabled && !document.querySelector('#my-page-alumni-mail-form button').disabled);
    await page.locator('#my-page-academic-panel').waitFor({state:'visible'});
   }
  }
  if(['ready.html','admin/ready.html','apply.html','admin/apply.html'].includes(path))await page.waitForFunction(()=>document.querySelector('#ready-root')?.getAttribute('aria-busy')==='false');
  if(path==='weekly-report.html')await page.locator('#wr-content').waitFor({state:'visible'});
  if(path==='my-learning.html')await page.locator('#learn-subjects .learn-progress-item').first().waitFor({state:'visible'});
  if(path==='recruit.html')await page.locator('.recruit-card').first().waitFor({state:'visible'});
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  const capture=()=>page.evaluate(()=>{
   const root=document.querySelector('main')||document.body;
   const visible=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
   const rect=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),font:s.fontSize,line:s.lineHeight};};
   const components=[...root.querySelectorAll('h1,h2,h3,section,form,input,textarea,select,button,.recruit-card,.wr-card,.learn-container,.my-page-profile-fields>div')].filter(visible).map(e=>({key:e.id||e.tagName+':'+(e.getAttribute('name')||String(e.className||'').replace(/\bmy-page-events\b/g,'').trim()),...rect(e)}));
   return {viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,main:rect(root),sharedAlumniShell:document.documentElement.hasAttribute("data-alumni-shell"),components,headings:[...root.querySelectorAll('h1,h2,h3')].filter(visible).map(e=>e.textContent.trim()),overflowControls:[...root.querySelectorAll('input,textarea,select,button')].filter(e=>visible(e)&&e.getBoundingClientRect().width>0&&(e.getBoundingClientRect().right>innerWidth+2||e.getBoundingClientRect().left<-2)).map(e=>e.id||e.textContent.trim().slice(0,50))};
  });
  const snapshot=await capture();
  await page.screenshot({path:out+'/'+variant+'-'+path.replaceAll('/','-').replace('.html','')+'-'+role+'-'+width+'.png',fullPage:changed.includes(path),timeout:20000});
  if(path==='mypage.html'&&variant==='after'&&width>=1024&&role==='student'){
   const bounds=async locator=>await page.locator(locator).boundingBox();
   const contact=await bounds('#my-page-contact-panel'),cert=await bounds('#my-page-cert-shortcut'),transfer=await bounds('#my-page-transfer-panel'),mail=await bounds('#my-page-alumni-mail-panel');
   assert.ok(Math.abs(contact.y-cert.y)<=1&&Math.abs(contact.height-cert.height)<=1,'contact and qualification cards align');
   assert.ok(Math.abs(transfer.y-mail.y)<=1&&Math.abs(transfer.height-mail.height)<=1,'transfer and mail cards align');
   const choices=await bounds('#my-page-academic-form>.my-page-status-fieldset'),reason=await bounds('.my-page-academic-reason');
   assert.ok(reason.x>=choices.x+choices.width,'academic reason is in separate desktop column');
   const textarea=page.locator('.my-page-academic-reason textarea');await textarea.focus();
   assert.equal(await textarea.evaluate(e=>document.activeElement===e),true);
   await textarea.fill('테스트 입력');await textarea.fill('');await textarea.blur();
  }
  // The alumni detail redesign is intentional, so verify its actual layout
  // and the admin workspace contract instead of demanding identical geometry.
  let alumniProfileStyle=null;
  if(path==='alumni/detail.html'&&variant==='after'){
   const profileRoot=page.locator('#detail.profile-detail');
   assert.equal(await profileRoot.count(),1,'one visible detail root');
   assert.equal(await profileRoot.locator('.profile-name').innerText(),profile.name);
   assert.equal(await profileRoot.locator('.profile-about .profile-introduction').innerText(),profile.introduction);
   assert.equal(await profileRoot.locator('a[data-contact-id]').getAttribute('data-contact-id'),profile.alumni_id);
   alumniProfileStyle=await page.evaluate(()=>{
    const card=document.querySelector('#detail .detail-head'),heading=document.querySelector('#detail .detail-card h2'),button=document.querySelector('#detail .detail-actions .button'),grid=document.querySelector('#detail .detail-grid');
    const cs=e=>getComputedStyle(e),r=e=>e.getBoundingClientRect();
    const metrics=e=>({radius:cs(e).borderRadius,background:cs(e).backgroundColor,border:cs(e).borderTopColor,padding:cs(e).padding,shadow:cs(e).boxShadow,font:cs(e).fontSize,line:cs(e).lineHeight,height:r(e).height,width:r(e).width});
    return {card:metrics(card),heading:metrics(heading),button:metrics(button),columns:cs(grid).gridTemplateColumns.split(' ').length,
     overflow:[...document.querySelectorAll('#detail .detail-card,#detail .detail-head,#detail .button')].filter(e=>r(e).right>innerWidth+1||r(e).left<-1||e.scrollWidth>e.clientWidth+2).map(e=>e.className)};
   });
   assert.equal(alumniProfileStyle.card.radius,'12px','admin card radius');
   assert.equal(alumniProfileStyle.card.background,'rgb(255, 255, 255)','admin card surface');
   assert.equal(alumniProfileStyle.card.border,'rgb(216, 227, 239)','admin card border');
   assert.equal(alumniProfileStyle.card.padding,width<768?'14px':'24px','responsive card padding');
   assert.equal(alumniProfileStyle.heading.font,'20px','admin section heading');
   assert.equal(alumniProfileStyle.heading.line,'28px','admin section heading line height');
   assert.equal(alumniProfileStyle.button.radius,'10px','admin button radius');
   assert.equal(alumniProfileStyle.button.font,'15px','admin button font');
   assert.ok(alumniProfileStyle.button.height>=48,'admin button minimum height');
   assert.equal(alumniProfileStyle.columns,width<768?1:2,'profile responsive columns');
   assert.deepEqual(alumniProfileStyle.overflow,[],'profile cards and buttons fit viewport');
   const link=profileRoot.locator('a[data-contact-id]');
   await link.focus();
   assert.ok(await link.evaluate(e=>document.activeElement===e&&getComputedStyle(e).outlineStyle!=='none'),'contact action keyboard focus visible');
  }
  const comparisons={};
  // Normalize only the intentional removal of the previous separate subject link.
  // Preserve the real screenshots and overflow checks for both versions.
  const oldQuizLink=page.locator('.portal-nav-other a[data-nav-id="major-quiz-bigdata"]');
  const quizLink=page.locator('.portal-nav-other a[data-nav-id="major-quiz"]');
  let quizNavOriginal=null;
  if(variant==='after'&&await quizLink.count()){
   assert.equal(await quizLink.count(),1);
   assert.equal(await oldQuizLink.count(),0);
   assert.equal(await quizLink.getAttribute('href'),'major-quiz.html');
  }
  if(variant==='before'&&await oldQuizLink.count()){
   assert.equal(await oldQuizLink.count(),1);
   quizNavOriginal=await quizLink.textContent();
   await oldQuizLink.evaluate(el=>el.style.setProperty('display','none','important'));
   await quizLink.evaluate(el=>el.textContent='전공퀴즈');
   comparisons.quizNav=await capture();
  }
  // The learning hub is an intentional new external menu item. Validate the
  // real menu and keep its real screenshot/overflow evidence. For base revisions
  // without this link, also capture a comparison with ONLY that new link hidden.
  const learningVideo=page.locator('.portal-nav-other a[data-nav-id="learning-videos"]');
  const learningVideoLinkCount=await learningVideo.count();
  if(learningVideoLinkCount){
   assert.equal(learningVideoLinkCount,1,'one learning video link in expanded navigation');
   assert.equal(await learningVideo.getAttribute('href'),'https://ai.k-bigdata.kr/learning/');
   assert.equal(await learningVideo.getAttribute('target'),'_blank');
   assert.equal(await learningVideo.getAttribute('rel'),'noopener noreferrer');
   assert.equal(await learningVideo.getAttribute('data-nav-group'),'learning');
   if(await learningVideo.isVisible()){
    const bounds=await learningVideo.boundingBox();
    assert.ok(bounds&&bounds.width>0&&bounds.x>=0&&bounds.x+bounds.width<=snapshot.viewport+1,'learning video link fits viewport');
   }
  }
  if(variant==='after'&&learningVideoLinkCount){
   await learningVideo.evaluate(el=>el.style.setProperty('display','none','important'));
   comparisons.learningVideo=await capture();
   await learningVideo.evaluate(el=>el.style.removeProperty('display'));
  }
  if(path==='my-learning.html'&&variant==='after'){
   const panels=[['c',C_HEADING],['java',JAVA_HEADING],['sql',SQL_HEADING]];
   const sqlProgress=page.locator('#learn-subjects .learn-progress-item').filter({has:page.locator('progress[aria-label="SQL 진도"]')});
   assert.equal(await sqlProgress.count(),1,'one SQL progress card');
   assert.equal(await sqlProgress.locator('progress').getAttribute('max'),'100');
   const progressBounds=await sqlProgress.boundingBox();
   assert.ok(progressBounds&&progressBounds.width>0&&progressBounds.x>=0&&progressBounds.x+progressBounds.width<=snapshot.viewport+1,'SQL progress fits viewport');
   for(const [lang,heading] of panels){
    const panel=page.locator('.learn-'+lang+'-summary');
    if(!snapshot.headings.includes(heading))continue;
    assert.equal(await panel.count(),1,'one '+lang+' summary panel');
    assert.equal(await panel.isVisible(),true);
    assert.equal(await panel.locator('h3').innerText(),heading);
    assert.deepEqual(await panel.locator('.learn-stat small').allTextContents(),['자기 해결','힌트 활용 해결','정답 참고 해결','참고 여부 미확인']);
    const bounds=await panel.boundingBox();
    assert.ok(bounds&&bounds.width>0&&bounds.x>=0&&bounds.x+bounds.width<=snapshot.viewport+1,lang+' panel fits viewport');
   }
   if([C_HEADING,JAVA_HEADING,SQL_HEADING].every(heading=>snapshot.headings.includes(heading))){
    const metrics=await page.evaluate(()=>['.learn-c-summary','.learn-java-summary','.learn-sql-summary'].map(selector=>{
     const e=document.querySelector(selector),s=getComputedStyle(e),r=e.getBoundingClientRect();
     return {width:r.width,padding:s.padding,background:s.backgroundColor,border:s.border,radius:s.borderRadius,grid:s.gridColumn,heading:getComputedStyle(e.querySelector('h3')).fontSize,columns:getComputedStyle(e.querySelector('.learn-grid')).gridTemplateColumns};
    }));
    assert.deepEqual(metrics[0],metrics[1],'Java and C summary style contract matches');
    assert.deepEqual(metrics[0],metrics[2],'SQL and C summary style contract matches');
   }
   // Retain screenshots and overflow metrics of the actual page; compare the old
   // elements with only newly introduced summaries temporarily hidden.
   for(const keys of [['c'],['java'],['sql'],['c','java'],['c','sql'],['java','sql'],['c','java','sql']]){
    const selectors=keys.map(lang=>'.learn-'+lang+'-summary').join(',');
    if(keys.includes('sql'))await sqlProgress.evaluateAll(els=>els.forEach(el=>el.style.setProperty('display','none','important')));
    await page.locator(selectors).evaluateAll(els=>els.forEach(el=>el.style.setProperty('display','none','important')));
    comparisons[keys.join(',')]=await capture();
    if(learningVideoLinkCount){
     await learningVideo.evaluate(el=>el.style.setProperty('display','none','important'));
     comparisons['learningVideo:'+keys.join(',')]=await capture();
     await learningVideo.evaluate(el=>el.style.removeProperty('display'));
    }
    await page.locator(selectors).evaluateAll(els=>els.forEach(el=>el.style.removeProperty('display')));
    if(keys.includes('sql'))await sqlProgress.evaluateAll(els=>els.forEach(el=>el.style.removeProperty('display')));
   }
  }
  // Compare existing geometry with only the explicitly approved practical-menu
  // replacement and added learning widgets normalized; actual screenshots,
  // viewport checks and real candidate link assertions remain independent.
  const roundNav=page.locator('.portal-nav-other a[data-nav-id="practical-rounds"]'),legacyNav=page.locator('.portal-nav-other a[data-nav-id="practical"]');
  if(variant==='after'&&await roundNav.count()){
   assert.equal(await roundNav.count(),1,'one primary round menu');
   assert.equal(await legacyNav.count(),0,'legacy not in primary menu');
   assert.equal(await roundNav.getAttribute('href'),'practical-rounds.html');
   assert.equal(await roundNav.textContent(),'정보처리산업기사 실기 기출문제');
   async function text(loc,value){await loc.evaluate((e,v)=>e.textContent=v,value);}
   async function hide(loc){await loc.evaluate(e=>e.style.setProperty('display','none','important'));}
   await text(roundNav,'정보처리 실기 기출문제');
   if(path==='my-learning.html'){
    const oldFilter=page.locator('.learn-tools a[href="practical.html"]'),newFilter=page.locator('.learn-tools a[href="practical-rounds.html"]');
    assert.equal(await oldFilter.count(),0,'retired legacy learning filter absent');assert.equal(await newFilter.count(),1,'round primary learning link');
    const newProgress=page.locator('#learn-subjects .learn-progress-item').filter({has:page.getByText('산업기사 실기',{exact:true})});
    const oldProgress=page.locator('#learn-subjects .learn-progress-item').filter({has:page.getByText('기존 실기 코딩·SQL',{exact:true})});
    const serverRate=page.locator('#learn-rates .learn-rate').filter({has:page.getByText('산업기사 실기 (서버 채점)',{exact:true})});
    assert.equal(await newProgress.count(),1,'round progress');assert.equal(await oldProgress.count(),0,'retired legacy progress absent');assert.equal(await serverRate.count(),1,'separate server rate');
    for(const item of [newFilter,newProgress,serverRate]){const b=await item.boundingBox();assert.ok(b&&b.width>0&&b.x>=0&&b.x+b.width<=snapshot.viewport+1,'practical learning component fits viewport');}
    await text(newFilter,'정보처리');await hide(serverRate);
    if(await newProgress.locator('progress').count())await hide(newProgress.locator('progress'));
    await text(newProgress.locator('strong span').last(),'0개 풀이');
    await text(newProgress.locator('strong span').first(),'정보처리 실기');
   }
   if(path==='weekly-report.html'){
    const subjects=await page.locator('#wr-subjects .wr-subject-head strong').allTextContents();
    assert.ok(!subjects.includes('기존 실기 코딩·SQL')&&subjects.includes('산업기사 실기 기출문제'),'active report has only round-based practical subject');
    const note=page.locator('#wr-subject-note'),original=await note.textContent();
    assert.ok(original.includes('회차별 서버 채점은 모의고사 미응답 포함'),'new grading policy visible');
    await text(note,original.replace(' · 회차별 서버 채점은 모의고사 미응답 포함',''));
   }
   comparisons.practicalMenu=await capture();
   // All real-state checks and screenshots were collected before normalization.
  }
  if(quizNavOriginal!==null){
   await oldQuizLink.evaluate(el=>el.style.removeProperty('display'));
   await quizLink.evaluate((el,text)=>el.textContent=text,quizNavOriginal);
  }
  return {...snapshot,...(variant==="before"&&comparisons.quizNav?{components:comparisons.quizNav.components,headings:comparisons.quizNav.headings,main:comparisons.quizNav.main,overflowControls:comparisons.quizNav.overflowControls}:{}),comparisons,activeRoundMenu:await roundNav.count()>0,learningVideoLinkCount,alumniProfileStyle,errors,path:page.url().split('/').slice(3).join('/')};
 }finally{await context.close();}
}
const cases=paths.flatMap(path=>[1280,1440].map(width=>({path,width,role:roleFor(path)})));
for(const path of ['lunch.html','admin/lunch.html','practical-rounds.html','admin/practice-video.html'])for(const width of [360,390,768])cases.push({path,width,role:roleFor(path)});
for(const path of changed)for(const width of [360,390,768])cases.push({path,width,role:roleFor(path)});
for(const role of ['alumni','admin'])for(const width of [390,1280,1440])cases.push({path:'mypage.html',width,role});
cases.push({path:'mypage.html',width:1024,role:'student'});
const results=[],failures=[];
async function run(c){
 const {path,width,role}=c;
 try{
  if(newPages.includes(path)){
   const after=await inspect(path,width,'after',role);
   assert.ok(after.scroll<=after.viewport+1,'new page horizontal overflow');
   assert.equal(after.errors.length,0,'new page runtime errors: '+after.errors.join('; '));
   assert.ok(after.headings.some(h=>h.includes(path==='admin/mail.html'?'이메일 관리':path==='lunch.html'?'오늘의 학식':path==='admin/lunch.html'?'학식 관리':path==='practical-rounds.html'?'정보처리산업기사 실기 기출문제':path==='admin/practice-video.html'?'실기 풀이영상 관리':'입사지원')),'new page heading present');
   results.push({...c,after,status:'PASS'});
   console.log(path,width,role,'PASS (new page)');
   return;
  }
  const before=await inspect(path,width,'before',role),after=await inspect(path,width,'after',role);
  const mobile=width<1024;
  // Existing intentional overflow within scrollable tables isn't document overflow.
  const priorOverflow=Math.max(0,before.scroll-before.viewport),newOverflow=Math.max(0,after.scroll-after.viewport);
  assert.ok(newOverflow<=priorOverflow+1,'new document horizontal overflow');
  assert.ok(after.errors.length<=before.errors.length,'new runtime error: '+after.errors.join('; '));
  if(changed.includes(path)){
   const added=[];
   const expectedHeadings=before.headings.slice();
   if(path==='my-learning.html'){
    for(const [lang,heading,previous] of [['c',C_HEADING,'이번 주 Python 풀이 유형'],['java',JAVA_HEADING,C_HEADING],['sql',SQL_HEADING,JAVA_HEADING]]){
     if(!expectedHeadings.includes(heading)&&after.headings.includes(heading)){
      const index=expectedHeadings.indexOf(previous);
      assert.ok(index>=0,'prior '+lang+' summary heading present');
      expectedHeadings.splice(index+1,0,heading);added.push(lang);
     }
    }
    assert.ok(after.headings.includes(JAVA_HEADING),'Java summary present');
    assert.ok(after.headings.includes(SQL_HEADING),'new SQL summary present');
   }
   const newlyAddedLearningVideo=after.learningVideoLinkCount===1&&before.learningVideoLinkCount===0;
   const comparable=newlyAddedLearningVideo
    ?after.comparisons[added.length?'learningVideo:'+added.join(','):'learningVideo']
    :added.length?after.comparisons[added.join(',')]:((!before.activeRoundMenu&&after.comparisons.practicalMenu)||after.comparisons.quizNav||after);
   assert.ok(comparable,'comparison snapshot exists');
   if(path==='alumni/detail.html'){
    // Approved redesign: one page heading, one labeled introduction section.
    // All original headings must remain in their original order.
    if(!expectedHeadings.includes('졸업생 상세 정보'))expectedHeadings.unshift('졸업생 상세 정보');
    const introIndex=expectedHeadings.indexOf(profile.name);
    assert.ok(introIndex>=0,'existing graduate name heading present');
    if(!expectedHeadings.includes('자기소개'))expectedHeadings.splice(introIndex+1,0,'자기소개');
    assert.deepEqual(after.headings,expectedHeadings,'only the two approved headings are added');
    const originalHeadings=headings=>headings.filter(h=>h!=='졸업생 상세 정보'&&h!=='자기소개');
    assert.deepEqual(originalHeadings(after.headings),originalHeadings(before.headings),'original profile headings preserved');
    assert.ok(after.alumniProfileStyle,'actual profile component metrics recorded');
   }else{
    assert.deepEqual(after.headings,expectedHeadings,'headings preserved except intentional language summaries');
    assert.deepEqual(comparable.headings,before.headings,'original headings preserved');
   }
   if(mobile&&path!=='alumni/detail.html'){
    assert.equal(comparable.components.length,before.components.length,'mobile visible controls/panels unchanged');
    for(let i=0;i<comparable.components.length;i++){
     const a=comparable.components[i],b=before.components[i];assert.equal(a.key,b.key);
     for(const k of ['x','y','w','h']){
      // The intentional alumni shell migration adds the standard service bar.
      // Compare content positions relative to main, while preserving sizes,
      // horizontal alignment, and spacing between all existing controls.
      const offset=k==='y'&&path.startsWith('alumni/')&&after.sharedAlumniShell&&!before.sharedAlumniShell?
       comparable.main.y-before.main.y:0;
      assert.ok(Math.abs(a[k]-b[k]-offset)<=2,'mobile '+a.key+' '+k+' changed');
     }
     assert.equal(a.font,b.font);assert.equal(a.line,b.line);
    }
   }
  }
  results.push({...c,before,after,priorOverflow,newOverflow,status:'PASS'});
 }catch(error){failures.push({...c,error:error.stack||String(error)});}
 console.log(path,width,role,failures.some(f=>f.path===path&&f.width===width&&f.role===role)?'FAIL':'PASS');
}
try{
 const queue=cases.filter(c=>!process.env.PORTAL_DESKTOP_PATH||c.path===process.env.PORTAL_DESKTOP_PATH);
 assert.ok(queue.length,'at least one audit case selected');
 await Promise.all(Array.from({length:Number(process.env.PORTAL_DESKTOP_CONCURRENCY)||4},async()=>{while(queue.length)await run(queue.shift());}));
}finally{
 await browser.close();
 writeFileSync(out+'/results.json',JSON.stringify({pageCount:paths.length,cases:cases.length,results,failures},null,2));
}
assert.equal(failures.length,0,JSON.stringify(failures,null,2));
