import assert from "node:assert/strict";
import {chromium} from "playwright";
import {approvedStudent} from "./fixtures/approved-student.mjs";
import {mkdirSync} from "node:fs";
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:["--no-sandbox"]});
mkdirSync("ui-screenshots/practical-rounds",{recursive:true});
const synthetic=Array.from({length:20},(_,i)=>({number:i+1,hint:"예시 힌트: 조건을 순서대로 확인하세요.",parts:[{type:"text",lines:[(i+1)+". 테스트 문제", "PYTHON"]},{type:"code",lines:["if (x < 2) {","    print(x);","}"]},{type:"table",rows:[["A","B"],["1","2"]]}]}));
try{
 for(const width of [360,390,768,1280,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
  await approvedStudent(ctx,{academic_year:2});
  await ctx.route(/https:\/\/(?!esm\.sh\/@supabase\/supabase-js@)/,r=>r.abort());
  await ctx.addInitScript(({synthetic})=>{
   let client;const progress=[];Object.defineProperty(window,"portalSupabaseClient",{configurable:true,get(){return client},set(value){
    client=value;const rpc=value.rpc.bind(value);
    value.rpc=async(name,args)=>{
     if(name==="portal_practice_round_list")return {data:[{exam_year:2099,round_number:1,question_count:20,solved_count:0}],error:null};
     if(name==="portal_practice_round_questions")return {data:synthetic,error:null};
     if(name==="portal_practice_round_progress")return {data:progress,error:null};
     if(name==="portal_practice_round_submit"){window.__roundSubmit=args;const items=Object.entries(args.p_answers).map(([n,v])=>({number:Number(n),answer:"fixture-answer",submitted:v,matches:v==="fixture-answer"}));for(const x of items){const index=progress.findIndex(p=>p.number===x.number);const prev=progress[index];const record={exam_year:2099,round_number:1,number:x.number,attempts:(prev?.attempts||0)+1,wrong:(prev?.wrong||0)+(x.matches?0:1),latest_match:x.matches,latest_at:"2099-01-01"};if(index===-1)progress.push(record);else progress[index]=record;}return {data:{items,matched:items.filter(x=>x.matches).length,total:items.length},error:null};}
     return rpc(name,args);
    };
   }});
  },{synthetic});
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  const base="http://127.0.0.1:8765/practical-rounds.html";
  await page.goto(base,{waitUntil:"domcontentloaded"});
  await page.locator(".question-browser .qb-list li button").first().waitFor({state:"visible",timeout:20000});
  assert.equal(await page.locator(".qb-list [role=status]").textContent(),"20문제");
  assert.equal(await page.locator("#practical-rounds-nav button").count(),5);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:"ui-screenshots/practical-rounds/list-"+width+".png"});
  await page.locator(".question-browser .qb-list li button").first().click();
  await page.locator("#round-answer").waitFor();
  assert.equal(await page.locator("code").textContent(),"if (x < 2) {\n    print(x);\n}");
  assert.equal(await page.locator(".round-table td").count(),2);
  assert.equal(await page.getByText("fixture-answer",{exact:false}).count(),0);
  assert.equal(await page.locator("#solve-hint").isVisible(),false);
  await page.getByRole("button",{name:"힌트 보기"}).click();
  assert.equal(await page.locator("#solve-hint").isVisible(),true);
  await page.getByRole("button",{name:"힌트 닫기"}).click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:"ui-screenshots/practical-rounds/question-"+width+".png"});
  await page.locator("#round-answer").fill("wrong answer");
  await page.getByRole("button",{name:"정답·해설 보기"}).click();
  await page.getByText("fixture-answer",{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.__roundSubmit.p_mode),"study");
  await page.getByRole("button",{name:"문제 목록"}).click();
  await page.getByRole("button",{name:"오답노트",exact:true}).click();
  await page.getByRole("button",{name:"오답 다시 풀기"}).waitFor();
  await page.getByRole("button",{name:"학습현황",exact:true}).click();
  assert.equal(await page.locator(".written-kpis article").count(),4);
  await page.getByRole("button",{name:"랜덤 설정",exact:true}).click();
  await page.getByRole("button",{name:"랜덤 연습 시작"}).click();
  assert.equal(await page.locator(".quiz-counter").textContent(),"1 / 5");
  await page.getByRole("button",{name:"문제 목록"}).click();
  await page.getByRole("button",{name:"실전 모의고사",exact:true}).click();
  await page.getByRole("button",{name:"실전 모의고사 시작"}).click();
  await page.locator("#round-timer").waitFor();
  assert.equal(await page.getByRole("button",{name:"힌트 보기"}).count(),0);
  await page.locator("#round-answer").fill("fixture-answer");
  await page.getByRole("button",{name:"다음 문제"}).click();
  assert.equal(await page.getByText("fixture-answer",{exact:false}).count(),0);
  await page.getByRole("button",{name:"전체 제출"}).click();
  await page.getByText("1 / 20",{exact:true}).waitFor({timeout:5000});
  assert.equal(await page.evaluate(()=>Object.keys(window.__roundSubmit.p_answers).length),20);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.goto(base+"?id=IND-P-2099-R1-Q003",{waitUntil:"domcontentloaded"});
  await page.getByRole("heading",{name:"정보처리산업기사 2099년 1회 3번"}).waitFor({timeout:20000});
  assert.equal(errors.length,0,errors.join(";"));
  await ctx.close();console.log("PASS",width);
 }
}finally{await browser.close();}
