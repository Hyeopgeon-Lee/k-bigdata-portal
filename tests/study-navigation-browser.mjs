import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
import {chromium,firefox,webkit} from "playwright";
import {approvedStudent} from "./fixtures/approved-student.mjs";
const base=process.env.PORTAL_BASE_URL||"http://127.0.0.1:8765";
const baseline=process.env.BASELINE==="1";
const widths=process.env.NAV_WIDTHS?process.env.NAV_WIDTHS.split(",").map(Number):[360,390,768,1280,1440];
const services=["coding","practical","engineer-written","industrial-written","interview"];
const output=process.env.NAV_OUTPUT||"ui-screenshots/study-navigation";
mkdirSync(output,{recursive:true});
const engine=process.env.PORTAL_ENGINE||"chromium";
const browser=await ({chromium,firefox,webkit}[engine]).launch({headless:true,...(engine==="chromium"?{args:["--no-sandbox"],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}:{})});
const evidence=[],failures=[];
const fixtureQuestions=(type)=>Array.from({length:60},(_,i)=>({id:type+"-QA-"+(i+1),examType:type,year:2025,round:1,roundLabel:"1회",number:i+1,sourceType:"provided",sourceVerified:true,answerVerified:true,visuals:[],subject:type==="engineer"?"소프트웨어 설계":"정보시스템 기반 기술",question:"테스트 문제 "+(i+1)+" — 페이지 이동 테스트",options:["가","나","다","라"],answer:1,hint:"테스트 힌트",explanation:"테스트 해설"}));
async function createPage(width){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
 await approvedStudent(context);
 // All external calls are isolated from production. Written bank is synthetic.
 if(engine==="webkit"){
  // Use the same narrowly mocked network setup as the passing portal-shell
  // WebKit audit. The Supabase client is already replaced by approvedStudent;
  // additionally guard its REST/Edge endpoints so no production write escapes.
  await context.route(/https:\/\/(?:www\.)?(?:googletagmanager\.com|google-analytics\.com|analytics\.google\.com)\//,r=>r.fulfill({status:200,contentType:"application/javascript",body:""}));
  await context.route(/https:\/\/[^/]+\/(?:functions|rest)\/v1\//,r=>r.fulfill({status:200,contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"},body:"[]"}));
 }else await context.route(/https:\/\/(?!esm\.sh\/@supabase\/supabase-js@)/,r=>r.abort());
 await context.route("**/js/written-exam-data.mjs?v=*",route=>route.fulfill({contentType:"application/javascript",body:`export const loadWrittenExamQuestions=type=>Promise.resolve(type==="engineer"?${JSON.stringify(fixtureQuestions("engineer"))}:${JSON.stringify(fixtureQuestions("industrial"))});export const loadWrittenDetails=async()=>[];`}));
 const p=await context.newPage();const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 return {context,p,errors};
}
async function execute(service,width){
 let {context,p,errors}=await createPage(width);
 const interview=service==="interview", desktop=width>=801;
 const list=()=>interview?p.locator("#items"):p.locator(".question-browser");
 const cards=()=>interview?list().locator('[data-action="select"]'):list().locator("ol button");
 const numbered=()=>list().locator(".study-page-nav");
 const mobile=()=>interview?list().locator('[data-action="more"]'):list().locator(".qb-mobile-nav, .qb-list nav").first();
 const detail=()=>interview?p.locator(".practice-session"):p.locator(".quiz-navigation");
 const listButton=()=>interview?detail().locator('[data-action="all"], [data-action="home"]'):p.locator(".quiz-nav-list").filter({visible:true});
 const next=()=>interview?p.locator('.interview-bottom [data-action="next"]'):service==="coding"?p.locator("#coding-next-button"):p.locator(".study-nav [data-action='next']");
 try{
  await p.goto(base+"/"+service+".html",{waitUntil:"domcontentloaded"});
  if(interview){
   await p.waitForFunction(()=>document.body.dataset.interviewMode==="HOME",null,{timeout:20000});
   await p.locator("#show-all").click({timeout:20000});
  }
  await cards().first().waitFor({timeout:20000});
  if(baseline){
   // Main may already contain desktop numbered navigation (e.g. follow-up PRs).
   // Capture whichever baseline control is actually visible instead of requiring
   // the pre-pagination mobile control on every desktop viewport.
   const mobileVisible=await mobile().isVisible();
   const desktopVisible=await numbered().isVisible();
   assert.ok(mobileVisible||desktopVisible,service+" baseline navigation missing");
   const baselineControl=desktopVisible?numbered():mobile();
   await baselineControl.scrollIntoViewIfNeeded();
   await p.screenshot({path:output+"/"+service+"-"+width+"-baseline.png"});
   evidence.push({service,width,baseline:true,mobile:mobileVisible,numbered:desktopVisible});return;
  }
  assert.equal(await numbered().isVisible(),desktop,service+" numeric visibility");
  const firstId=await cards().first().getAttribute("data-id");
  assert.equal(await cards().count(),interview?20:10);
  if(desktop){
   const nav=numbered();assert.equal(await nav.getByRole("button",{name:"첫 페이지"}).isDisabled(),true);
   await nav.getByRole("button",{name:"3 페이지",exact:true}).click();
   assert.equal(await nav.locator('[aria-current="page"]').innerText(),"3");
   assert.notEqual(await cards().first().getAttribute("data-id"),firstId);
   await nav.scrollIntoViewIfNeeded();
   const style=await nav.locator('[aria-current="page"]').evaluate(el=>{const c=getComputedStyle(el);return Object.fromEntries(["backgroundColor","color","borderRadius","minHeight","fontSize","fontWeight","borderColor","fontFamily"].map(k=>[k,c[k]]));});
   assert.equal(style.backgroundColor,"rgb(25, 59, 99)");
   assert.equal(style.minHeight,"44px");
   await p.screenshot({path:output+"/"+service+"-"+width+".png"});
   evidence.push({service,width,style});
   await nav.getByRole("button",{name:"마지막 페이지"}).click();
   assert.equal(await nav.getByRole("button",{name:"다음 페이지"}).isDisabled(),true);
   await nav.getByRole("button",{name:"첫 페이지"}).click();
   await nav.getByRole("button",{name:"2 페이지",exact:true}).click();
  }else{
   assert.equal(await mobile().isVisible(),true);
   if(interview)await mobile().click();else await mobile().getByRole("button",{name:"다음",exact:true}).click();
   await mobile().scrollIntoViewIfNeeded();await p.screenshot({path:output+"/"+service+"-"+width+".png"});
  }
  const selected=cards().nth(interview&&!desktop?20:0);
  const id=await selected.getAttribute("data-id");
  await selected.click();
  await detail().waitFor({state:"visible",timeout:20000});
  if(!interview)await p.waitForFunction(id=>new URL(location.href).searchParams.get("id")===id,id);
  if(service==="coding")await p.waitForFunction(id=>document.getElementById("coding-id")?.textContent===id,id);
  await next().click();
  await p.waitForFunction(id=>new URL(location.href).searchParams.get("id")!==id,id);
  if(service==="coding")await p.waitForFunction(id=>document.getElementById("coding-id")?.textContent!==id,id);
  await p.goBack({waitUntil:"domcontentloaded"});
  await cards().first().waitFor({state:"visible",timeout:15000});
  if(desktop)assert.equal(await numbered().locator('[aria-current="page"]').innerText(),"2");
  assert.equal(await cards().nth(interview&&!desktop?20:0).getAttribute("data-id"),id);
  await p.goForward({waitUntil:"domcontentloaded"});
  await detail().waitFor({state:"visible",timeout:15000});
  await listButton().click();
  await cards().first().waitFor({state:"visible",timeout:15000});
  assert.equal(await cards().nth(interview&&!desktop?20:0).getAttribute("data-id"),id);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const search=interview?p.locator("#local-query"):list().locator(".qb-search input");
  await search.fill("no-such-study-navigation-question");
  await cards().first().waitFor({state:"hidden"});
  assert.equal(await numbered().isVisible(),false);
  await search.fill("");
  await cards().first().waitFor({state:"visible"});
  if(desktop)assert.equal(await numbered().locator('[aria-current="page"]').innerText(),"1");
  // A shared URL must work in a new isolated browser context, not inherit the
  // previous page history/session. Verify the original flow before closing it.
  assert.deepEqual(errors,[]);
  await context.close();
  ({context,p,errors}=await createPage(width));
  await p.goto(base+"/"+service+".html?id="+encodeURIComponent(id),{waitUntil:"domcontentloaded"});
  await detail().waitFor({state:"visible",timeout:20000});
  await listButton().click();
  await cards().first().waitFor({state:"visible",timeout:15000});
  assert.equal(new URL(p.url()).searchParams.has("id"),false);
  assert.deepEqual(errors,[]);
  console.log("PASS",service,width);
 }catch(e){failures.push({service,width,error:e.stack,errors,url:p.url()});console.error("FAIL",service,width,e.message);await p.screenshot({path:output+"/"+service+"-"+width+"-failed.png"}).catch(()=>{});}
 finally{await context.close();}
}
try{for(const width of widths){if(engine==="webkit"){for(const service of services)await execute(service,width);}else await Promise.all(services.map(s=>execute(s,width)));}
 if(!baseline)for(const width of widths.filter(w=>w>=801)){
   const rows=evidence.filter(row=>row.width===width);
   if(rows.length===services.length)for(const row of rows.slice(1))assert.deepEqual(row.style,rows[0].style, "PC pagination computed style parity at "+width);
 }
}
finally{await browser.close();writeFileSync(output+"/evidence.json",JSON.stringify({evidence,failures},null,2));}
assert.equal(failures.length,0,JSON.stringify(failures,null,2));
