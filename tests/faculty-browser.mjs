import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
mkdirSync('ui-screenshots/faculty',{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const w of [360,390,768,1280,1440]){
  const context=await browser.newContext({viewport:{width:w,height:900}});
  await approvedStudent(context,{signup_type:'staff'},false,true,true,false,true);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('http://127.0.0.1:8765/admin/index.html');
  await page.waitForSelector('html[data-admin-access=approved]');
  const tile=page.locator('a.admin-tile[href="faculty.html"]');assert.equal(await tile.locator('strong').innerText(),'관리자 관리');await tile.click();
  await page.waitForSelector('.faculty-row');assert.equal(await page.locator('.faculty-row').count(),1);
  assert.equal(await page.title(),'관리자 관리 | 포털 관리자');
  assert.equal(await page.locator('h1').innerText(),'관리자 관리');
  assert.equal(await page.locator('#faculty-heading').innerText(),'관리자 명단');
  assert.equal(await page.locator('#faculty-add').innerText(),'+ 관리자 추가');
  assert.equal(await page.locator('.admin-menu a[href="faculty.html"]').innerText(),'관리자 관리');
  const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  assert.equal(await overflow(),false);
  await page.locator('#faculty-add').click();assert.equal(await page.locator('#faculty-editor-title').innerText(),'관리자 추가');await page.getByLabel('관리자 성명').fill('신규 관리자');
  await page.locator('#faculty-editor button[type=submit]').click();
  await page.waitForFunction(()=>document.querySelectorAll('.faculty-row').length===2);
  assert.ok(await page.getByText('이메일 미등록').isVisible());
  await page.screenshot({path:'ui-screenshots/faculty/list-'+w+'.png',fullPage:true});
  await page.locator('.faculty-row').filter({hasText:'신규 관리자'}).getByRole('button',{name:'상세 / 수정'}).click();
  assert.equal(await page.locator('#faculty-editor-title').innerText(),'관리자 상세 / 수정');
  assert.ok(await page.getByText('일반 관리자',{exact:true}).isVisible());
  await page.locator('input[name=email]').fill('newprof@example.test');
  assert.equal(await overflow(),false);
  await page.screenshot({path:'ui-screenshots/faculty/editor-'+w+'.png',fullPage:true});
  await page.locator('#faculty-editor button[type=submit]').click();
  await page.getByText('newprof@example.test').waitFor();
  assert.deepEqual(errors,[]);
  await context.close();
 }
 for(const admin of [false,true]){
  const context=await browser.newContext({viewport:{width:390,height:840}});
  await approvedStudent(context,{signup_type:admin?'staff':'student'},false,admin,admin,false,false);
  const page=await context.newPage();await page.goto('http://127.0.0.1:8765/admin/faculty.html');
  await page.waitForSelector('html[data-admin-access=denied]');assert.equal(await page.locator('#faculty-list').isVisible(),false);if(admin)assert.match(await page.locator('#admin-gate-status').innerText(),/최고 관리자만 관리자 관리 메뉴/);await context.close();
 }
 const loginContext=await browser.newContext({viewport:{width:390,height:840}});
 await loginContext.route("https://esm.sh/@supabase/supabase-js@*",route=>route.fulfill({
  contentType:"application/javascript",headers:{"Access-Control-Allow-Origin":"*"},
  body:`export const createClient=()=>({auth:{onAuthStateChange(){return{}},async getUser(){return {data:{user:null}}},async signUp(payload){window.__facultySignup=payload;return {error:null}}}})`
 }));
 const login=await loginContext.newPage();await login.goto('http://127.0.0.1:8765/admin/faculty.html');
 await login.getByRole('button',{name:'교수 회원가입',exact:true}).click();
 await login.locator('#portal-faculty-signup input[name=email]').fill('privacy-fixture-TEST@kopo.ac.kr');
 await login.locator('#portal-faculty-signup input[name=password]').fill('test1111111');
 await login.getByRole('button',{name:'가입하고 인증메일 받기'}).click();
 await login.waitForFunction(()=>window.__facultySignup?.options?.data?.signup_type==='staff');
 const signup=await login.evaluate(()=>window.__facultySignup);assert.equal(signup.email,'privacy-fixture-test@kopo.ac.kr');assert.equal(signup.options.data.student_no,undefined);
 await loginContext.close();
 console.log('PASS faculty browser: owner-only navigation, five responsive widths, name-only add, email edit, no overflow, student and faculty denial.');
}finally{await browser.close()}
