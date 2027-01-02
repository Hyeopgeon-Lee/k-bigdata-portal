// Isolated browser acceptance: no production data or writes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
const url='http://127.0.0.1:8765/index.html',key='kbigdata:home-preview:v1';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
async function fixture(profile={},admin=false){
 const context=await browser.newContext({viewport:{width:390,height:844}});
 await context.route('https://**/*',r=>r.abort()); // explicit fixtures installed after this take precedence
 await approvedStudent(context,profile,false,admin);
 await context.route('https://*/functions/v1/public-calendar-cache',r=>r.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({ok:true,events:[]})}));
 await context.addInitScript(()=>{window.__competitionFixture={home:{tasks:[],schedules:[]}};});
 return context;
}
const calls=page=>page.evaluate(()=>window.__qaReadCalls||{});
const ready=page=>page.locator('#home-grade-label').waitFor();
async function studentReady(page){await page.waitForFunction(()=>document.querySelector('#home-today-status')?.textContent==='회차별 실기에서 직접 제출한 서로 다른 문제만 집계합니다.'&&window.__qaReadCalls?.competition_home===1);}
try{
 const context=await fixture({academic_year:1});
 let release;const hold=new Promise(r=>release=r);
 await context.route('**/js/home-engagement.js?*',async r=>{await hold;await r.continue();});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const loading=page.goto(url,{waitUntil:'domcontentloaded'});
 await ready(page);await page.locator('.dashboard-action[href="practical-rounds.html"]').waitFor();
 assert.equal((await page.locator('#home-grade-label').innerText()).trim(),'1학년');
 assert.equal((await calls(page)).portal_practice_round_daily,undefined,'daily module does not block primary dashboard');
 release();await loading;await studentReady(page);
 await page.waitForFunction(k=>JSON.parse(sessionStorage.getItem(k)||'null')?.entries?.shortcuts,key);
 const cold=await calls(page);
 assert.equal(cold.auth,1);assert.equal(cold.portal_bootstrap,1);
 assert.equal(cold.user_favorites,1);assert.equal(cold.user_recent_services,1);assert.equal(cold.portal_practice_round_daily,1);assert.equal(cold.learning_attempts,undefined);
 const snapshot=await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),key);
 assert.deepEqual(Object.keys(snapshot.entries).sort(),['daily','shortcuts']);
 assert.deepEqual(Object.keys(snapshot.entries.daily.value).sort(),['count','day','latest_id','source']);
 assert.ok(!JSON.stringify(snapshot).includes('fixture-token'));
 await page.reload({waitUntil:'domcontentloaded'});await studentReady(page);
 const warm=await calls(page);
 assert.equal(warm.auth,1);assert.equal(warm.portal_bootstrap,1,'cached preview never substitutes authentication');
 for(const table of ['user_favorites','user_recent_services','portal_practice_round_daily'])assert.equal(warm[table],undefined,table+' cache hit');
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
 await page.waitForFunction(()=>window.__qaReadCalls.portal_bootstrap===2&&!window.portalHomeRevalidating);
 await page.waitForFunction(()=>window.__qaReadCalls.portal_practice_round_daily===1&&window.__qaReadCalls.user_favorites===1);
 await page.evaluate(()=>document.dispatchEvent(new CustomEvent('portal-learning-sync',{detail:{state:'saved'}})));
 await page.waitForFunction(()=>window.__qaReadCalls.portal_practice_round_daily===2);
 await page.locator('.dashboard-action-favorite[data-favorite="practical-rounds"]').click();
 await page.waitForFunction(k=>!JSON.parse(sessionStorage.getItem(k)||'null')?.entries?.shortcuts,key);
 await page.reload({waitUntil:'domcontentloaded'});await studentReady(page);
 await page.locator('#favorite-services a[href="practical-rounds.html"]').waitFor();
 assert.equal((await calls(page)).user_favorites,1,'mutation invalidates tab cache');
 await page.evaluate(k=>{const x=JSON.parse(sessionStorage.getItem(k));x.scope='another-verified-user';sessionStorage.setItem(k,JSON.stringify(x));},key);
 await page.reload({waitUntil:'domcontentloaded'});await studentReady(page);
 assert.equal((await calls(page)).user_favorites,1,'different account never reuses cache');
 await page.evaluate(k=>{const x=JSON.parse(sessionStorage.getItem(k));x.entries.daily.at-=60001;x.entries.shortcuts.at-=300001;sessionStorage.setItem(k,JSON.stringify(x));},key);
 await page.reload({waitUntil:'domcontentloaded'});await studentReady(page);
 const expired=await calls(page);assert.equal(expired.user_favorites,1);assert.equal(expired.portal_practice_round_daily,1);
 assert.deepEqual(errors,[]);await context.close();
 for(const [profile,admin] of [[{academic_year:null},false],[{academic_year:null,signup_type:'staff'},true],[{academic_year:null,signup_type:'alumni',enrollment_status:'graduated'},false]]){
  const ctx=await fixture(profile,admin),p=await ctx.newPage();
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.documentElement.dataset.portalAccess==='approved');
  // The module requests, not only the API calls, are omitted.
  assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>/home-engagement\.js|competition-home\.js|home-recruit-alerts\.js/.test(r.name))),false);
  assert.equal((await calls(p)).portal_practice_round_daily,undefined);assert.equal((await calls(p)).competition_home,undefined);
  await ctx.close();
 }
 console.log('PASS: delayed modules do not block primary home; authenticated-only tab cache, three skipped preview reads on reload, sync/mutation/account/TTL invalidation, role-specific loading');
}finally{await browser.close();}
