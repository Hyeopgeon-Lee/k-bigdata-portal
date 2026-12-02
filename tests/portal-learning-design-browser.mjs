import { chromium } from 'playwright';
import { approvedStudent } from './fixtures/approved-student.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const contract=JSON.parse(readFileSync(new URL('./fixtures/portal-learning-design-contract.json',import.meta.url)));
const phase=process.argv[2]||'pre',dir=process.env.DESIGN_EVIDENCE_DIR||'ui-screenshots/portal-learning-design';
const base=process.env.PORTAL_BASE_URL||'http://127.0.0.1:8765';
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
const cases={
 'industrial-written': ['IND-W-2025-R1-Q001','[data-action=next]'],
 'engineer-written': ['ENG-W-2025-R1-Q001','[data-action=next]'],
 practical:['R-SQL-0015','[data-action=next]'],
 coding:['C-006','#coding-next-button'],
 ncp:['NCP-R007','#ncp-next'],
 'major-quiz':['SPRING-001','[data-action=next]'],
 interview:['','[data-action=next]']
};
const written=type=>Array.from({length:3},(_,i)=>({id:(type==='industrial'?'IND':'ENG')+'-W-2025-R1-Q00'+(i+1),examType:type,year:2025,round:1,roundLabel:'1회',number:i+1,sourceType:'provided',sourceVerified:true,answerVerified:true,visuals:[],subject:type==='industrial'?'정보시스템 기반 기술':'소프트웨어 설계',question:(i+1)+'번 화면 검증용 예시 문항 — 소프트웨어 설계의 기본 원칙에 관한 설명으로 적절한 것은?',options:['선택지 가','선택지 나','선택지 다','선택지 라'],answer:1,hint:'예시 힌트',explanation:'화면 검증용 예시 해설'}));
const result={contract_version:contract.version,phase,git_sha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),worktree_dirty:!!execFileSync('git',['status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim(),browser:'Chromium '+browser.version(),captured_at:new Date().toISOString(),zoom:100,device_pixel_ratio:1,screens:[]};
const widths=process.env.WIDTHS?process.env.WIDTHS.split(',').map(Number):contract.widths;
const tasks=Object.keys(cases).flatMap(service=>widths.map(width=>({service,width})));
const run=async({service,width})=>{
 const ctx=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']});
 await approvedStudent(ctx,{academic_year:2});
 await ctx.route(/https:\/\/(?!esm\.sh\/@supabase\/supabase-js@)/,r=>r.abort());
 await ctx.route('**/js/written-exam-data.mjs?v=*',r=>r.fulfill({contentType:'application/javascript',body:'export const loadWrittenExamQuestions=async(type)=>type==="engineer"?'+JSON.stringify(written('engineer'))+':'+JSON.stringify(written('industrial'))+';export const loadWrittenDetails=async(type)=>type==="engineer"?'+JSON.stringify(written('engineer'))+':'+JSON.stringify(written('industrial'))+';'}));
 await ctx.addInitScript(()=>{
   Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.__qaSharedQuestion=data;}});
   Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});
 });
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const [id,next]=cases[service],url=base+'/'+service+'.html'+(id?'?id='+id:'');
 const interview=service==='interview',screen={page:service,viewport:{width,height:900},state:contract.state,url,screenshot:service+'-'+width+'.png',visual_review:'NOT_TESTED',functional_review:'NOT_TESTED',roles:{},errors};
 try{
   await page.goto(url,{waitUntil:'domcontentloaded'});
   if(interview){await page.waitForFunction(()=>document.querySelector('#interview-stats')?.textContent.includes('150문제'));await page.locator('#random-ten').click({timeout:15000});await page.locator('.interview-bottom [data-action=next]').click();}
   const selectors={'list-return':interview?'.practice-progress [data-action=all]':'.quiz-nav-list',share:interview?'[data-action=share-problem]':'.quiz-action--share',copy:interview?'[data-action=copy-problem-link]':'.quiz-action--copy',report:interview?'.question a[aria-label*="오류 신고"]':'.quiz-action--report',next};
   await page.locator(selectors['list-return']).first().waitFor({state:'visible',timeout:16000});
   await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0)});
   await page.mouse.move(0,0);
   await page.screenshot({path:dir+'/'+screen.screenshot});
   await page.locator(selectors.next).first().scrollIntoViewIfNeeded();
   await page.screenshot({path:dir+'/'+service+'-'+width+'-bottom.png'});
   for(const [role,selector] of Object.entries(selectors)){
     const loc=page.locator(selector).first();
     if(!await loc.isVisible()||!await loc.isEnabled())throw Error(role+' not visible/enabled');
     const measure=()=>loc.evaluate((el,props)=>{const c=getComputedStyle(el);return Object.fromEntries(props.map(k=>[k,c[k]]))},contract.properties);
     await page.mouse.move(0,0);await page.evaluate(()=>document.activeElement?.blur());
     await page.waitForTimeout(100);const states={default:await measure()};
     if(contract.desktop_widths.includes(width)){
       await loc.hover();await page.waitForTimeout(200);if(!await loc.evaluate(el=>el.matches(':hover')))throw Error(role+' not hovered');states.hover=await measure();
       await page.mouse.move(0,0);await page.keyboard.press('Tab');await loc.focus();await page.waitForTimeout(150);
       if(!await loc.evaluate(el=>el.matches(':focus-visible')))throw Error(role+' no keyboard focus visible');
       states['focus-visible']=await measure();
       await page.evaluate(()=>document.activeElement?.blur());
     }
     screen.roles[role]={selector,states};
   }
   screen.overflow=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth);
   // Only local clipboard, navigation and DOM checks; never submit a real report.
   if(phase==='pre'&&process.env.BASELINE!=='1'){
     if(await page.locator('.quiz-heading').count()!==1||await page.locator('.quiz-navigation').count()!==1)throw Error('shared question shell missing');
   }
   const link=await page.locator(selectors.report).first().getAttribute('href');
   if(!link||!link.includes('help.html'))throw Error('report URL missing');
   await page.locator(selectors.share).first().click();
   await page.waitForTimeout(150);
   const shared=await page.evaluate(()=>window.__qaSharedQuestion||null);
   if(!shared?.url?.includes('id=')){
     const fallback=await page.evaluate(()=>navigator.clipboard.readText());
     if(!fallback.includes('id='))throw Error('share did not generate question link');
   }
   if(interview&&process.env.BASELINE!=='1'){
     const summary=page.locator('.question-answer > summary');
     const answer=page.locator('.question-answer');
     if(await answer.getAttribute('open')!==null)throw Error('answer exposed before student action');
     await page.locator('.quiz-nav-jump').click();
     if(!await summary.evaluate(el=>document.activeElement===el)||await answer.getAttribute('open')!==null)throw Error('answer jump revealed answer or did not focus summary');
     await summary.click();
     if(await answer.getAttribute('open')===null)throw Error('answer not expanded');
     await summary.click();
     if(await answer.getAttribute('open')!==null)throw Error('answer not collapsed');
   }
   await page.locator(selectors.copy).first().click();await page.waitForTimeout(150);
   const clipboard=await page.evaluate(()=>navigator.clipboard.readText());
   if(!clipboard.includes('id='))throw Error('copy did not write question link: '+clipboard);
   const current=async()=>page.locator(interview?'#practice-question-heading':'.quiz-title').first().textContent();
   const before=await current();
   await page.locator(selectors.next).first().click();
   await page.waitForFunction(({selector,before})=>document.querySelector(selector)?.textContent!==before,{selector:interview?'#practice-question-heading':'.quiz-title',before},{timeout:10000});
   await page.locator(selectors['list-return']).first().click();
   await page.locator(selectors['list-return']).first().waitFor({state:'hidden',timeout:10000});
   screen.functional_review=errors.length?'FAIL':'PASS';
 }catch(e){screen.functional_review='FAIL';errors.push(String(e).slice(0,500))}
 finally{result.screens.push(screen);writeFileSync(dir+'/matrix.json',JSON.stringify(result,null,2));console.log(service,width,screen.functional_review,errors.join('; ').slice(0,200));await ctx.close();}
};
// Isolate each tab's actual keyboard/mouse focus when collecting interaction states.
for(const task of tasks)await run(task);
await browser.close();
const mismatches=[];
for(const screen of result.screens){
 const ref=result.screens.find(s=>s.page===contract.reference&&s.viewport.width===screen.viewport.width);
 if(screen.functional_review!=='PASS'||screen.overflow!==false)mismatches.push(screen.page+'/'+screen.viewport.width+' functional/overflow failure');
 for(const role of contract.roles){
   const actual=screen.roles[role]?.states,expected=ref?.roles[role]?.states;
   for(const [state,props] of Object.entries(expected||{})){
     for(const prop of contract.properties)if(actual?.[state]?.[prop]!==props[prop])mismatches.push(screen.page+'/'+screen.viewport.width+'/'+role+'/'+state+'/'+prop+': '+actual?.[state]?.[prop]+' != '+props[prop]);
   }
   for(const [prop,value] of Object.entries(contract.palette[role]))if(actual?.default?.[prop]!==value)mismatches.push(screen.page+'/'+screen.viewport.width+'/'+role+'/'+prop+' palette mismatch');
 }
}
console.log('Design mismatches:',mismatches.length);
if(mismatches.length){console.error(mismatches.join('\n'));process.exitCode=1;}

