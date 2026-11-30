import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
import {approvedStudent} from './fixtures/approved-student.mjs';
import {sqlProblems} from '../data/coding-sql-foundations.js';

const base=process.env.QA_ORIGIN||'http://127.0.0.1:8765';
const screenshots=process.env.QA_GRID_SCREENSHOTS||'ui-screenshots/sql-grid';
fs.mkdirSync(screenshots,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const styles=page=>page.evaluate(()=>Object.fromEntries(['#coding-title','#coding-statement','#sql-run','#sql-judge','.coding-io>div','#coding-input-label'].map(s=>{const c=getComputedStyle(document.querySelector(s));return [s,Object.fromEntries(['fontFamily','fontSize','fontWeight','lineHeight','color','backgroundColor','borderRadius','padding','gap'].map(k=>[k,c[k]]))]})));
const contained=page=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2&&[...document.querySelectorAll('.sql-grid-scroll')].filter(e=>e.getBoundingClientRect().width>0).every(e=>e.getBoundingClientRect().right<=document.documentElement.clientWidth+1));
async function open(page,id){
 await page.goto(base+'/coding.html?id='+id,{waitUntil:'domcontentloaded'});
 await page.locator('#coding-id').filter({hasText:id}).waitFor({timeout:20000});
 await page.locator('#coding-sql-input table').first().waitFor({timeout:20000});
 assert.ok(await contained(page),id+' viewport overflow');
}
async function grade(page,code,status){
 await page.waitForFunction(()=>!document.querySelector('#sql-run').disabled);
 if(await page.locator('.cm-content').isVisible())await page.locator('.cm-content').fill(code);
 else await page.locator('#coding-editor').fill(code);
 await page.waitForFunction(text=>document.querySelector('#coding-editor').value.trim()===text.trim(),code);
 await page.locator('#sql-run').click();
 await page.waitForFunction(()=>!!document.querySelector('#sql-status').dataset.result,null,{timeout:40000});
 assert.equal(await page.locator('#sql-status').getAttribute('data-result'),status,await page.locator('#sql-judge').innerText());
 await page.waitForFunction(()=>document.querySelector('#sql-save-status').textContent.includes('서버에 저장되었습니다.'),null,{timeout:15000});
 const first=page.locator('#sql-results > details').first();
 if(!await first.getAttribute('open')&&!(await first.evaluate(n=>n.open)))await first.locator(':scope > summary').click();
 assert.ok(await contained(page),'judge overflow');
 return first;
}
try{
 for(const width of [360,390,768,1280,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900}});await approvedStudent(ctx);
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await open(page,'SQL-002');
  const input=page.locator('#coding-sql-input'),output=page.locator('#coding-sql-output');
  assert.equal(await input.locator('thead th').count(),6);
  assert.equal(await input.locator('tbody tr').count(),7);
  assert.equal(await output.locator('thead th').count(),2);
  assert.equal(await output.locator('tbody tr').count(),7);
  assert.ok(await input.locator('.sql-cell-null').count()>0);
  assert.equal(await page.locator('#coding-input').isHidden(),true);
  const layout=await page.locator('.coding-io').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').map(parseFloat));
  if(width>=1024){assert.equal(layout.length,2);assert.ok(layout[0]>layout[1]*1.9);}
  else assert.equal(layout.length,1);
  await input.locator('details summary').click();assert.match(await input.locator('details pre').innerText(),/CREATE TABLE student/);await input.locator('details summary').click();
  const metrics=await styles(page),baseline=screenshots+'/baseline-'+width+'.json';
  fs.writeFileSync(screenshots+'/target-'+width+'.json',JSON.stringify(metrics));
  if(fs.existsSync(baseline))assert.deepEqual(metrics,JSON.parse(fs.readFileSync(baseline,'utf8')),'shared styling changed');
  await page.locator('.coding-io').scrollIntoViewIfNeeded();await page.screenshot({path:screenshots+'/target-'+width+'.png',fullPage:true});
  if(width<=390){
   const scroll=input.locator('.sql-grid-scroll').first();
   const info=await scroll.evaluate(e=>({w:e.clientWidth,scroll:e.scrollWidth}));
   assert.ok(info.scroll>info.w,'wide table should scroll internally');
   await scroll.focus();await page.keyboard.press('End');assert.equal(await scroll.evaluate(e=>e===document.activeElement),true);
   await scroll.evaluate(e=>e.scrollLeft=e.scrollWidth);assert.ok(await scroll.evaluate(e=>e.scrollLeft>0));
  }
  if(width===390||width===1280){
   if(width===390){
    // Use the real module in Chromium and inspect every fixture's actual DOM, without opening 100 tabs.
    const audit=await page.evaluate(async()=>{
     const {sqlProblems}=await import('/data/coding-sql-foundations.js');
     const {renderSQLProblem,renderSQLCase}=await import('/js/sql-grid-view.mjs');
     const issues=[];let fixtures=0;
     for(const q of sqlProblems){
      const a=document.createElement('div'),b=document.createElement('div');renderSQLProblem(q,a,b);
      const t=q.tests[0];
      if(a.querySelectorAll('table').length!==q.tables.length||b.querySelectorAll('table').length!==(q.kind==='SELECT'?1:q.tables.length)||a.querySelectorAll('caption').length!==q.tables.length)issues.push(q.id+' problem');
      for(const t of q.tests){
       const c=document.createElement('div');renderSQLCase(c,q,t,t.expected);fixtures++;
       const groups=c.querySelectorAll('.sql-grid-case-group');
       if(groups.length!==3)issues.push(q.id+' missing case group');
       else{
        for(const [i,rows] of [q.tables.map(n=>t.values[n]),q.kind==='SELECT'?[t.expected.result.rows]:q.tables.map(n=>t.expected.state[n]),q.kind==='SELECT'?[t.expected.result.rows]:q.tables.map(n=>t.expected.state[n])].entries()){
         const tables=groups[i].querySelectorAll('table');
         if(tables.length!==rows.length)issues.push(q.id+' table count');
         rows.forEach((r,j)=>{if(tables[j].querySelectorAll('tbody tr:not(:has(.sql-grid-empty))').length!==r.length)issues.push(q.id+' row count');});
        }
       }
      }
     }
     return {questions:sqlProblems.length,fixtures,issues};
    });
    assert.deepEqual(audit,{questions:100,fixtures:300,issues:[]});
    console.log('PASS Chromium DOM audit: 100 problems / 300 fixtures');
    const empty=await grade(page,'SELECT name, score FROM student WHERE 0','incorrect');
    assert.equal(await empty.locator('.sql-grid-case-group').last().locator('.sql-grid-empty').count(),1);
    const syntax=await grade(page,'SELECT * FROM','syntax');assert.equal(await syntax.locator('.sql-grid-empty-message').count(),1);
   }
   for(const [id,kind] of [['SQL-031',null],['SQL-041','added'],['SQL-061','updated'],['SQL-081','deleted']]){
    await open(page,id);
    assert.equal(await page.locator('.coding-io').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),1);
    if(!kind)assert.equal(await input.locator('table').count(),2);
    else {
     const scope=kind==='deleted'?input:output;
     assert.ok(await scope.locator('tbody tr[data-change='+kind+']').count()>0,id);
     if(kind==='updated')assert.ok(await output.locator('td[data-change=updated]').count()>0);
     const result=await grade(page,sqlProblems.find(q=>q.id===id).code,'correct');
     const scopeResult=result.locator('.sql-grid-case-group').nth(kind==='deleted'?0:2);
     assert.ok(await scopeResult.locator('tbody tr[data-change='+kind+']').count()>0,id+' judge change');
     await result.scrollIntoViewIfNeeded();await page.screenshot({path:screenshots+'/judge-'+id+'-'+width+'.png',fullPage:true});
    }
    await page.locator('.coding-io').scrollIntoViewIfNeeded();await page.screenshot({path:screenshots+'/'+id+'-'+width+'.png',fullPage:true});
   }
  }
  if(width===390){
   for(const id of ['JAVA-001','C-001','PY-001','LINUX-001']){
    await page.goto(base+'/coding.html?id='+id,{waitUntil:'domcontentloaded'});
    await page.locator('#coding-id').filter({hasText:id}).waitFor({timeout:20000});
    assert.equal(await page.locator('#coding-input').isVisible(),true,id);
    assert.equal(await page.locator('#coding-output').isVisible(),true,id);
    assert.equal(await page.locator('#coding-sql-input').isHidden(),true,id);
    assert.equal(await page.locator('#coding-sql-output').isHidden(),true,id);
    assert.ok(await contained(page),id);
   }
  }
  assert.deepEqual(errors,[]);
  await ctx.close();console.log('PASS SQL grid viewport',width);
 }
}finally{await browser.close();}
