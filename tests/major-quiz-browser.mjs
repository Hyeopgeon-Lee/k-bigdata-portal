import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import {springQuestions} from '../data/spring-quiz.js';
assert.equal(springQuestions.length,41);
assert.equal(new Set(springQuestions.map(q=>q.id)).size,41);
assert.deepEqual([0,1,2,3].map(i=>springQuestions.filter(q=>q.correct_index===i).length),[10,11,11,9]);
assert.deepEqual(springQuestions.slice(32).map(q=>q.id),Array.from({length:9},(_,i)=>'SPRING-'+String(i+34).padStart(3,'0')));
assert.ok(!springQuestions.some(q=>q.id==='SPRING-033'));
assert.equal(new Set(springQuestions.map(q=>q.stem)).size,41);
for(const q of springQuestions){
 assert.deepEqual(Object.keys(q).sort(),['correct_index','id','options','stem','week']);
 assert.equal(q.options.length,4);
 assert.equal(new Set(q.options).size,4);
 assert.ok(q.stem&&Number.isInteger(q.week));
}
import {mkdirSync,writeFileSync} from 'node:fs';
const base=process.env.PORTAL_BASE_URL||'http://127.0.0.1:8765';
const screenshotDir=process.env.QA_SCREENSHOT_DIR;
if(screenshotDir)mkdirSync(screenshotDir,{recursive:true});
const fixture=Array.from({length:12},(_,i)=>({id:"QA-"+(i+1),examType:"industrial",year:2025,round:1,roundLabel:"1회",number:i+1,subject:"정보시스템 기반 기술",question:"정보처리 필기 비교 화면의 검증용 문제 "+(i+1),options:["선택지 1","선택지 2","선택지 3","선택지 4"],answer:2,sourceType:"provided",sourceVerified:true,answerVerified:true,visuals:[],hint:"검증용",explanation:"검증용"}));
const styleKeys=['display','fontFamily','fontSize','fontWeight','lineHeight','color','backgroundColor','borderTopColor','borderTopWidth','borderTopLeftRadius','paddingTop','paddingLeft','minHeight','columnGap'];
const metrics=[];
async function snapshot(page,selectors){
 return page.evaluate(({selectors,keys})=>Object.fromEntries(selectors.map(sel=>{const el=document.querySelector(sel);if(!el)throw Error("Missing "+sel);const css=getComputedStyle(el),r=el.getBoundingClientRect();return [sel,{style:Object.fromEntries(keys.map(k=>[k,css[k]])),width:r.width,height:r.height}]})),{selectors,keys:styleKeys});
}
function parity(a,b,selectors){
 for(const sel of selectors){
  assert.deepEqual(a[sel].style,b[sel].style,"computed style "+sel);
  // Text lengths can change heights but the common card/control columns must match.
  if(sel!=='.written-common-nav .button'&&!sel.includes('quiz-title')&&!sel.includes('quiz-badge'))assert.ok(Math.abs(a[sel].width-b[sel].width)<=2,"width parity "+sel+" "+a[sel].width+"/"+b[sel].width);
 }
}
const listSelectors=['.written-common-nav','.written-common-nav .button','.question-browser','.qb-controls','.qb-search input','.qb-additional-filter select','.qb-list','.qb-list li button'];
const detailSelectors=['.bank-solve','.quiz-navigation','.quiz-nav-list','.quiz-nav-jump','.quiz-heading','.quiz-title','.quiz-badge','.quiz-actions','.quiz-action--share','.quiz-answer','.written-choice','.written-choice-num'];
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const noOverflow=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
try{
 for(const width of [360,390,768,1280,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  await approvedStudent(context,{academic_year:2});
  await context.route(/\/js\/written-exam-data\.mjs(?:\?|$)/,route=>route.fulfill({contentType:"application/javascript",body:'const qs='+JSON.stringify(fixture)+';export async function loadWrittenExamQuestions(){return qs;}export async function loadWrittenDetails(type,ids){return qs.filter(q=>ids.includes(q.id));}'}));
  const ref=await context.newPage();
  await ref.goto(base+'/industrial-written.html');
  await ref.locator('.qb-list li button').first().waitFor({state:'visible'});
  const refList=await snapshot(ref,listSelectors);
  if(screenshotDir)await ref.screenshot({path:screenshotDir+'/written-list-'+width+'.png',fullPage:true});
  await ref.locator('.qb-list li button').first().click();
  await ref.locator('.written-choice').first().waitFor({state:'visible'});
  const refDetail=await snapshot(ref,detailSelectors);
  if(screenshotDir)await ref.screenshot({path:screenshotDir+'/written-detail-'+width+'.png',fullPage:true});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base+'/major-quiz.html');
  await page.locator('.qb-list li button').first().waitFor({state:'visible'});
  assert.equal(await page.locator('#major-subjects').count(),0);
  assert.equal(new URL(page.url()).hash,'');
  assert.equal(await page.locator('.qb-list header [role=status]').textContent(),'101문제');
  const subjectFilter=page.locator('#qb-additional-select');
  assert.deepEqual(await subjectFilter.locator('option').allTextContents(),['전체 과목','스프링','빅데이터 처리 기술']);
  assert.equal(await subjectFilter.inputValue(),'');
  await subjectFilter.selectOption('bigdata');
  assert.equal(await page.locator('.qb-list header [role=status]').textContent(),'60문제');
  await subjectFilter.selectOption('spring');
  assert.equal(new URL(page.url()).hash,'#spring');
  const tabs=page.locator('#spring-quiz-nav [data-view]');
  assert.deepEqual(await tabs.allTextContents(),['전체 문제','오답노트','학습현황']);
  const tabRects=await tabs.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {top:r.top,width:r.width,height:r.height};}));
  assert.ok(tabRects.every(r=>r.top===tabRects[0].top&&Math.abs(r.width-tabRects[0].width)<=1&&r.height>=44),'three equal-width tabs on one row at '+width);
  assert.equal(await page.locator('#spring-quiz-nav [data-view=random],#spring-quiz-nav [data-view=mock-lobby]').count(),0);
  assert.equal(await page.locator('.qb-list li button').count(),10);
  assert.equal(await page.locator('.qb-list header [role=status]').textContent(),'41문제');
  assert.ok(!/주차/.test(await page.locator('.qb-list').innerText()),'question list must omit week labels');
  assert.ok(await noOverflow(page),'list overflow '+width);
  const springList=await snapshot(page,listSelectors);parity(refList,springList,listSelectors);
  if(screenshotDir)await page.screenshot({path:screenshotDir+'/spring-list-'+width+'.png',fullPage:true});
  const search=page.locator('.qb-search input');
  await search.fill('SPRING-042');
  assert.equal(await page.locator('.qb-list li button').count(),1);
  await search.fill('검색결과없음검증');
  assert.equal(await page.locator('.qb-empty').isVisible(),true);
  await search.fill('');
  assert.equal(await page.locator('.qb-categories').isVisible(),false);
  assert.equal(await page.locator('.qb-categories button').count(),0);
  assert.equal(await page.locator('.qb-progress-filter').isVisible(),true);
  assert.equal(await page.locator('.qb-list header [role=status]').textContent(),'41문제');
  if(width===1280){
   await page.evaluate(()=>history.replaceState({...history.state,questionBrowser:{...history.state.questionBrowser,selected:"06"}},""));
   await page.reload();
   await page.locator('.qb-list li button').first().waitFor({state:'visible'});
   assert.equal(await page.locator('.qb-list header [role=status]').textContent(),'41문제');
   assert.equal(await page.locator('.qb-categories').isVisible(),false);
  }
  if(width>=801){await page.locator('.study-page-nav [data-page="4"]').last().click();assert.equal(await page.locator('.qb-list li button').count(),1);await page.locator('.study-page-nav [data-page="0"]').first().click();}
  else {await page.locator('.qb-mobile-nav button').last().click();assert.equal(await page.locator('.qb-list li button').first().getAttribute('data-id'),springQuestions[10].id);await page.locator('.qb-mobile-nav button').first().click();}
  await page.locator('.qb-list li button').first().click();
  await page.locator('.written-choice').first().waitFor({state:'visible'});
  const springDetail=await snapshot(page,detailSelectors);parity(refDetail,springDetail,detailSelectors);
  metrics.push({width,reference:{list:refList,detail:refDetail},spring:{list:springList,detail:springDetail}});
  if(screenshotDir)await page.screenshot({path:screenshotDir+'/spring-detail-'+width+'.png',fullPage:true});
  await page.locator('.quiz-nav-jump').click();
  assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('written-choice')),true);
  assert.equal(await page.locator('.written-choice[aria-pressed=true]').count(),0);
  // Every registered question is reachable in sequence without leaking any answer or explanatory content.
  for(let i=0;i<41;i++){
   assert.equal(await page.locator('.solve-question').textContent(),springQuestions[i].stem);
   assert.deepEqual(await page.locator('.quiz-badges .quiz-badge').allTextContents(),['전공퀴즈','스프링']);
   const reportUrl=new URL(await page.locator('.quiz-action--report').getAttribute('href'));
   assert.equal(reportUrl.pathname,'/help.html');
   assert.equal(reportUrl.searchParams.get('source'),'major-quiz');
   assert.equal(reportUrl.searchParams.get('id'),springQuestions[i].id);
   assert.deepEqual(await page.locator('.written-choice span:last-child').allTextContents(),springQuestions[i].options);
   assert.equal(await page.locator('.written-choice').count(),4);
   assert.equal(await page.locator('.written-choice.is-answer,#result-heading').count(),0);
   assert.equal(await page.locator('#submit-answer').isDisabled(),true);
   assert.ok(!/힌트|해설/.test(await page.locator('.bank-solve').innerText()));
   assert.ok(await noOverflow(page),'detail overflow '+width+' / '+i);
   if(i<40)await page.locator('[data-action=next]').click();
  }
  await page.locator('[data-action=next]').click();
  await page.locator('.qb-list li button').first().waitFor({state:'visible'});
  await page.locator('.qb-list li button').first().click();
  // A choice is never graded until confirmed or the user navigates to another question.
  await page.locator('.written-choice').nth(springQuestions[0].correct_index).click();
  assert.equal(await page.locator('#result-heading').count(),0);
  await page.locator('#submit-answer').click();
  assert.match(await page.locator('.quiz-feedback').innerText(),/정답입니다/);
  assert.equal(await page.locator('.written-choice.is-answer').count(),1);
  assert.ok(await page.locator('.answer-pair pre').evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth+1&&getComputedStyle(el).whiteSpace==='pre-wrap')),'answer text must wrap at '+width);
  if(screenshotDir)await page.screenshot({path:screenshotDir+'/spring-result-'+width+'.png',fullPage:true});
  await page.locator('[data-action=next]').click();
  await page.locator('.written-choice').nth((springQuestions[1].correct_index+1)%4).click();
  await page.locator('#submit-answer').click();
  assert.match(await page.locator('.quiz-feedback').innerText(),/오답입니다/);
  assert.equal(await page.locator('.written-choice.is-mismatch').count(),1);
  if(width===1280){
   await page.goBack();await page.locator('.qb-list li button').first().waitFor({state:'visible'});
   await page.goForward();await page.locator('.bank-solve').waitFor({state:'visible'});
   assert.equal(await page.locator('.solve-question').textContent(),springQuestions[1].stem);
  }
  await page.locator('#spring-quiz-nav [data-view=progress]').click();
  assert.equal(await page.locator('.written-kpis article strong').first().textContent(),'2 / 41');
  assert.ok(!/주차/.test(await page.locator('#bank-content').innerText()));
  await page.locator('#spring-quiz-nav [data-view=wrong]').click();
  assert.equal(await page.locator('.bank-card h2').textContent(),springQuestions[1].stem);
  assert.equal(await page.locator('.bank-card .bank-badges').innerText(),'스프링 · 2번');
  await page.locator('[data-action=review-wrong]').click();
  await page.locator('.written-choice').nth(springQuestions[1].correct_index).click();
  await page.locator('#submit-answer').click();
  assert.match(await page.locator('.quiz-feedback').innerText(),/정답입니다/);
  await page.locator('#spring-quiz-nav [data-view=wrong]').click();
  assert.match(await page.locator('#bank-content').innerText(),/오답 문제가 없습니다/);
  // Retain the list's existing quick random exercise action, not a separate settings tab.
  await page.locator('#spring-quiz-nav [data-view=bank]').click();
  await page.locator('.qb-random').click();
  assert.match(await page.locator('.quiz-counter').innerText(),/1 \/ 10/);
  const seen=new Set();
  for(let i=0;i<10;i++){seen.add(await page.locator('.solve-question').textContent());if(i<9)await page.locator('[data-action=next]').click();}
  assert.equal(seen.size,10);
  // Click the actual issue-report action in an isolated authenticated page.
  const reportPage=await context.newPage();
  reportPage.on('pageerror',error=>errors.push(error.message));
  await reportPage.goto(base+'/major-quiz.html?id='+springQuestions[1].id+'#spring');
  await reportPage.locator('.quiz-action--report').click();
  await reportPage.locator('[data-help-panel=new]').waitFor({state:'visible'});
  assert.equal(await reportPage.locator('[data-help-tab=new]').getAttribute('aria-selected'),'true');
  assert.equal(await reportPage.locator('[data-help-panel=my]').isVisible(),false);
  const form=reportPage.locator('#help-create-form');
  assert.equal(await form.locator('[name=category]').inputValue(),'학습문제 오류 신고');
  assert.equal(await form.locator('[name=location]').inputValue(),'온라인 포털');
  assert.equal(await form.locator('[name=title]').inputValue(),'[전공퀴즈 스프링 오류] '+springQuestions[1].id);
  const content=await form.locator('[name=content]').inputValue();
  assert.ok(content.includes('문제 ID: '+springQuestions[1].id)&&content.includes(base+'/major-quiz.html?id='+springQuestions[1].id+'#spring')&&content.endsWith('오류 내용:\n'));
  assert.ok(await noOverflow(reportPage),'report form overflow '+width);
  if(screenshotDir)await reportPage.screenshot({path:screenshotDir+'/spring-report-'+width+'.png',fullPage:true});
  if(width===390){
   await reportPage.goto(base+'/help.html');
   await reportPage.locator('#help-body').waitFor({state:'visible'});
   assert.equal(await reportPage.locator('[data-help-tab=my]').getAttribute('aria-selected'),'true');
   await reportPage.goto(base+'/help.html?source=coding&id=JAVA-001');
   await reportPage.locator('[data-help-panel=new]').waitFor({state:'visible'});
   assert.equal(await reportPage.locator('[name=title]').inputValue(),'[기초학습 오류] JAVA-001');
   await reportPage.goto(base+'/help.html?source=major-quiz&id=invalid%2Fpath');
   await reportPage.locator('#help-body').waitFor({state:'visible'});
   assert.equal(await reportPage.locator('[data-help-tab=my]').getAttribute('aria-selected'),'true');
  }
  await reportPage.close();
  await page.locator('#spring-quiz-nav [data-view=progress]').click();
  page.once('dialog',dialog=>dialog.accept());await page.locator('[data-action=reset]').click();
  await page.locator('#spring-quiz-nav [data-view=progress]').click();
  assert.equal(await page.locator('.written-kpis article strong').first().textContent(),'2 / 41');
  await page.reload();await page.locator('#spring-quiz-nav [data-view=progress]').click();
  assert.equal(await page.locator('.written-kpis article strong').first().textContent(),'2 / 41');
  assert.deepEqual(errors,[]);
  await context.close();
 }
}finally{await browser.close();if(screenshotDir)writeFileSync(screenshotDir+'/computed-parity.json',JSON.stringify(metrics,null,2));}
console.log('PASS: same written list and detail computed styles, 41 questions, pagination, filters, three tabs, navigation, grading, quick random, wrong review, progress, no per-question week labels, prefilled error report form, no hints/solutions at five widths.');
