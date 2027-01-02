import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {approvedStudent} from '../fixtures/approved-student.mjs';
import {readFileSync,existsSync,statSync,mkdirSync,mkdtempSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
const base='https://portal.example.test',media='https://zjsindkakjfzmjgrkaou.supabase.co',root=resolve('.');
const out=process.env.VIDEO_QA_DIR||mkdtempSync(resolve(tmpdir(),'portal-video-browser-'));mkdirSync(out,{recursive:true});
const file=resolve(out,'synthetic.mp4');
execFileSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-f','lavfi','-i','color=c=steelblue:s=480x270:d=2','-f','lavfi','-i','sine=frequency=440:sample_rate=44100:duration=2','-r','30','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-b:a','64k','-shortest','-movflags','+faststart','-y',file]);
const clip=readFileSync(file),id='IND-P-2099-R1-Q001',synthetic=Array.from({length:20},(_,i)=>({number:i+1,question_kind:i<19?'C':'THEORY',answer_format:'single',hint:'검사용 힌트',parts:[{type:'text',lines:['검사용 가상 문제 '+(i+1),'C']},{type:'code',lines:['int fixture = 3;', 'printf("%d", fixture);']}]}));
const types={'.js':'application/javascript','.mjs':'application/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.jpg':'image/jpeg'};
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--mute-audio']});
let tests=0;const eq=(a,b)=>{assert.deepEqual(a,b);tests++};
const codecPage=await browser.newPage();
const codecs=await codecPage.evaluate(()=>{const v=document.createElement('video');return {h264:v.canPlayType('video/mp4; codecs="avc1.42E01E"'),aac:v.canPlayType('video/mp4; codecs="mp4a.40.2"')};});
await codecPage.close();
assert.ok(codecs.h264&&codecs.aac,'required production H.264/AAC codecs absent; use pinned codec-capable Chrome: '+JSON.stringify(codecs));tests++;

async function fixture(ctx,admin=false,pilot=false){
 await approvedStudent(ctx,(admin||pilot)?{signup_type:'staff'}:{academic_year:2},false,admin||pilot,admin);
 await ctx.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin===base){
   let path=resolve(root,'.'+decodeURIComponent(url.pathname));if(!path.startsWith(root+sep))return route.abort();
   if(existsSync(path)&&statSync(path).isDirectory())path=resolve(path,'index.html');
   if(!existsSync(path))return route.fulfill({status:404,body:''});
   return route.fulfill({path,contentType:types[extname(path)]||'application/octet-stream'});
  }
  if(url.origin===media){
   const headers={'Access-Control-Allow-Origin':base,'Access-Control-Allow-Credentials':'true','Access-Control-Allow-Headers':'Authorization, Content-Type, Range','Access-Control-Allow-Methods':'POST, HEAD, GET, OPTIONS','Access-Control-Expose-Headers':'Content-Range, Content-Length, Accept-Ranges','Cache-Control':'private, no-store','Accept-Ranges':'bytes'};
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
   if(url.pathname==='/functions/v1/practice-video-pilot'&&route.request().method()==='POST'){
    if(!pilot)return route.fulfill({status:403,headers});
    const obj=route.request().postDataJSON();if(obj.id!==id||obj.version!==1||!['mp4','vtt'].includes(obj.kind))return route.fulfill({status:400,headers});
    const body=obj.kind==='mp4'?clip:Buffer.from('WEBVTT\n\n00:00.000 --> 00:01.000\n가상 검증 자막\n');
    return route.fulfill({status:200,headers:{...headers,'Content-Length':String(body.length)},contentType:obj.kind==='mp4'?'video/mp4':'text/vtt',body});
   }
   return route.fulfill({status:404,headers});
  }
  if(url.hostname==='esm.sh')return route.fallback();return route.abort();
 });
 await ctx.addInitScript(({id,synthetic,admin,pilot,clipBytes,captionBytes})=>{
  let client,active=null,submitted=false,adminState='draft',progress=[];
  window.__videoQa={starts:0,cancels:0,submissions:0,adminApprovals:0};
  Object.defineProperty(window,'portalSupabaseClient',{configurable:true,get(){return client;},set(value){client=value;const rpc=value.rpc.bind(value);value.rpc=async(name,args={})=>{
   const ok=data=>({data,error:null});const fail=()=>({data:null,error:{code:'42501'}});
   if(name==='portal_practice_video_capabilities')return ok({enabled:pilot,active_attempt_id:pilot?active:null,expires_at:null});
   if(name==='portal_practice_round_list')return ok([{exam_year:2099,round_number:1,question_count:20,solved_count:0}]);
   if(name==='portal_practice_round_questions')return ok(synthetic);
   if(name==='portal_practice_round_progress')return ok(progress);
   if(name==='portal_practice_video_available')return ok(pilot&&!active&&submitted&&args.p_ids.includes(id)?[id]:[]);
   if(name==='portal_practice_video_access')return ok(pilot&&!active&&submitted&&args.p_id===id?{id,version:1,size_bytes:clipBytes,caption_bytes:captionBytes,duration_ms:2000}:null);
   if(name==='portal_practice_video_mock_start'){if(!pilot)return ok({enabled:false});if(active)return fail();active=args.p_attempt_id;window.__videoQa.starts++;return ok({enabled:true,expires_at:new Date(Date.now()+150*60000).toISOString()});}
   if(name==='portal_practice_video_mock_cancel'){if(active!==args.p_attempt_id)return ok(false);active=null;window.__videoQa.cancels++;return ok(true);}
   if(name==='portal_practice_round_submit'){
    if(active&&!(args.p_mode==='mock'&&args.p_attempt_id===active))return fail();
    if(pilot&&args.p_mode==='mock'&&args.p_attempt_id!==active)return fail();if(args.p_mode==='mock')active=null;
    submitted=Object.hasOwn(args.p_answers,'1');window.__videoQa.submissions++;
    const items=Object.entries(args.p_answers).map(([num,v])=>({number:Number(num),answer:'fixture',reviewed_answer:'fixture',submitted:v,matches:v==='fixture',explanation:'가상 검증 해설'}));
    progress=items.map(x=>({exam_year:2099,round_number:1,number:x.number,attempts:1,wrong:x.matches?0:1,latest_match:x.matches,latest_at:'2099-01-01'}));
    return ok({items,matched:items.filter(x=>x.matches).length,total:items.length});
   }
   if(name==='portal_practice_video_admin_list')return admin&&pilot?ok([{year:2099,round:1,number:1,version:1,kind:'C',status:adminState,size_bytes:1234,duration_ms:2000,verified_at:'2099-01-01'}]):fail();
   if(name==='portal_practice_video_admin_set'){if(!admin||!pilot)return fail();adminState=args.p_action==='approve'?'approved':'withdrawn';window.__videoQa.adminApprovals++;return ok(true);}
   return rpc(name,args);
  };}});
 },{id,synthetic,admin,pilot,clipBytes:clip.length,captionBytes:Buffer.byteLength('WEBVTT\n\n00:00.000 --> 00:01.000\n가상 검증 자막\n')});
}
try{
 for(const width of [360,390,768,1280,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
  await fixture(ctx,false,true);await ctx.addInitScript(()=>{window.__revoked=[];const revoke=URL.revokeObjectURL.bind(URL);URL.revokeObjectURL=url=>{window.__revoked.push(url);return revoke(url);};});const page=await ctx.newPage();const errors=[],mediaDiagnostics=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().includes('/functions/v1/practice-video-pilot'))mediaDiagnostics.push({status:r.status(),type:r.headers()['content-type'],length:r.headers()['content-length']});});page.on('requestfailed',r=>{if(r.url().includes('/functions/v1/practice-video-pilot'))mediaDiagnostics.push({failure:r.failure()?.errorText});});page.on('dialog',d=>d.accept());
  await page.goto(base+'/practical-rounds.html?id='+id,{waitUntil:'domcontentloaded'});
  await page.locator('#round-answer').waitFor({state:'visible',timeout:15000});
  eq(await page.getByRole('button',{name:'풀이영상 보기'}).count(),0);
  await page.locator('#round-answer').fill('fixture');await page.locator('#submit-answer').click();
  const play=page.getByRole('button',{name:'풀이영상 보기'});await play.waitFor({state:'visible'});
  assert.ok((await play.boundingBox()).height>=44);tests++;
  await play.click();const video=page.locator('.practice-video-player video');
  try{await video.waitFor({state:'visible'});}catch(error){console.error('Synthetic playback diagnostics',JSON.stringify({width,mediaDiagnostics,errors,player:await page.evaluate(()=>({status:document.querySelector('.practice-video-slot [role=status]')?.textContent||'',h264:document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E"'),aac:document.createElement('video').canPlayType('video/mp4; codecs="mp4a.40.2"'),revoked:window.__revoked?.length||0}))}));throw error;}
  await page.waitForFunction(()=>document.querySelector('video')?.readyState>=1,null,{timeout:10000});eq(await video.evaluate(v=>Math.round(v.duration)),2);
  assert.match(await video.getAttribute('src'),/^blob:https:\/\/portal\.example\.test\//);tests++;
  await video.evaluate(v=>v.play());
  try{await page.waitForFunction(()=>document.querySelector('video')?.currentTime>.25,null,{timeout:10000});}catch(error){console.error('Synthetic playback timeline diagnostics',JSON.stringify({width,mediaDiagnostics,errors,player:await page.evaluate(()=>{const v=document.querySelector('video');return v?{time:v.currentTime,paused:v.paused,ready:v.readyState,network:v.networkState,error:v.error?.code,muted:v.muted,ended:v.ended,width:v.videoWidth,height:v.videoHeight,decoded:v.getVideoPlaybackQuality?.().totalVideoFrames}:null})}));throw error;}await video.evaluate(v=>{v.pause();v.currentTime=1.2;});await page.waitForFunction(()=>Math.abs((document.querySelector('video')?.currentTime||0)-1.2)<.15,null,{timeout:10000});eq(await video.evaluate(v=>v.paused),true);eq(await video.locator('track').count(),1);
  await page.getByLabel('재생 속도').selectOption('1.5');eq(await video.evaluate(v=>v.playbackRate),1.5);
  await video.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(out,'private-video-'+width+'.png')});
  eq(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.getByRole('button',{name:'영상 닫기'}).click();eq(await page.locator('.practice-video-player').count(),0);eq(await page.evaluate(()=>window.__revoked.length),2);
  await page.locator('.study-nav [data-round-action=next]').click();eq(await play.count(),0);await page.locator('#round-answer').fill('fixture');await page.locator('#submit-answer').click();await page.locator('#result-heading').waitFor();eq(await play.count(),0);
  await page.locator('#practical-rounds-nav [data-view=mock]').click();
  await page.getByRole('button',{name:'실전 모의고사 시작'}).first().click();await page.locator('#round-timer').waitFor();eq(await play.count(),0);
  await page.getByRole('button',{name:'전체 제출'}).click();await page.locator('.round-review').waitFor();
  await page.locator('.round-review details').first().locator(':scope > summary').click();await play.waitFor({state:'visible'});
  eq(await page.evaluate(()=>window.__videoQa.starts),1);eq(await page.evaluate(()=>window.__videoQa.submissions),3);
  if(width===390){
   await play.click();await page.locator('.practice-video-player video').waitFor({state:'visible'});
   await page.evaluate(()=>{const c=window.portalSupabaseClient,orig=c.rpc.bind(c);window.__logoutQa={revoke:0,signout:0};c.rpc=async(name,args)=>{if(name==='revoke_portal_session'){window.__logoutQa.revoke++;return {error:{message:'fixture revoke failure'}};}return orig(name,args);};c.auth.signOut=async()=>{window.__logoutQa.signout++;return {error:{message:'fixture auth failure'}};};});
   await page.locator('#portal-account-button').click();await page.locator('.portal-account-logout').click();
   await page.getByText('로그아웃 서버 확인에 실패했습니다.',{exact:false}).waitFor({state:'visible'});
   eq(await page.locator('.practice-video-player').count(),0);eq(await page.evaluate(()=>window.__logoutQa),{revoke:1,signout:1});
   eq(await page.evaluate(()=>localStorage.getItem('portal-private-media-session')),null);
   eq(await page.getByRole('button',{name:'로그아웃 다시 확인'}).isVisible(),true);
  }
  eq(errors,[]);await ctx.close();
 }
 for(const isAdmin of [false,true]){
  const ctx=await browser.newContext({viewport:{width:390,height:900}});await fixture(ctx,isAdmin,isAdmin);const page=await ctx.newPage();page.on('dialog',d=>d.accept());
  await page.goto(base+'/admin/practice-video.html',{waitUntil:'domcontentloaded'});
  if(isAdmin){const approve=page.getByRole('button',{name:'게시 승인',exact:true});await approve.waitFor({state:'visible'});await approve.click();await page.getByRole('button',{name:'게시 중단',exact:true}).waitFor({state:'visible'});eq(await page.evaluate(()=>window.__videoQa.adminApprovals),1);}
  else {await page.waitForFunction(()=>document.documentElement.dataset.adminAccess==='denied');eq(await page.locator('#admin-secure').isVisible(),false);}
  await ctx.close();
 }
 for(const staff of [false,true]){
   const ctx=await browser.newContext({viewport:{width:390,height:900}});await fixture(ctx,staff,false);const page=await ctx.newPage();let mediaRequests=0;
   page.on('request',r=>{if(r.url().includes('/functions/v1/practice-video-pilot'))mediaRequests++;});
   await page.goto(base+'/practical-rounds.html?id='+id,{waitUntil:'domcontentloaded'});
   await page.locator('#round-answer').waitFor({state:'visible'});await page.locator('#round-answer').fill('fixture');await page.locator('#submit-answer').click();await page.locator('#result-heading').waitFor();
   eq(await page.getByRole('button',{name:'풀이영상 보기'}).count(),0);eq(mediaRequests,0);eq(await page.evaluate(()=>window.__videoQa.submissions),1);
   await ctx.close();
 }
 console.log('PASS HTTPS synthetic browser player, no spoiler, study/mock, admin guard; 5 widths',tests);
}finally{await browser.close();}
