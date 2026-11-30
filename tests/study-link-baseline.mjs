import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
import {webkit} from "playwright";
import {approvedStudent} from "./fixtures/approved-student.mjs";
const browser=await webkit.launch({headless:true});
const output="ui-screenshots/study-navigation-webkit/link-baseline";
mkdirSync(output,{recursive:true});
const results=[];
for(const [version,base] of [["main","http://127.0.0.1:8766"],["candidate","http://127.0.0.1:8765"]]){
 const context=await browser.newContext({viewport:{width:390,height:844}});
 await approvedStudent(context);
 await context.route(/https:\/\/(?:www\.)?(?:googletagmanager\.com|google-analytics\.com|analytics\.google\.com)\//,r=>r.fulfill({status:200,contentType:"application/javascript",body:""}));
 const p=await context.newPage(),events=[];
 p.on("framenavigated",f=>{if(f===p.mainFrame())events.push("url "+f.url())});
 p.on("pageerror",e=>events.push("pageerror "+e.message));
 p.on("console",m=>{if(m.text().startsWith("QA click"))events.push(m.text())});
 await p.addInitScript(()=>document.addEventListener("click",e=>console.log("QA click "+e.target.tagName+" "+(e.target.closest("a")?.getAttribute("href")||"")+" "+e.target.textContent.slice(0,80)),true));
 let ok=false,error="";
 try{
  await p.goto(base+"/coding.html?id=LINUX-002",{waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>document.getElementById("coding-id")?.textContent==="LINUX-002");
  await p.reload({waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>document.getElementById("coding-id")?.textContent==="LINUX-002"&&!document.getElementById("learning-lock"));
  await p.locator(".portal-nav-more summary").click();
  const link=p.locator('.portal-nav-other a[data-nav-id="docs"]');
  assert.equal(await link.getAttribute("href"),"docs.html");
  await link.scrollIntoViewIfNeeded();
  await p.screenshot({path:output+"/"+version+"-before.png"});
  await link.click();
  await p.waitForURL("**/docs.html",{waitUntil:"domcontentloaded",timeout:10000});
  ok=true;
 }catch(e){error=e.message;}
 const actual=p.url();await p.screenshot({path:output+"/"+version+"-after.png"}).catch(()=>{});
 const result={version,ok,error,actual,events};results.push(result);console.log(JSON.stringify(result));
 await context.close();
}
await browser.close();
writeFileSync(output+"/results.json",JSON.stringify(results,null,2));
// This is only a comparison, not the portal-wide test: a baseline failure
// remains explicitly recorded. The feature's WebKit checks run independently.
assert.equal(results[0].ok,true,"baseline service link must be usable");
assert.equal(results[1].ok,true,"candidate must preserve existing service link navigation");
