import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
import {chromium} from "playwright";
const base="http://127.0.0.1:8765/alumni/";
const fields=["linkedin_url","github_url","tech_blog_url"];
mkdirSync("ui-screenshots/alumni-profile-links",{recursive:true});
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
 for(const width of [360,390,768,1280,1440]){
  const context=await browser.newContext({viewport:{width,height:920}});
  const bridgeStub='document.documentElement.dataset.alumniPortalAuth="approved";window.alumniPortalReady=Promise.resolve(true);';
  await context.route("**/alumni/js/portal-bridge.mjs*",r=>r.fulfill({contentType:"application/javascript",body:bridgeStub}));
  const stub=`const initial={alumni_id:"test-graduate",name:"테스트 졸업생",graduation_year:2024,employment_status:"취업 중",company:"테스트회사",job:"개발자",bachelor_status:"미취득",graduate_status:"진학하지 않음",contact_allowed:false,profile_links_visible:false};
  const stored=()=>({...initial,...JSON.parse(sessionStorage.getItem("testAlumniProfile")||"{}")});
  window.AlumniAPI={request:async(action,options={})=>{
   if(action==="myAlumniProfile")return {data:{eligible:true,registered:true,identity:{name:initial.name,email:"test@example.org",phone:"01000000000",graduationYear:2024},profile:stored()}};
   if(action==="saveMyAlumniProfile"){window.__saved=options.data;sessionStorage.setItem("testAlumniProfile",JSON.stringify(options.data));return {success:true,alumni_id:"test-graduate"};}
   if(action==="alumniDetail"){const p=stored();if(!p.profile_links_visible)for(const k of ["linkedin_url","github_url","tech_blog_url"])delete p[k];return {data:{profile:p,jobs:[],news:[]}};}
   return {data:[]};
  }};`;
  await context.route("**/alumni/js/api.js*",r=>r.fulfill({contentType:"application/javascript",body:stub}));
  const page=await context.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(base+"job-submit.html");
  await page.locator("#job-submit-form").waitFor({state:"visible"});
  const style=el=>{const c=getComputedStyle(el);return [c.fontFamily,c.fontSize,c.fontWeight,c.lineHeight,c.padding,c.borderRadius,c.color,c.backgroundColor,c.borderColor]};
  const refStyle=await page.locator('[name="job_url"]').evaluate(style);
  await page.screenshot({path:"ui-screenshots/alumni-profile-links/reference-"+width+".png",fullPage:true});
  await page.goto(base+"alumni.html");
  await page.locator("#alumni-form").waitFor({state:"visible"});
  assert.equal(await page.locator('[name="profile_links_visible"]').isChecked(),false);
  const urls=["https://www.linkedin.com/in/sample","https://github.com/sample","https://sample.dev"];
  for(let i=0;i<fields.length;i++)await page.locator('[name="'+fields[i]+'"]').fill(urls[i]);
  await page.locator('[name="profile_links_visible"]').check();
  await page.locator("#alumni-submit").click();
  await page.waitForFunction(()=>window.__saved?.profile_links_visible===true);
  const actual=await page.evaluate(()=>window.__saved);
  for(let i=0;i<fields.length;i++)assert.equal(actual[fields[i]],urls[i]);
  const fieldStyle=await page.locator('[name="github_url"]').evaluate(el=>{const c=getComputedStyle(el);return [c.fontFamily,c.fontSize,c.fontWeight,c.lineHeight,c.padding,c.borderRadius]});
  const companyStyle=await page.locator('[name="company_url"]').evaluate(el=>{const c=getComputedStyle(el);return [c.fontFamily,c.fontSize,c.fontWeight,c.lineHeight,c.padding,c.borderRadius]});
  assert.deepEqual(fieldStyle,companyStyle,"reuse existing URL input style");
  const actualStyle=await page.locator('[name="github_url"]').evaluate(style);
  assert.deepEqual(actualStyle,refStyle,"same input style as separate job-submit page");
  writeFileSync("ui-screenshots/alumni-profile-links/styles-"+width+".json",JSON.stringify({viewport:width,reference:refStyle,target:actualStyle}));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),"form no overflow");
  await page.locator('[name="github_url"]').scrollIntoViewIfNeeded();
  await page.locator('[name="github_url"]').focus();
  assert.equal(await page.locator('[name="github_url"]').evaluate(el=>el===document.activeElement),true);
  await page.locator('[name="github_url"]').blur();
  await page.screenshot({path:"ui-screenshots/alumni-profile-links/form-"+width+".png",fullPage:true});
  await page.goto(base+"detail.html?id=test-graduate");
  await page.locator("#detail").waitFor({state:"visible"});
  const links=page.locator('[aria-label="온라인 프로필"] a');
  assert.equal(await links.count(),3);
  for(let i=0;i<3;i++){assert.equal(await links.nth(i).getAttribute("target"),"_blank");assert.equal(await links.nth(i).getAttribute("rel"),"noopener noreferrer");}
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),"no overflow");
  await page.screenshot({path:"ui-screenshots/alumni-profile-links/detail-"+width+".png",fullPage:true});
  await page.goto(base+"alumni.html");
  await page.locator("#alumni-form").waitFor({state:"visible"});
  assert.equal(await page.locator('[name="profile_links_visible"]').isChecked(),true);
  assert.equal(await page.locator('[name="github_url"]').inputValue(),urls[1]);
  await page.locator('[name="profile_links_visible"]').uncheck();
  await page.locator('[name="github_url"]').fill("");
  await page.locator("#alumni-submit").click();
  await page.waitForFunction(()=>window.__saved?.profile_links_visible===false);
  assert.equal(await page.evaluate(()=>window.__saved.github_url),"");
  await page.goto(base+"detail.html?id=test-graduate");
  await page.locator("#detail").waitFor({state:"visible"});
  assert.equal(await links.count(),0);
  assert.deepEqual(errors,[]);
  console.log("PASS: alumni profile form, links, withdrawal and responsive detail "+width+"px");
  await context.close();
 }
}finally{await browser.close();}
