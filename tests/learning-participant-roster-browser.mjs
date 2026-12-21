import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,extname} from 'node:path';
const base=resolve(new URL('../',import.meta.url).pathname);
const dir=resolve(base,'ui-screenshots/learning-participant-roster');
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const rows=[{student:'학생 A',grade:1,attempts:7,unique:4,correct:5,judged:7,result:'correct',latestAt:'2026-12-21T06:00:00Z'},
 {student:'학생 B',grade:2,attempts:4,unique:3,correct:3,judged:4,result:'incorrect'},{student:'학생 C',grade:1,attempts:2,unique:2,correct:0,judged:0,result:'ungraded'}];
const html=readFileSync(resolve(base,'admin/learning.html'),'utf8').replace(/<style id="learning-lock">[\s\S]*?<\/style>/,'')
 .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace('id="admin-secure" hidden','id="admin-secure"')
 .replace('<p id="learning-notice" role="status">관리자 로그인 및 권한 확인 중입니다.</p>','')
 .replace('</body>',`<script type="module">
 import {renderLearningVisualization} from '/js/learning-visualization.mjs';
 import {createParticipantRoster} from '/js/learning-participant-roster.mjs';
 window.portalAdminAllowed=true;
 window.calls=[];window.failure='';
 const rows=${JSON.stringify(rows)};
 const db={rpc:async(name,args)=>{window.calls.push({name,args});if(window.failure==='error')return {error:true};
  if(window.failure==='mismatch')return {data:{status:'mismatch',count:99}};
  if(window.failure==='slow')await new Promise(r=>setTimeout(r,180));
  let data=Array.from({length:args.p_expected},(_,i)=>({...rows[i%3],student:i<3?rows[i].student:'학생 '+i}));
  return {data:{status:'ok',basis:'live',count:args.p_expected,rows:data}};
 }};
 const roster=createParticipantRoster({db,mount:document.querySelector('#learning-panel-problem')});
 const stats={cohortSize:6,activeStudents:3,attempts:13,unique:9,grades:[{grade:1,cohortSize:3,activeStudents:2,attempts:9},{grade:2,cohortSize:3,activeStudents:1,attempts:4}],
 subjects:{JAVA:{participants:3,attempts:13}},daily:[{date:'2026-12-21',grade1:2,grade2:1}],
 questions:[{subject:'JAVA',question:'JAVA-001',participants:3,correctStudents:1,incorrectStudents:1,ungradedStudents:1,attempts:13,wrongAttempts:2}]};
 const ctx={grade:'',period:'week',range:'2026.12.21 ~ 12.27',start:'2026-12-21',cutoff:'2026-12-21T07:00:00Z'};
 renderLearningVisualization(document.querySelector('#learning-grade-overview'),stats,{...ctx,periodStart:'2026-12-20T15:00:00Z',periodEnd:'2026-12-27T15:00:00Z',onRoster:(filter,trigger)=>roster.open(ctx,filter,trigger)});
 </script></body>`);
const mime={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
try{
 for(const width of [360,390,768,1280,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.hostname!=='portal-fixture.test')return route.abort();
   if(url.pathname==='/admin/learning.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
   const p=resolve(base,'.'+url.pathname);if(!p.startsWith(base+'/')||!existsSync(p))return route.fulfill({status:404,body:''});
   return route.fulfill({contentType:mime[extname(p)]||'application/octet-stream',body:readFileSync(p)});
  });
  await page.goto('http://portal-fixture.test/admin/learning.html');
  const button=page.getByRole('button',{name:'참여 학생 3명 명단 보기',exact:true});
  await button.waitFor();
  assert.equal(await page.evaluate(()=>window.calls.length),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const targets=await page.locator('.lv-roster-count').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));
  assert.ok(targets.length>=15&&targets.every(h=>h>=44),JSON.stringify(targets));
  await button.scrollIntoViewIfNeeded();await page.screenshot({path:dir+'/dashboard-'+width+'.png'});
  await button.click();const dialog=page.getByRole('dialog');
  await dialog.getByText('학생 A',{exact:true}).waitFor();
  assert.equal(await dialog.getByRole('listitem').count(),3);
  const geo=await dialog.evaluate(d=>({x:d.getBoundingClientRect().x,w:d.getBoundingClientRect().width,overflow:d.scrollWidth>d.clientWidth+1,inner:innerWidth,list:d.querySelector('.lv-roster-content').scrollWidth<=d.querySelector('.lv-roster-content').clientWidth+1}));
  assert.equal(geo.overflow,false);assert.ok(geo.list);assert.ok(width<=700?Math.abs(geo.w-width)<=1:geo.x>0&&geo.w<=520);
  await page.screenshot({path:dir+'/panel-'+width+'.png'});
  await dialog.getByRole('searchbox').fill('학생 B');assert.equal(await dialog.getByRole('listitem').count(),1);
  await dialog.getByText('학생 B',{exact:true}).click();await dialog.getByText('정답 3 / 판정 4회').waitFor();
  await dialog.getByRole('searchbox').fill('없는 학생');await dialog.getByText('검색 결과가 없습니다.').waitFor();
  await page.keyboard.press('Escape');assert.equal(await dialog.count(),0);assert.ok(await button.evaluate(b=>b===document.activeElement));
  await page.getByRole('button',{name:'JAVA-001 · 오답 학생 1명 명단 보기'}).click();await dialog.getByRole('listitem').first().waitFor();
  assert.equal(await page.evaluate(()=>window.calls.at(-1).args.p_status),'incorrect');assert.equal(await page.evaluate(()=>window.calls.at(-1).args.p_question),'JAVA-001');
  await dialog.getByRole('button',{name:'학생 명단 닫기'}).click();
  await page.getByRole('button',{name:'Java · 참여 학생 3명 명단 보기'}).click();await dialog.getByRole('listitem').first().waitFor();
  assert.equal(await page.evaluate(()=>window.calls.at(-1).args.p_subject),'JAVA');await page.keyboard.press('Escape');
  await page.locator('.lv-daily-chart .lv-roster-count').first().click();await dialog.getByRole('listitem').first().waitFor();
  assert.equal(await page.evaluate(()=>window.calls.at(-1).args.p_day),'2026-12-21');assert.equal(await page.evaluate(()=>window.calls.at(-1).args.p_target_grade),1);await page.keyboard.press('Escape');
  await page.evaluate(()=>window.failure='mismatch');await button.click();await dialog.getByText(/인원수가 다릅니다/).waitFor();assert.equal(await dialog.getByRole('listitem').count(),0);await page.keyboard.press('Escape');
  await page.evaluate(()=>window.failure='error');await button.click();await dialog.getByRole('button',{name:'다시 시도'}).waitFor();await page.evaluate(()=>window.failure='');await dialog.getByRole('button',{name:'다시 시도'}).click();await dialog.getByRole('listitem').first().waitFor();await page.keyboard.press('Escape');
  await page.evaluate(()=>window.failure='slow');await button.click();await page.keyboard.press('Escape');await page.waitForTimeout(210);assert.equal(await dialog.count(),0);
  assert.deepEqual(errs,[]);
  console.log('PASS',width,JSON.stringify(geo));await page.close();
 }
}finally{await browser.close();}
