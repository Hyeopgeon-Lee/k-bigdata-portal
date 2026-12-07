import assert from "node:assert/strict";
import {chromium,firefox,webkit} from "playwright";
import {mkdirSync, writeFileSync} from "node:fs";
const origin=process.env.PORTAL_TEST_ORIGIN||"http://127.0.0.1:8765";
const options={headless:true,...((process.env.PORTAL_ENGINE||"chromium")==="chromium"?{args:["--no-sandbox"]}:{})};
if(process.env.CHROMIUM_PATH){
 options.executablePath=process.env.CHROMIUM_PATH;
 if(process.env.CHROMIUM_SINGLE_PROCESS)options.args.push("--single-process","--no-zygote");
}
const engine=({chromium,firefox,webkit})[process.env.PORTAL_ENGINE||"chromium"];
const browser=await engine.launch(options);
const context=await browser.newContext({viewport:{width:390,height:900}});
const mock=String.raw`export const createClient=()=>{
 const profile=()=>JSON.parse(localStorage.getItem("qaProfile")||"{}");
 const session=()=>localStorage.getItem("qaSigned")==="yes";
 const user={id:"fixture",email:"student@example.test",user_metadata:{}};
 const chain={
   select(){return this},eq(){return this},order(){return this},limit(){return this},gte(){return this},lte(){return this},in(){return this},neq(){return this},or(){return this},is(){return this},
   single(){return Promise.resolve({data:null,error:null})},maybeSingle(){return Promise.resolve({data:null,error:null})},then(resolve){resolve({data:[],error:null})}
 };
 return {auth:{
   onAuthStateChange(callback){if(location.hash.includes("type=recovery")&&location.hash.includes("access_token=qa-valid")){
    localStorage.setItem("qaSigned","yes");
    setTimeout(()=>callback("PASSWORD_RECOVERY",{user}),0);
   }return {data:{subscription:{unsubscribe(){}}}};},
   async getUser(){return {data:{user:session()?user:null},error:null}},
   async getSession(){return {data:{session:session()?{access_token:"fixture-token",user}:null},error:null}},
   async signInWithPassword({password}){if(password==="wrong")return {error:{message:"Invalid login credentials"}};localStorage.setItem("qaSigned","yes");return {error:null}},
   async signOut(){localStorage.removeItem("qaSigned");return {error:null}},
   async resetPasswordForEmail(email,{redirectTo}){localStorage.setItem("qaReset",redirectTo);return {error:null}},
   async signUp({options}){localStorage.setItem("qaSignup",options.emailRedirectTo);return {error:null}},
   async updateUser(){localStorage.setItem("qaPasswordChanged","yes");return {error:null}}
 },async rpc(name){
   if(name==="portal_bootstrap"){
    const p=profile();return {data:{profile:{user_id:user.id,full_name:"테스트 학생",approval_status:"approved",signup_type:"student",enrollment_status:"enrolled",academic_year:1,...p},admin:p.admin===true,access:{read:p.read!==false,write:p.write!==false},expires:new Date(Date.now()+(p.expired?-1000:86400000)).toISOString()},error:null};
   }if(name==="portal_learning_access")return {data:{read:true,write:true},error:null};
   return {data:[],error:null};
 },from(){return Object.create(chain)},functions:{async invoke(){return {data:{},error:null}}},storage:{from(){return {}}}};
};`;
// No real Auth, mail, telemetry, or service requests in local regression.
await context.route("**/*",route=>route.request().url().startsWith(origin)?route.continue():route.abort());
await context.route("https://esm.sh/@supabase/supabase-js@*",route=>route.fulfill({contentType:"application/javascript",body:mock}));
await context.route("https://zjsindkakjfzmjgrkaou.supabase.co/functions/v1/alumni-network-api",route=>route.fulfill({status:200,contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"},body:JSON.stringify({success:true,data:{jobs:[],news:[],alumni:[]}})}));
const page=await context.newPage(),errors=[];
page.on("pageerror",error=>errors.push(error.message));
const screen="ui-screenshots/qr";
mkdirSync(screen,{recursive:true});
const services=[["help","학과 요청","/help.html"],["alumni","졸업생 네트워크","/alumni/index.html"],["room","프로젝트실 예약","/room.html"]];
const go=path=>page.goto(origin+path,{waitUntil:"domcontentloaded"});
const waitLogin=()=>page.locator("#portal-login-form").waitFor();
const destination=async dest=>{
 await page.waitForURL(origin+dest);
 await page.waitForFunction(isAlumni=>isAlumni?document.documentElement.dataset.alumniPortalAuth==="approved":document.documentElement.dataset.portalAccess==="approved",dest.startsWith("/alumni/"));
};
const signed=async (flag,p={})=>page.evaluate(({flag,p})=>{
 localStorage.clear();if(flag)localStorage.setItem("qaSigned","yes");localStorage.setItem("qaProfile",JSON.stringify(p));
},{flag,p});
const login=async(password="fixture-password")=>{
 await page.locator("#portal-login-form input[name=email]").fill("student@example.test");
 await page.locator("#portal-login-form input[name=password]").fill(password);
 await page.locator("#portal-login-form button[type=submit]").click();
};
const styles=()=>page.evaluate(()=>Object.fromEntries([".portal-auth-card","#portal-auth-title",".portal-auth-lead",".portal-auth-primary","#portal-login-form input"].map(s=>{
 const el=document.querySelector(s),c=getComputedStyle(el);
 return [s,Object.fromEntries(["fontFamily","fontSize","fontWeight","lineHeight","color","backgroundColor","borderRadius","padding","width","minHeight"].map(k=>[k,c[k]]))];
})));
try{
 await go("/help.html");await waitLogin();
 for(const width of [360,390,768,1280,1440]){
  await page.setViewportSize({width,height:900});
  await go("/help.html");await waitLogin();
  const baseline=await styles();
  await page.screenshot({path:screen+"/baseline-"+width+".png"});
  for(const [id,title] of services){
   await go("/qr.html?service="+id);await waitLogin();
   assert.equal(await page.locator("#portal-auth-title").innerText(),title);
   assert.equal(await page.locator("#portal-auth-layer").isVisible(),true);
   assert.equal(await page.locator("#qr-fallback").isVisible(),false);
   const actual=await styles();
   assert.deepEqual(actual,baseline,"same login component metrics at "+id+" "+width);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const targets=await page.locator(".portal-auth-card button, .portal-auth-form input").evaluateAll(els=>els.map(el=>el.getBoundingClientRect().height));
   assert.ok(targets.every(h=>h>=43),"touch targets "+id+" "+width);
   await page.screenshot({path:screen+"/"+id+"-"+width+".png"});
   writeFileSync(screen+"/"+id+"-"+width+".json",JSON.stringify(actual,null,2));
  }
 }
 await page.setViewportSize({width:390,height:844});
 for(const [id,title,dest] of services){
  await signed(false);await go("/qr.html?service="+id);await waitLogin();
  await login("wrong");await page.locator("#portal-auth-status").getByText("이메일 또는 비밀번호가 올바르지 않습니다.").waitFor();
  await login();await destination(dest);
  // Reuse the same browser session without another password prompt.
  await go("/qr.html?service="+id);await destination(dest);
 }
 // Direct alumni home preserves the login destination.
 await signed(false);await go("/alumni/index.html");await page.waitForURL(origin+"/qr.html?service=alumni");await waitLogin();
 assert.equal(await page.locator("#portal-auth-title").innerText(),"졸업생 네트워크");
 // Pending account and read-only roles cannot bypass authorization.
 await signed(true,{approval_status:"pending"});await go("/qr.html?service=room");await page.getByText("관리자 승인 대기 · 재학").waitFor();
 for(const id of ["help","room"]){
  await signed(true,{signup_type:"alumni",enrollment_status:"graduated",write:false});await go("/qr.html?service="+id);
  await page.getByRole("heading",{name:"서비스 이용 안내"}).waitFor();
  assert.equal(new URL(page.url()).pathname,"/qr.html");
  await page.screenshot({path:screen+"/denied-"+id+".png"});
 }
 await signed(true,{signup_type:"alumni",enrollment_status:"graduated",write:false});await go("/qr.html?service=alumni");await destination("/alumni/index.html");
 await signed(true,{admin:true,write:false});await go("/qr.html?service=room");await destination("/room.html");
 await signed(true,{expired:true});await go("/qr.html?service=help");await waitLogin();
 // Invalid or tampered links expose only safe navigation, without loading auth.
 await signed(false);await go("/qr.html?service=https%3A%2F%2Fevil.test");await page.getByText("QR코드 주소가 올바르지 않습니다.",{exact:false}).waitFor({timeout:3000});
 assert.equal(await page.locator("#qr-fallback").isVisible(),true);
 assert.equal(await page.locator("#portal-auth-layer").count(),0);
 await page.screenshot({path:screen+"/invalid.png"});
 await page.getByRole("link",{name:"학과 요청"}).click();await waitLogin();
 // Password recovery and signup return URLs contain only the fixed service key.
 await page.getByRole("button",{name:"비밀번호 재설정"}).click();
 await page.locator("#portal-reset-form input").fill("student@example.test");
 await page.getByRole("button",{name:"재설정 메일 발송"}).click();
 await page.waitForFunction(()=>localStorage.getItem("qaReset")!==null);
 assert.equal(await page.evaluate(()=>localStorage.getItem("qaReset")),origin+"/qr.html?service=help");
 await signed(false);await go("/qr.html?service=help#access_token=qa-valid&type=recovery");
 await page.locator("#portal-new-password").waitFor();
 await page.locator("#portal-new-password input").fill("new-fixture-password");
 await page.getByRole("button",{name:"비밀번호 변경"}).click();await waitLogin();
 assert.equal(await page.evaluate(()=>localStorage.getItem("qaPasswordChanged")),"yes");
 await login();await destination("/help.html");
 await signed(false);await go("/qr.html?service=alumni");await waitLogin();
 await page.getByRole("button",{name:"회원가입",exact:true}).click();
 await page.locator('input[name=signup_type][value=alumni]').check();
 await page.locator('input[name=graduation_year]').fill("2025");
 await page.locator('input[name=full_name]').fill("테스트 졸업생");
 await page.locator('input[name=email]').fill("fixture@example.test");
 await page.locator('input[name=mobile_phone]').fill("010-1234-5678");
 await page.locator('input[name=password]').fill("fixture-password");
 await page.getByRole("button",{name:"가입하고 인증메일 받기"}).click();
 await page.waitForFunction(()=>localStorage.getItem("qaSignup")!==null);
 assert.equal(await page.evaluate(()=>localStorage.getItem("qaSignup")),origin+"/qr.html?service=alumni");
 // Network failure of the QR entry itself still provides a usable set of links.
 await page.route("**/js/portal-qr-entry.mjs?*",route=>route.abort());
 await go("/qr.html?service=help");await page.locator("#qr-fallback").waitFor({timeout:3000});
 assert.equal(await page.getByRole("link",{name:"포털 메인"}).isVisible(),true);
 assert.deepEqual(errors,[],"no uncaught browser errors");
 console.log("PASS: 15 responsive QR login screens, valid and invalid links, verified login and session reuse, denied roles, expiry, signup and password reset callbacks");
}finally{await browser.close();}
