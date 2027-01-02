import {approvedStudent} from "./fixtures/approved-student.mjs";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {chromium} from "playwright";

mkdirSync("ui-screenshots",{recursive:true});
const browser = await chromium.launch({headless:true,args:["--no-sandbox"]});
const failures=[];
const widths=[360,390,430,768,1280];
try{
  for(const width of widths){
    const context=await browser.newContext({viewport:{width,height:820},permissions:["clipboard-read","clipboard-write"]});
    await approvedStudent(context);
    const page=await context.newPage();
    page.on("pageerror",e=>failures.push(width+": "+e.message));
    await page.goto("http://127.0.0.1:8765/coding.html?id=LINUX-002",{waitUntil:"domcontentloaded"});
    await page.locator("#coding-title").filter({hasText:"접근 권한 설정"}).waitFor({timeout:15000});
    assert.match(await page.locator("#coding-heading").innerText(),/기초 코딩 450제|기초 프로그래밍·명령어 450제/);
    assert.equal(await page.locator("#coding-available").innerText(),"450문제");
    assert.equal((await page.locator("#coding-language button[data-lang=linux] span").innerText()),"50문제");
    assert.equal(await page.locator("#coding-trace-button").isVisible(),false);
    assert.match(await page.locator("#coding-statement").innerText(),/하시오\.$/,"freshman imperative ending");
    assert.match(await page.locator("#coding-input").innerText(),/^student@ubuntu:/,"Ubuntu initial-state console");
    assert.match(await page.locator("#coding-output").innerText(),/^student@ubuntu:/,"Ubuntu expected-result console");
    assert.equal(await page.locator(".coding-ubuntu-terminal-demo").count(),1,"terminal mode enabled");
    assert.equal(await page.locator("#coding-ubuntu-output-note").isVisible(),true,"environment-dependent output note visible");

    assert.equal(await page.locator(".coding-detail .quiz-actions details").count(),0,"Share controls must not be inside a disclosure");
    assert.equal(await page.locator("#coding-share-button").isVisible(),true);
    assert.equal(await page.locator("#coding-link-button").isVisible(),true);
    assert.equal(await page.locator("#coding-report-button").isVisible(),true);
    assert.ok(await page.locator("#coding-answer").isHidden(),"answer must start hidden");
    await page.locator(".portal-service-nav.portal-nav-compact").waitFor({timeout:12000});
    const codingNav=await page.evaluate(()=>{
      const nav=document.querySelector(".portal-service-nav");
      const selected=nav.querySelector('.portal-nav-other a[aria-current="page"]');
      const css=getComputedStyle(selected);
      return {
        heading:nav.querySelector(".portal-nav-title").textContent,
        tabs:[...nav.querySelectorAll(".portal-nav-other-group:first-child a")].map(a=>a.textContent),
        active:selected.textContent,
        buttonStyle:{background:css.backgroundColor,color:css.color,minHeight:css.minHeight,borderRadius:css.borderRadius},
        toolbarCount:document.querySelectorAll(".study-header").length
      };
    });
    assert.equal(codingNav.heading,"학습 · 역량");
    assert.equal(codingNav.active,"기초학습");
    const practicePage=await context.newPage();
    await practicePage.goto("http://127.0.0.1:8765/practical.html",{waitUntil:"domcontentloaded"});
    await practicePage.locator(".portal-service-nav.portal-nav-compact").waitFor({timeout:12000});
    const practicalNav=await practicePage.evaluate(()=>{
      const nav=document.querySelector(".portal-service-nav");
      const selected=nav.querySelector('.portal-nav-other a[aria-current="page"]');
      const css=selected?getComputedStyle(selected):null;
      return {
        heading:nav.querySelector(".portal-nav-title").textContent,
        tabs:[...nav.querySelectorAll(".portal-nav-other-group:first-child a")].map(a=>a.textContent),
        active:selected?.textContent??null,
        buttonStyle:css?{background:css.backgroundColor,color:css.color,minHeight:css.minHeight,borderRadius:css.borderRadius}:null,
        toolbarCount:document.querySelectorAll(".study-header").length
      };
    });
    assert.equal(practicalNav.heading,codingNav.heading,"matching learning group heading "+width);
    assert.deepEqual(practicalNav.tabs,codingNav.tabs,"matching learning navigation buttons "+width);
    assert.equal(practicalNav.active,null,"legacy page has no primary menu entry");
    assert.ok(practicalNav.tabs.includes("정보처리산업기사 실기 기출문제"));
    assert.equal(practicalNav.toolbarCount,0,"practical auxiliary toolbar removed "+width);
    assert.equal(codingNav.toolbarCount,0,"coding auxiliary toolbar removed "+width);
    await practicePage.close();
    const bounds=await page.evaluate(()=>({content:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}));
    assert.ok(bounds.content<=bounds.viewport+2,"no horizontal overflow width "+width+" "+JSON.stringify(bounds));

    assert.equal(await page.locator("#coding-summary").isVisible(),false,"solver hides the old landing panel");
    await page.locator("#coding-link-button").click();
    await page.waitForFunction(()=>document.querySelector("#coding-share-status")?.textContent?.includes("문제 링크를 복사"),null,{timeout:7000});
    assert.match(await page.locator("#coding-share-status").innerText(),/문제 링크를 복사/);
    const link=await page.evaluate(()=>navigator.clipboard.readText());
    assert.equal(new URL(link).searchParams.get("id"),"LINUX-002");

    await page.locator("#coding-share-button").click();
    await page.waitForFunction(()=>document.querySelector("#coding-share-status")?.textContent?.includes("링크를 복사"),null,{timeout:7000});
    assert.match(await page.locator("#coding-share-status").innerText(),/링크를 복사/);
    const shareText=await page.evaluate(()=>navigator.clipboard.readText());
    assert.ok(shareText.includes("LINUX-002"),"problem share must preserve unique question link");

    // Regression: desktop Ubuntu has two full-width help actions, a separate
    // progress row and no empty third grid track from the hidden trace button.
    const ubuntuActions=await page.evaluate(()=>{
      const rect=selector=>document.querySelector(selector).getBoundingClientRect();
      const row=rect(".coding-actions--help");
      const hint=rect("#coding-hint-button");
      const answer=rect("#coding-answer-button");
      const progressButton=rect("#coding-prev-button");
      const trace=document.querySelector("#coding-trace-button");
      return {
        rowWidth:row.width,
        hintLeft:hint.left,
        rowLeft:row.left,
        answerRight:answer.right,
        rowRight:row.right,
        gapBelowHelp:progressButton.top-row.bottom,
        traceDisplay:getComputedStyle(trace).display
      };
    });
    assert.equal(ubuntuActions.traceDisplay,"none","Ubuntu trace action is truly hidden at "+width);
    if(width>=801){
      assert.ok(Math.abs(ubuntuActions.hintLeft-ubuntuActions.rowLeft)<=2,"Ubuntu hint starts at left edge "+width);
      assert.ok(Math.abs(ubuntuActions.answerRight-ubuntuActions.rowRight)<=2,"Ubuntu answer fills row, without empty third column "+width+" "+JSON.stringify(ubuntuActions));
      assert.ok(ubuntuActions.gapBelowHelp>=18,"desktop completion actions are visually separated "+width+" "+JSON.stringify(ubuntuActions));
    }
    await page.locator("#coding-answer-button").click();
    assert.equal(await page.locator("#coding-ubuntu-guide").isVisible(),true);
    assert.ok((await page.locator("#coding-ubuntu-parts").innerText()).includes("chmod"));
    assert.match(await page.locator("#coding-code").innerText(),/ls -l report.txt/,"the answer already includes result checking");
    assert.equal(await page.locator("#coding-ubuntu-verification").isHidden(),true,"verification command is not duplicated");
    assert.match(await page.locator("#coding-ubuntu-concept-text").innerText(),/소유자/,"the key concept remains visible");
    assert.equal(await page.locator("#coding-output-label").innerText(),"예상 실행 결과","Ubuntu examples use a clear expected output label");
    assert.equal(await page.locator("#coding-ubuntu-related-options").isVisible(),true,"alternative options appear with the answer");
    assert.match(await page.locator("#coding-ubuntu-related-rows").innerText(),/chmod u-w/,"related symbolic permission options are compared");
    assert.doesNotMatch(await page.locator("#coding-ubuntu-related-rows").innerText(),/chmod 640/,"the active permission command is not repeated in alternative options");
    assert.equal(await page.locator("#coding-ubuntu-ls-options").getAttribute("open"),null,"long ls references start collapsed");

    await page.locator("#coding-show-list").click();
    await page.locator(".qb-categories [data-category=java]").click();
    await page.locator(".qb-list li button").first().click();
    // Wait for the lazily loaded Java question details, rather than the previous Ubuntu view.
    await page.locator("#coding-id").filter({hasText:"JAVA-"}).waitFor({timeout:15000});
    await page.locator("#coding-trace-button").waitFor({state:"visible",timeout:15000});
    assert.equal(await page.locator("#coding-trace-button").isVisible(),true);
    assert.equal(await page.locator("#coding-ubuntu-guide").isVisible(),false);
    assert.equal(await page.locator("#coding-answer").isHidden(),true);
    await page.screenshot({path:"ui-screenshots/learning-"+width+".png",fullPage:true});

    if(width===390){
      await page.goto("http://127.0.0.1:8765/coding.html?id=C-001",{waitUntil:"domcontentloaded"});
      await page.locator("#coding-title").filter({hasText:"두 정수의 합"}).waitFor({timeout:15000});
      const autoToggle=page.locator("#coding-autocomplete-toggle");
      assert.equal(await autoToggle.isChecked(),false,"autocomplete starts OFF in new browser");
      assert.equal(await page.locator("#coding-autocomplete-status").innerText(),"꺼짐");
      await page.waitForFunction(()=>!document.querySelector("#coding-autocomplete-toggle").disabled,{timeout:20000});
      const richEditor=page.locator("#coding-editor-host .cm-content");
      await richEditor.waitFor({state:"visible",timeout:20000});
      // Tab inserts exactly four literal spaces into the CodeMirror document.
      await richEditor.fill("");
      await richEditor.click();
      await page.keyboard.press("Tab");
      assert.equal(await page.locator("#coding-editor").inputValue(),"    ","CodeMirror Tab inserts four spaces on C-001");
      await page.keyboard.press("Shift+Tab");
      assert.equal(await page.locator("#coding-editor").inputValue(),"","Shift+Tab removes the four-space indentation");
      await richEditor.click();
      await page.keyboard.type("pri",{delay:55});
      await page.waitForTimeout(500);
      assert.equal(await page.locator(".cm-tooltip-autocomplete").isVisible(),false,"OFF suppresses suggestion popup");
      await autoToggle.check();
      assert.equal(await page.locator("#coding-autocomplete-status").innerText(),"켜짐");
      await richEditor.fill("");
      await richEditor.click();
      await page.keyboard.type("pri",{delay:55});
      const completionPopup=page.locator(".cm-tooltip-autocomplete");
      await completionPopup.waitFor({state:"visible",timeout:10000});
      assert.match(await completionPopup.innerText(),/printf/,"ON offers C function completion");
      await autoToggle.uncheck();
      await completionPopup.waitFor({state:"hidden",timeout:4000});
      await richEditor.fill("");
      await richEditor.click();
      await page.keyboard.type("pri",{delay:55});
      await page.keyboard.press("Control+Space");
      await page.waitForTimeout(400);
      assert.equal(await completionPopup.isVisible(),false,"OFF also disables manual completion shortcut");

      await autoToggle.check();
      await page.reload({waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>!document.querySelector("#coding-autocomplete-toggle").disabled,{timeout:20000});
      assert.equal(await autoToggle.isChecked(),true,"ON setting saved after reload");
      await page.locator("#coding-show-list").click();
    await page.locator(".qb-categories [data-category=java]").click();
    await page.locator(".qb-list li button").first().click();
      assert.equal(await autoToggle.isChecked(),true,"setting follows language switch");
      await richEditor.fill("");
      await richEditor.click();
      await page.keyboard.type("Sys",{delay:55});
      await completionPopup.waitFor({state:"visible",timeout:10000});
      assert.match(await completionPopup.innerText(),/System.out.println/,"Java-specific completions offered");
      await autoToggle.uncheck();
      await page.reload({waitUntil:"domcontentloaded"});
      await page.waitForFunction(()=>!document.querySelector("#coding-autocomplete-toggle").disabled,{timeout:20000});
      assert.equal(await autoToggle.isChecked(),false,"OFF setting persisted");
      await page.goto("http://127.0.0.1:8765/coding.html?id=PY-041");
      await page.locator("#coding-title").filter({hasText:"1부터 N까지의 합"}).waitFor({timeout:15000});
      // CodeMirror progressively hides the original textarea when CDN modules load.
      const draftEditor=page.locator("#coding-editor-host .cm-content");
      await page.waitForFunction(()=>document.querySelector(".cm-content")||document.querySelector(".coding-notice")?.textContent.includes("기본 입력창"),null,{timeout:30000});
      if(await draftEditor.isVisible()) await draftEditor.fill("print('연습')");
      else await page.locator("#coding-editor").fill("print('연습')");
      await page.waitForFunction(()=>document.querySelector("#coding-editor")?.value==="print('연습')");
      await page.reload({waitUntil:"domcontentloaded"});
      await page.locator("#coding-title").filter({hasText:"1부터 N까지의 합"}).waitFor({timeout:15000});
      await page.waitForFunction(()=>document.querySelector("#coding-editor")?.value==="");
      assert.equal(await page.locator("#coding-editor").inputValue(),"","unsubmitted Python draft must not survive reload");
      await page.route("**/help.html**",route=>route.fulfill({status:200,contentType:"text/html",body:"<html><body>신고 양식으로 이동</body></html>"}));
      assert.equal(await page.locator("#coding-report-button").isVisible(),true,"Report action is always visible");
      await Promise.all([
        page.waitForURL(/\/help\.html/, {timeout:12000}),
        page.locator("#coding-report-button").click()
      ]);
      const report=new URL(page.url());
      assert.equal(report.searchParams.get("source"),"coding");
      assert.equal(report.searchParams.get("id"),"PY-041");
      assert.deepEqual([...report.searchParams.keys()],["source","id"],"Help Desk report URL stays minimal");
    }
    await context.close();
  }
  // Regression: no Linux exercise should expose its command in a visible terminal example.
  const maskContext=await browser.newContext({viewport:{width:390,height:820}});
  await approvedStudent(maskContext);
  const maskedPage=await maskContext.newPage();
  maskedPage.on("pageerror",e=>failures.push("mask-test: "+e.message));
  for(const id of ["LINUX-003","LINUX-004","LINUX-042"]){
    await maskedPage.goto("http://127.0.0.1:8765/coding.html?id="+id,{waitUntil:"domcontentloaded"});
    await maskedPage.locator("#coding-id").filter({hasText:id}).waitFor({timeout:15000});
    const before=await maskedPage.locator("#coding-input").innerText();
    const after=await maskedPage.locator("#coding-output").innerText();
    assert.ok(before.includes("[명령어 입력]"),id+" must have a starting command input marker");
    assert.ok(after.includes("[명령어 입력]"),id+" must have an expected-output command input marker");
    assert.ok(!/^student@ubuntu:[^\n$]*\$\s*(?:pwd|ls|ps\s+-ef)/m.test(after),id+" expected output must not show the solution");
    assert.ok(await maskedPage.locator("#coding-answer").isHidden(),id+" answer panel hidden before click");
    assert.ok((await maskedPage.locator("#coding-output .ubuntu-command-placeholder").count())>=1,id+" visibly highlights the input position");
  }
  await maskedPage.goto("http://127.0.0.1:8765/coding.html?id=LINUX-003",{waitUntil:"domcontentloaded"});
  await maskedPage.locator("#coding-id").filter({hasText:"LINUX-003"}).waitFor({timeout:15000});
  await maskedPage.locator("#coding-answer-button").click();
  assert.ok(await maskedPage.locator("#coding-answer").isVisible(),"student can reveal the solution on demand");
  assert.match(await maskedPage.locator("#coding-code").innerText(),/^pwd$/,"revealed answer is intact");
  await maskContext.close();
  // Actual rendered answers and hints use the revised lazy-loaded question data.
  const cleanContext=await browser.newContext({viewport:{width:390,height:820}});
  await approvedStudent(cleanContext);
  const cleanPage=await cleanContext.newPage();
  cleanPage.on("pageerror",e=>failures.push("beginner-guidance: "+e.message));
  for(const [id,hintPattern,answerPattern,forbidden] of [
    ["JAVA-015",/3\.0/,/System\.out\.printf\("%.2f%n", avg\)/,/Locale|import java\.util\.\*/],
    ["JAVA-057",/실수형/,/System\.out\.printf\("%.2f%n", avg\)/,/Locale|배열 크기 :/],
    ["C-022",/조건/,/if \(a > b\)/,/\?[^\n]*:/],
    ["PY-052",/약수 후보/,/while divisor \* divisor <= n:/,/입력·출력 형식을 확인하고/]
  ]){
    await cleanPage.goto("http://127.0.0.1:8765/coding.html?id="+id,{waitUntil:"domcontentloaded"});
    await cleanPage.locator("#coding-id").filter({hasText:id}).waitFor({timeout:15000});
    assert.ok(await cleanPage.locator("#coding-answer").isHidden(),id+" answer starts hidden");
    await cleanPage.locator("#coding-hint-button").click();
    assert.match(await cleanPage.locator("#coding-hint-text").innerText(),hintPattern,id+" hint");
    await cleanPage.locator("#coding-answer-button").click();
    const answer=await cleanPage.locator("#coding-code").innerText();
    assert.match(answer,answerPattern,id+" answer");
    assert.doesNotMatch(answer,forbidden,id+" removed pattern");
  }
  await cleanContext.close();
  assert.deepEqual(failures,[],"no JavaScript runtime errors in learning UI");
  console.log("PASS: learning/practical navigation parity at 360/390/430/768/1280, sharing, reporting, layout and saved drafts");
}finally{await browser.close();}
