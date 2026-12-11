import assert from 'node:assert/strict';import {mkdirSync} from 'node:fs';import {chromium} from 'playwright';import {approvedStudent} from './fixtures/approved-student.mjs';
mkdirSync('ui-screenshots/admin',{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const width of [390,768,1440])for(const admin of [false,true]){
 const ctx=await browser.newContext({viewport:{width,height:900}});
 await approvedStudent(ctx,{signup_type:'student',enrollment_status:'enrolled',academic_year:1},false,admin,admin);
 let calls=[];
 await ctx.route('**/rest/v1/rpc/portal_mail_admin',route=>{const req=route.request().postDataJSON();calls.push(req);const body=req.p_action==='list'?{enabled:false,campaigns:[],events:[]}:req.p_action==='preview'?{count:3}:{scheduled:1};return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(body)});});
 const page=await ctx.newPage();await page.goto('http://127.0.0.1:8765/admin/mail.html');await page.waitForFunction(()=>['approved','denied'].includes(document.documentElement.dataset.adminAccess));
 assert.equal(await page.locator('#admin-secure').isVisible(),admin);
 if(admin){await page.getByText('예약 발송 일시정지 · 자동 발송되지 않음').waitFor();await page.locator('[name=subject]').fill('시험 안내');await page.locator('[name=body]').fill('테스트');await page.locator('[name=scheduled_at]').fill('2027-01-05T10:00');await page.locator('#mail-preview').click();await page.getByText('현재 발송 대상 3명').waitFor();assert.equal(calls.at(-1).p_data.groups[0],'grade1');await page.screenshot({path:'ui-screenshots/admin/mail-'+width+'.png',fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),true);}
 else assert.equal(calls.length,0);
 await ctx.close();
}}finally{await browser.close()}
