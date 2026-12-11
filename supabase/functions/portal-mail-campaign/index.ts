import {createClient} from "npm:@supabase/supabase-js@2.49.10";
import {isRichBody,richHtml,richPlain} from "../../../admin/js/mail-format.mjs";
import {withMailQuota} from "../_shared/mail-quota.mjs";
import {renderPortalMail,mailParagraph} from "../_shared/portal-mail.mjs";
const repo="Hyeopgeon-Lee/k-bigdata-portal", workflow=repo+"/.github/workflows/portal-mail-campaign.yml@refs/heads/main", audience="kbigdata-portal-mail-campaign";
function b64url(value:string){
 const normalized=value.replace(/-/g,"+").replace(/_/g,"/");
 const raw=atob(normalized+"=".repeat((4-normalized.length%4)%4));
 return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
export async function githubIdentity(req:Request):Promise<"schedule"|"workflow_dispatch"|"push"|null>{
 const token=req.headers.get("authorization")?.replace(/^Bearer /i,"")||"";
 if(token.length>12000||token.split(".").length!==3)return null;
 const [h,p,s]=token.split(".");
 try{
  const header=JSON.parse(new TextDecoder().decode(b64url(h)));
  const claims=JSON.parse(new TextDecoder().decode(b64url(p)));
  const now=Math.floor(Date.now()/1000);
  if(header.alg!=="RS256"||typeof header.kid!=="string"||!header.kid||
    claims.iss!=="https://token.actions.githubusercontent.com"||
    claims.aud!==audience||
    claims.repository!==repo||String(claims.repository_id)!=="1396624044"||
    claims.ref!=="refs/heads/main"||claims.workflow_ref!==workflow||
    !["schedule","workflow_dispatch","push"].includes(claims.event_name)||
    typeof claims.exp!=="number"||claims.exp<=now||
    typeof claims.nbf!=="number"||claims.nbf>now+30||
    typeof claims.iat!=="number"||claims.iat>now+30)return null;
  const keys=await fetch("https://token.actions.githubusercontent.com/.well-known/jwks",{signal:AbortSignal.timeout(6000)});
  if(!keys.ok)return null;
  const jwks=await keys.json();
  const jwk=jwks.keys?.find((x:any)=>x.kid===header.kid&&x.kty==="RSA"&&x.alg==="RS256");
  if(!jwk)return null;
  const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
  const verified=await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,b64url(s),new TextEncoder().encode(h+"."+p));
  return verified?claims.event_name:null;
 }catch{return null;}
}




const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const key=Deno.env.get("RESEND_API_KEY")||"",sender=Deno.env.get("REPORT_FROM_EMAIL")||"noreply@noreply.k-bigdata.kr";
const json=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
async function query(q:any){const {data,error}=await q;if(error)throw Error(error.message);return data;}
async function enabled(){return (await query(db.from("portal_mail_campaign_settings").select("enabled").eq("id",true).single())).enabled===true;}
async function recipients(c:any){return await query(db.rpc("portal_mail_campaign_recipients",{p_groups:c.groups,p_filter:c.certificate_filter,p_category:c.category,p_graduation_year:c.graduation_year}));}
async function finish(c:any,status:string,note:string){await query(db.from("portal_mail_campaigns").update({status,result_note:note,finished_at:new Date().toISOString()}).eq("id",c.id).eq("status","running"));}
Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"METHOD_NOT_ALLOWED"},405);
 const identity=await githubIdentity(req);if(!identity)return json({error:"UNAUTHORIZED"},401);
 const payload=await req.json().catch(()=>({}));
 if(identity!=="schedule"||payload.dry_run!==false)return json({ok:true,dry_run:true,enabled:await enabled()});
 if(!await enabled()||Deno.env.get("PORTAL_CAMPAIGN_SEND_ENABLED")!=="true")return json({ok:true,paused:true});
 if(!key||!sender)return json({error:"MAIL_CONFIGURATION_MISSING"},503);
 const now=new Date(), cutoff=new Date(now.getTime()-3600000).toISOString();
 await query(db.from("portal_mail_campaigns").update({status:"expired",result_note:"예약 시간 1시간 초과",finished_at:now.toISOString()}).eq("status","scheduled").lt("scheduled_at",cutoff));
 const stale=await query(db.from("portal_mail_campaigns").select("id").eq("status","running").lt("running_at",new Date(now.getTime()-600000).toISOString()).limit(100));
 for(const old of stale){await query(db.from("portal_mail_deliveries").update({status:"unknown",error_message:"WORKER_INTERRUPTED"}).eq("campaign_id",old.id).eq("status","sending"));await finish(old,"partial","발송기 중단 · 수동 확인 필요");}
 const due=await query(db.from("portal_mail_campaigns").select("*").eq("status","scheduled").lte("scheduled_at",now.toISOString()).gte("scheduled_at",cutoff).order("scheduled_at").limit(1));
 if(!due.length)return json({ok:true,processed:0});
 const c=await query(db.from("portal_mail_campaigns").update({status:"running",running_at:now.toISOString()}).eq("id",due[0].id).eq("status","scheduled").select("*").maybeSingle());
 if(!c)return json({ok:true,processed:0});
 let sent=0,failed=0,skipped=0;
 try{
 let body=c.body;
 if(c.event_id){const e=await query(db.from("portal_events").select("title,starts_at,venue,status").eq("id",c.event_id).maybeSingle());if(!e||e.status!=="published"||Date.parse(e.starts_at)<=Date.now())throw Error("EVENT_UNAVAILABLE");const day=(v:string)=>new Date(Date.parse(v)+9*3600000).toISOString().slice(0,10);if(day(e.starts_at)!==day(new Date(Date.parse(c.scheduled_at)+86400000).toISOString()))throw Error("EVENT_DATE_CHANGED");body+="\n\n일시: "+new Date(e.starts_at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})+"\n장소: "+e.venue;}
 const targets=await recipients(c);
 if(targets.length>100)throw Error("DAILY_BATCH_LIMIT");
 await withMailQuota(db,Deno.env.get("RESEND_USAGE_API_KEY")||key,targets.length,async()=>{
 const deadline=Date.now()+90000;
 for(const r of targets){
 if(Date.now()>deadline||!await enabled()){failed+=targets.length-sent-failed-skipped;break;}
 if(!(await recipients(c)).some((v:any)=>v.user_id===r.user_id&&v.email===r.email)){skipped++;continue;}
 const {error:claimError}=await db.from("portal_mail_deliveries").insert({campaign_id:c.id,user_id:r.user_id,recipient:r.email,status:"sending"});
 if(claimError){failed++;continue;}
 let status="unknown",provider_id=null,error_message=null;
 try{
 const html=renderPortalMail({title:c.subject,category:"학과 안내",bodyHtml:isRichBody(body)?richHtml(body):body.split("\n").map((line:string)=>mailParagraph(line)).join(""),actions:[{href:"https://portal.k-bigdata.kr",label:"학과 포털"}],footerNote:c.category==="event"?"학과 행사 수신 동의에 따라 발송되었습니다. 포털에서 수신 설정을 변경할 수 있습니다.":"재학생 학사 안내입니다."});
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"portal-campaign-"+c.id+"-"+r.user_id},body:JSON.stringify({from:"빅데이터소프트웨어공학과 포털 <"+sender+">",to:[r.email],subject:c.subject,html,text:richPlain(body)}),signal:AbortSignal.timeout(8000)});
 const result=await response.json().catch(()=>({}));if(response.ok&&result.id){status="sent";provider_id=result.id;sent++;}else{status=response.status>=500?"unknown":"failed";error_message="PROVIDER_"+response.status;failed++;}
 }catch{error_message="PROVIDER_OUTCOME_UNKNOWN";failed++;}
 await query(db.from("portal_mail_deliveries").update({status,provider_id,error_message,sent_at:status==="sent"?new Date().toISOString():null}).eq("campaign_id",c.id).eq("user_id",r.user_id));
 }
 });
 await finish(c,failed?"partial":"sent","성공 "+sent+" / 실패·미처리 "+failed+" / 제외 "+skipped);
 }catch(e){await finish(c,sent?"partial":"blocked",String(e).slice(0,200));}
 return json({ok:true,processed:1,sent,failed});
});
