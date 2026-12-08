// Read-only synthetic portal accounts and data; never access the production API.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';

const base=process.env.PORTAL_BASE_URL||'http://127.0.0.1:8765';
const out='ui-screenshots/alumni-home';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
const members=[
 {alumni_id:'graduate-a',name:'테스트 졸업생 A',graduation_year:2025,employment_status:'취업 중',company:'테스트 회사',job:'백엔드 개발자',skills:['Java','SQL'],graduate_status:'진학하지 않음',contact_allowed:true},
 {alumni_id:'graduate-b',name:'테스트 졸업생 B',graduation_year:2026,employment_status:'대학원 연구실(석사과정)',company:'연구실',job:'연구원',graduate_school:'테스트대학교',graduate_major:'정보보안',graduate_status:'재학',graduate_degree:'석사',contact_allowed:false}
];
const jobs=Array.from({length:3},(_,i)=>({job_id:'job-'+i,company:'테스트 기업 '+(i+1),job_title:'백엔드 및 클라우드 서비스 개발자 채용',recruit_type:'신입',employment_type:'정규직',location:'서울',always_open:true,graduation_year:2025,skills:['Java','SQL']}));
const news=Array.from({length:4},(_,i)=>({news_id:'news-'+i,title:'테스트 졸업생의 정보보안 대학원 진학 및 연구 활동 소식 '+(i+1),name:'테스트 졸업생',graduation_year:2025,news_type:'GRADUATE_SCHOOL',content:'동문소식 검증용 내용입니다. 실제 개인정보는 포함하지 않습니다.',created_at:'2026-12-01'}));
const profile={signup_type:'alumni',enrollment_status:'graduated',graduation_year:2025,alumni_source_id:'graduate-a'};
const results=[];
async function setup(context,{role='alumni',state='full'}={}){
 let requests=0;
 await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.fulfill({status:200,contentType:'text/plain',body:'',headers:{'Access-Control-Allow-Origin':'*'}}));
 if(role==='anonymous'){
  await context.route('https://esm.sh/@supabase/supabase-js@*',route=>route.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:'export const createClient=()=>({auth:{getUser:async()=>({data:{user:null}}),getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}});'}));
 }else{
  const override=role==='alumni'?profile:role==='pending'?{approval_status:'pending'}:{signup_type:'student',academic_year:2};
  await approvedStudent(context,override,role==='alumni',role==='admin',role==='admin',true);
 }
 await context.route('https://*/functions/v1/alumni-network-api',route=>{
  const {action}=route.request().postDataJSON()||{};
  assert.equal(action,'home','home does not introduce additional API calls');
  requests++;
  const data=state==='empty'?{alumni:[],jobs:[],news:[]}:{alumni:members,jobs,news};
  return route.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(state==='error'?{success:false,message:'테스트 조회 오류'}:{success:true,data})});
 });
 return ()=>requests;
}
async function visit(page){
 const response=await page.goto(base+'/alumni/index.html',{waitUntil:'domcontentloaded'});
 assert.equal(response.status(),200);
 await page.waitForFunction(()=>['approved','blocked'].includes(document.documentElement.dataset.alumniPortalAuth));
 await page.evaluate(()=>document.fonts.ready);
}
const styleProps=['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','backgroundColor','borderRadius','borderColor'];
async function styles(page,selector){
 return page.locator(selector).first().evaluate((e,props)=>Object.fromEntries(props.map(k=>[k,getComputedStyle(e)[k]])),styleProps);
}
async function measure(page,width){
 const metrics=await page.evaluate(()=>{
  const box=s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}};
  const rect=e=>e.getBoundingClientRect();
  const outside=[...document.querySelectorAll('main a, main button, main input, main select, main .card, main h1, main h2')].filter(e=>{const r=rect(e);return r.width>0&&r.height>0&&(r.left<0||r.right>innerWidth+1)}).map(e=>e.className||e.id||e.tagName);
  return {title:box('h1'),intro:box('.alumni-home-intro'),jobsHeading:box('#home-jobs-title'),search:box('#search-form'),overflow:document.documentElement.scrollWidth-innerWidth,outside,actions:[...document.querySelectorAll('.alumni-home-actions .button')].map(e=>({w:rect(e).width,h:rect(e).height,scroll:e.scrollWidth,client:e.clientWidth})),actionRow:box(".alumni-home-actions"),newsColumns:getComputedStyle(document.querySelector('#home-news-list')).gridTemplateColumns};
 });
 assert.equal(metrics.overflow,0,'document horizontal overflow '+width);
 assert.deepEqual(metrics.outside,[],'content outside viewport '+width);
 assert.ok(metrics.intro.h<165,'compact intro '+width+': '+metrics.intro.h);
 assert.ok(metrics.actions.every(x=>x.h>=44&&x.w>=44&&x.scroll<=x.client+1),'readable touch targets '+width);
 return metrics;
}
async function full(width){
 const context=await browser.newContext({viewport:{width,height:900},locale:'ko-KR',timezoneId:'Asia/Seoul'});
 try{
  const count=await setup(context);
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await visit(page);
  await page.locator('#home-jobs-list .job-card').last().waitFor({state:'visible'});
  assert.equal(await page.locator('#home-jobs-list .card').count(),3);
  assert.equal(await page.locator('#home-news-list .card').count(),4);
  assert.equal(await page.locator('#alumni-list .card').count(),2);
  assert.equal(await page.locator('h1').innerText(),'졸업생 네트워크');
  assert.equal(await page.locator('.hero').count(),0);
  assert.equal(await page.locator('.home-jobs').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  const title=await styles(page,'h1'),card=await styles(page,'#home-jobs-list .card'),button=await styles(page,'.alumni-home-actions .button');
  assert.equal(title.fontSize,width<768?'26px':'32px');
  const metrics=await measure(page,width);
  if(width>=1280)assert.equal(metrics.newsColumns.split(' ').length,4,'four news columns');
  if(width>=700&&width<1050)assert.equal(metrics.newsColumns.split(' ').length,2,'two tablet news columns');
  if(width<768)assert.equal(metrics.actionRow.w,metrics.intro.w,'mobile shortcut row spans content width');
  const reference=await context.newPage();
  await reference.goto(base+'/services.html',{waitUntil:'domcontentloaded'});
  await reference.waitForFunction(()=>document.documentElement.dataset.portalAccess==='approved'&&!document.getElementById('learning-lock'));
  await reference.locator('.portal-page-title').waitFor({state:'visible'});
  for(const p of [page,reference])await p.addStyleTag({content:'.site-header * { transition:none !important; }'});
  const refTitle=await styles(reference,'.portal-page-title');
  for(const key of ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color'])assert.equal(title[key],refTitle[key],'common title '+width+' '+key);
  // Compare both the actual primary links and computed shared header chrome.
  const headerLinks=async p=>p.locator('#portal-nav a').evaluateAll(nodes=>nodes.map(a=>[a.textContent.trim(),new URL(a.href).pathname+new URL(a.href).hash]));
  assert.deepEqual(await headerLinks(page),await headerLinks(reference),'same portal links '+width);
  for(const selector of ['.site-header','.site-header .brand-copy strong','.site-header .brand-copy small','.site-header .brand-mark','#portal-account-button']){
   const actual=await styles(page,selector),expected=await styles(reference,selector);
   assert.deepEqual(actual,expected,'shared header style '+width+' '+selector);
  }
  const box=async(p,s)=>p.locator(s).evaluate(e=>{const r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.x),y:Math.round(r.y)}});
  for(const s of ['.site-header','.site-header .header-inner','.site-header .brand-mark','#portal-account-button']){
   assert.deepEqual(await box(page,s),await box(reference,s),'shared header geometry '+width+' '+s);
  }
  if(width<=1240){
   for(const p of [page,reference]){
    await p.locator('.portal-menu > summary').click();
    assert.equal(await p.locator('.portal-menu').getAttribute('open'),'');
   }
   assert.deepEqual(await box(page,'#portal-nav'),await box(reference,'#portal-nav'),'same full-width menu layout '+width);
   assert.deepEqual(await styles(page,'.menu-toggle'),await styles(reference,'.menu-toggle'),'same menu toggle '+width);
   await page.screenshot({path:out+'/menu-'+width+'.png'});
   await reference.screenshot({path:out+'/reference-menu-'+width+'.png'});
   for(const p of [page,reference]){
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('.portal-menu').getAttribute('open'),null);
   }
  }
  const serviceToggle=page.locator('.portal-nav-more > summary');
  await serviceToggle.click();
  assert.equal(await page.locator('.portal-nav-other a').count(),7);
  const menuBox=await page.locator('.portal-nav-other').boundingBox();
  assert.ok(menuBox.x>=0&&menuBox.x+menuBox.width<=width+1,'local menu in viewport '+width);
  await page.screenshot({path:out+'/service-menu-'+width+'.png'});
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.portal-nav-more').getAttribute('open'),null);
  await reference.screenshot({path:out+'/reference-'+width+'.png'});
  await reference.close();
  await page.screenshot({path:out+'/home-'+width+'.png',fullPage:true,animations:'disabled'});
  const links=await page.locator('.alumni-home-actions a').evaluateAll(nodes=>nodes.map(e=>e.getAttribute('href')));
  assert.deepEqual(links,['#alumni','events.html','alumni.html']);
  assert.equal(await page.locator('#home-jobs-list a').first().getAttribute('href'),'job-detail.html?id=job-0');
  assert.equal(await page.locator('#home-news-list a').first().getAttribute('href'),'news-detail.html?id=news-0');
  assert.equal(await page.locator('#alumni-list a').first().getAttribute('href'),'detail.html?id=graduate-a');
  assert.equal(await page.locator('.home-jobs .section-heading a').getAttribute('href'),'jobs.html');
  assert.equal(await page.locator('.home-news .section-heading a').getAttribute('href'),'news.html');
  await page.locator('.alumni-home-actions a[href="#alumni"]').focus();
  assert.equal(await page.locator('.alumni-home-actions a[href="#alumni"]').evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
  await page.keyboard.press('Enter');
  assert.equal(new URL(page.url()).hash,'#alumni');
  const anchor=await page.locator('#alumni').boundingBox(),header=await page.locator('.site-header').boundingBox();
  assert.ok(anchor.y>=header.height,'sticky header does not cover search '+width);
  await page.locator('#query').fill('정보보안');
  await page.locator('#search-form button[type=submit]').click();
  assert.equal(await page.locator('#alumni-list .card').count(),1);
  assert.match(await page.locator('#alumni-list').innerText(),/졸업생 B/);
  if(width<700){
   const toggle=page.locator('.filter-toggle');
   assert.equal(await toggle.getAttribute('aria-expanded'),'false');
   await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');
  }
  await page.locator('#query').fill('');
  await page.locator('#graduation-year').selectOption('2025');
  assert.equal(await page.locator('#alumni-list .card').count(),1);
  assert.match(await page.locator('#alumni-list').innerText(),/졸업생 A/);
  await page.locator('#reset-filter').click();
  assert.equal(await page.locator('#alumni-list .card').count(),2);
  if(width<700){
   await page.locator('.filter-toggle').click();
   assert.equal(await page.locator('.filter-toggle').getAttribute('aria-expanded'),'false');

  }
  assert.equal(count(),1,'home uses the existing single read call');
  assert.deepEqual(errors,[],'console errors '+width);
  results.push({width,metrics,title,refTitle,card,button});console.log('PASS responsive design, common title, navigation, search and filters:',width);
 }finally{await context.close();}
}
async function special(role,state,width){
 const context=await browser.newContext({viewport:{width,height:900}});
 try{
  const count=await setup(context,{role,state});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(['anonymous','pending'].includes(role)){
   await page.goto(base+'/alumni/index.html',{waitUntil:'commit'});
   // Anonymous alumni landing uses the fixed QR login; denied accounts use central login.
   await page.waitForURL(base+(role==='anonymous'?'/qr.html?service=alumni':'/index.html'));
   await page.locator('#portal-auth-layer').waitFor({state:'visible'});
   if(role==='anonymous'){
    await page.locator('#portal-login-form').waitFor({state:'visible'});
    assert.equal(await page.locator('#portal-auth-title').innerText(),'졸업생 네트워크');
   }
   assert.equal(await page.locator('#alumni-portal-gate').count(),0);
   assert.equal(count(),0);
   assert.notEqual(await page.locator('html').getAttribute('data-portal-access'),'approved');
  }else{
   await visit(page);
   assert.equal(await page.locator('main').isVisible(),true);
   if(state==='full')await page.locator('#alumni-list .card').first().waitFor({state:'visible'});
   if(state==='empty'){
    await page.locator('#home-jobs-list .empty').waitFor({state:'visible'});
    assert.equal(await page.locator('#home-news-list .empty').isVisible(),true);
    assert.match(await page.locator('#list-status').innerText(),/조건에 맞는 졸업생이 없습니다/);
   }
   if(state==='error'){
    await page.locator('#list-status.status--error').waitFor({state:'visible'});
    for(const id of ['home-news-status','home-jobs-status'])assert.equal(await page.locator('#'+id+'.status--error').isVisible(),true);
   }
   await measure(page,width);
   assert.equal(count(),1);
  }
  assert.deepEqual(errors,[]);
  await page.screenshot({path:out+'/'+role+'-'+state+'-'+width+'.png',fullPage:true});
  console.log('PASS account and data states:',role,state,width);
 }finally{await context.close();}
}
// Verify that every protected alumni route uses one central login, not an interstitial.
async function verifyDirectRedirect(path,role='anonymous',moduleFailure=false){
 const context=await browser.newContext({viewport:{width:390,height:900}});
 try{
  const count=await setup(context,{role});
  if(moduleFailure)await context.route('**/alumni/js/portal-bridge.mjs*',route=>route.abort());
  const page=await context.newPage(),navigations=[];
  page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations.push(frame.url());});
  await page.goto(base+'/alumni/'+path,{waitUntil:'commit'});
  const qrLogin=path==='index.html'&&role==='anonymous'&&!moduleFailure;
  const loginURL=base+(qrLogin?'/qr.html?service=alumni':'/index.html');
  await page.waitForURL(loginURL);
  await page.locator('#portal-auth-layer').waitFor({state:'visible'});
  if(qrLogin){
   await page.locator('#portal-login-form').waitFor({state:'visible'});
   assert.equal(await page.locator('#portal-auth-title').innerText(),'졸업생 네트워크');
  }
  assert.equal(await page.locator('#alumni-portal-gate').count(),0);
  assert.notEqual(await page.locator('html').getAttribute('data-portal-access'),'approved');
  assert.equal(count(),0,'no protected alumni API call without authorized session');
  assert.equal(navigations.filter(url=>url===loginURL).length,1,'single redirect without loop');
  console.log('PASS direct portal redirect:',path,role,moduleFailure?'module failure':'');
 }finally{await context.close();}
}
async function silentAuthorization(){
 const context=await browser.newContext({viewport:{width:390,height:900}});
 try{
  const count=await setup(context,{role:'anonymous'});
  // Simulate deliberately slow authentication with no real account or network request.
  await context.route('https://esm.sh/@supabase/supabase-js@*',route=>route.request().frame().url().includes('/alumni/')?route.fulfill({
   contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},
   body:`export const createClient=()=>({auth:{getUser:async()=>{await new Promise(r=>setTimeout(r,window.__fixtureExpired?0:1400));return {data:{user:window.__fixtureExpired?null:{id:'fixture'}}}},getSession:async()=>({data:{session:{access_token:'fixture'}}})},rpc:async()=>({data:{access:{read:true},profile:{approval_status:'approved',signup_type:'alumni',enrollment_status:'graduated'}}})})`
  }):route.fallback());
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/alumni/index.html',{waitUntil:'commit'});
  await page.waitForFunction(()=>document.querySelector('main')&&[...document.styleSheets].some(sheet=>sheet.href?.includes('portal-bridge.css')));
  assert.equal(await page.locator('html').getAttribute('data-alumni-portal-auth'),'checking');
  assert.equal(await page.locator('main').isVisible(),false,'protected content hidden during slow verification');
  assert.equal(await page.locator('#alumni-portal-gate').count(),0,'no intermediate login card');
  assert.equal(count(),0);
  await page.screenshot({path:out+'/silent-auth-checking.png'});
  await page.waitForFunction(()=>document.documentElement.dataset.alumniPortalAuth==='approved');
  await page.locator('#alumni-list .card').first().waitFor({state:'visible'});
  assert.equal(await page.locator('main').isVisible(),true);
  assert.equal(count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS slow signed-in authorization without interstitial or early content');
  await page.evaluate(()=>{
   window.__fixtureExpired=true;
   const now=Date.now.bind(Date);Date.now=()=>now()+61000;
   document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForURL(base+'/qr.html?service=alumni');
  await page.locator('#portal-login-form').waitFor({state:'visible'});
  assert.equal(await page.locator('#portal-auth-title').innerText(),'졸업생 네트워크');
  assert.equal(count(),1);
  assert.equal(await page.locator('#alumni-portal-gate').count(),0);
  console.log('PASS expired alumni session returns to service-specific login');
 }finally{await context.close();}
}
async function noJavaScript(){
 const context=await browser.newContext({viewport:{width:390,height:900},javaScriptEnabled:false});
 try{
  await setup(context,{role:'anonymous'});
  const page=await context.newPage();
  await page.goto(base+'/alumni/index.html');
  assert.equal(await page.locator('main').isVisible(),false);
  assert.equal(await page.locator('.alumni-no-script').isVisible(),true);
  assert.equal(await page.locator('#alumni-portal-gate').count(),0);
  console.log('PASS JavaScript-disabled fail-closed fallback');
 }finally{await context.close();}
}
try{
 for(const width of [360,390,768,1280,1440])await full(width);
 for(const [role,state,width] of [['student','full',390],['admin','full',1280],['alumni','empty',390],['alumni','empty',1280],['alumni','error',390],['anonymous','full',390],['pending','full',1280]])await special(role,state,width);
 await silentAuthorization();
 for(const path of ['index.html','alumni.html','contact.html','detail.html?id=fixture','events.html','jobs.html','job-detail.html?id=fixture','job-submit.html','news.html','news-detail.html?id=fixture','news-submit.html'])await verifyDirectRedirect(path);
 await verifyDirectRedirect('index.html','pending');
 await verifyDirectRedirect('index.html','anonymous',true);
 await noJavaScript();
}finally{writeFileSync(out+'/metrics.json',JSON.stringify(results,null,2));await browser.close();}
