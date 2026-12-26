import assert from "node:assert/strict";
import {chromium} from "playwright";
import {approvedStudent} from "./fixtures/approved-student.mjs";
import {mkdirSync} from "node:fs";
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:["--no-sandbox"]});
mkdirSync("ui-screenshots/practical-rounds",{recursive:true});
const synthetic=Array.from({length:20},(_,i)=>({number:i+1,parts:[{type:"text",lines:[(i+1)+". 테스트 문제"]},{type:"code",lines:["if (x < 2) {","    print(x);","}"]},{type:"table",rows:[["A","B"],["1","2"]]}]}));
try{
 for(const width of [360,390,768,1280,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
  await approvedStudent(ctx,{academic_year:2});
  await ctx.route(/https:\/\/(?!esm\.sh\/@supabase\/supabase-js@)/,r=>r.abort());
  await ctx.addInitScript(({synthetic})=>{
   let client;Object.defineProperty(window,"portalSupabaseClient",{configurable:true,get(){return client},set(value){
    client=value;const rpc=value.rpc.bind(value);
    value.rpc=async(name,args)=>{
     if(name==="portal_practice_round_list")return {data:[{exam_year:2099,round_number:1,question_count:20,solved_count:0}],error:null};
     if(name==="portal_practice_round_questions")return {data:synthetic,error:null};
     if(name==="portal_practice_round_submit"){window.__roundSubmit=args;const items=Object.entries(args.p_answers).map(([n,v])=>({number:Number(n),answer:"fixture-answer",submitted:v,matches:v==="fixture-answer"}));return {data:{items,matched:items.filter(x=>x.matches).length,total:items.length},error:null};}
     return rpc(name,args);
    };
   }});
  },{synthetic});
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  await page.goto("http://127.0.0.1:8765/practical-rounds.html",{waitUntil:"domcontentloaded"});
  await page.getByRole("button",{name:"회차별 학습"}).waitFor({state:"visible",timeout:20000});
  await page.screenshot({path:"ui-screenshots/practical-rounds/list-"+width+".png"});
  await page.getByRole("button",{name:"회차별 학습"}).click();
  await page.getByRole("button",{name:"1번",exact:true}).click();
  await page.locator("#round-answer").waitFor();
  assert.equal(await page.locator("code").textContent(),"if (x < 2) {\n    print(x);\n}");
  assert.equal(await page.locator(".round-table td").count(),2);
  assert.equal(await page.getByText("fixture-answer",{exact:false}).count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:"ui-screenshots/practical-rounds/question-"+width+".png"});
  await page.locator("#round-answer").fill("fixture-answer");
  await page.getByRole("button",{name:"정답 확인"}).click();
  await page.getByText("제공 정답:",{exact:false}).waitFor();
  assert.equal(await page.evaluate(()=>window.__roundSubmit.p_mode),"study");
  await page.getByRole("button",{name:"문제 목록"}).click();
  await page.getByRole("button",{name:"회차 목록"}).click();
  await page.getByRole("button",{name:"실전 모의고사"}).click();
  await page.locator("#round-timer").waitFor();
  await page.locator("#round-answer").fill("fixture-answer");
  await page.getByRole("button",{name:"다음 문제"}).click();
  assert.equal(await page.getByText("fixture-answer",{exact:false}).count(),0);
  await page.getByRole("button",{name:"전체 제출"}).click();
  await page.getByText("제공 정답과 일치: 1 / 20").waitFor({timeout:5000});
  assert.equal(await page.evaluate(()=>Object.keys(window.__roundSubmit.p_answers).length),20);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.equal(errors.length,0,errors.join(";"));
  await ctx.close();console.log("PASS",width);
 }
}finally{await browser.close();}
