import { createClient } from "npm:@supabase/supabase-js@2.49.10";
import {facultyRecipients,sendFacultyMail} from "../_shared/faculty-mail.mjs";
import { renderAlumniAnnouncement, renderPortalMail, mailParagraph, mailCallout, mailDetails } from "../_shared/portal-mail.mjs";
import { handleEvent, unsubscribeEvent } from "./events.ts";
import { PROFILE_LINK_FIELDS, profileLinkPatch, visibleProfileLinks } from "./profile-links.mjs";
import { quotaPreview, withMailQuota, MailQuotaError } from "../_shared/mail-quota.mjs";
const usageKey=()=>Deno.env.get("RESEND_USAGE_API_KEY")||Deno.env.get("RESEND_API_KEY")||"";
const url=Deno.env.get("SUPABASE_URL")!;
const secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const publishable=Deno.env.get("SUPABASE_ANON_KEY")!;
const resend=Deno.env.get("RESEND_API_KEY")||"";
const from=Deno.env.get("REPORT_FROM_EMAIL")||"noreply@noreply.k-bigdata.kr";
const site="https://portal.k-bigdata.kr";
const headers={
 "Access-Control-Allow-Origin":site,
 "Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info",
 "Access-Control-Allow-Methods":"POST,OPTIONS",
 "Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",
 "Vary":"Origin"
};
const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
const okay=(data:unknown,message?:string,extra:Record<string,unknown>={})=>({success:true,data,...(message?{message}:{}),...extra});
const err=(message:string,status=400)=>new Response(JSON.stringify({success:false,message}),{status,headers});
const result=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers});
const text=(v:unknown,max=2000)=>String(v??"").trim().slice(0,max);
const yes=(v:unknown)=>["true","1","yes","on"].includes(String(v??"").trim().toLowerCase());
const consent=(v:unknown)=>String(v??"").trim()===""?null:yes(v);
const strList=(v:unknown)=>Array.isArray(v)?v.map(x=>text(x,100)).filter(Boolean):text(v).split("|").map(s=>s.trim()).filter(Boolean);
const esc=(v:unknown)=>text(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const now=()=>new Date().toISOString();
const dateOnly=(v:unknown)=>text(v,40).slice(0,10);
const today=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"});
const validUrl=(v:unknown)=>{try{const u=new URL(String(v));return ["https:","http:"].includes(u.protocol);}catch{return false;}};
const id=(prefix:string)=>prefix+crypto.randomUUID().replaceAll("-","").slice(0,18).toUpperCase();
const NEWS_LABELS:Record<string,string>={
 EMPLOYMENT:"취업",JOB_CHANGE:"이직",PROMOTION:"승진·보직",STARTUP:"창업",
 GRADUATE_SCHOOL:"대학원·학위",ACHIEVEMENT:"수상·성과",MARRIAGE:"결혼",
 BIRTH_SON:"득남",BIRTH_DAUGHTER:"득녀",OBITUARY:"부고",OTHER:"기타"
};
const PROFILE_PUBLIC=["alumni_id","name","graduation_year","employment_status","company","job","company_url","employment_year",
 "job_description","skills","bachelor_status","bachelor_school","bachelor_major","bachelor_year","graduate_status",
 "graduate_school_type","graduate_school","graduate_major","graduate_degree","graduate_entry_year",
 "graduate_graduation_year","research_fields","mentoring_topics","introduction","message_to_juniors","contact_allowed","updated_at"];
const PROFILE_EDIT=["name","student_id","graduation_year","email","phone","employment_status","company","job",
 "company_url","employment_year","job_description","skills","bachelor_status","bachelor_school","bachelor_major",
 "bachelor_year","graduate_status","graduate_school_type","graduate_school","graduate_major","graduate_degree",
 "graduate_entry_year","graduate_graduation_year","research_fields","mentoring_topics","introduction",
 "message_to_juniors","contact_allowed","career_mail_enabled","alumni_news_mail_enabled"];
const JOB_EDIT=["company","job_title","recruit_type","employment_type","location","job_url","deadline","always_open",
 "skills","alumni_comment","referral_available","contact_allowed"];
const NEWS_EDIT=["news_type","title","content","company","job_title","organization","position_title","school_name",
 "degree_or_program","event_date","location","relationship","external_url","mail_requested"];
const PII=new Set(["email","phone","student_id","edit_pin_hash","career_mail_consent_at",
 "career_mail_updated_at","alumni_news_mail_consent_at","alumni_news_mail_updated_at"]);
type Rec={source_kind:string;source_id:string;data:Record<string,unknown>};
type Actor={id:string;name:string;email:string;role:string;enrollment:string;alumniId:string|null;isAdmin:boolean;graduationYear:number|null;studentNo:string|null;mobilePhone:string|null};
// Portal-owned normalized storage; the imported Google Sheets rows remain in a restricted historical archive.
const PORTAL_TABLES:Record<string,string>={alumni:"alumni_profiles",jobs:"alumni_jobs",alumni_news:"alumni_news",contact_requests:"alumni_contact_requests",job_mail_logs:"alumni_dispatch_logs",alumni_news_mail_logs:"alumni_dispatch_logs"};
const PORTAL_FIELDS:Record<string,string[]>={
 alumni:[...PROFILE_LINK_FIELDS,"profile_links_visible","graduation_year","employment_status","company","job","company_url","employment_year","job_description","skills","bachelor_status","bachelor_school","bachelor_major","bachelor_year","graduate_status","graduate_school_type","graduate_school","graduate_major","graduate_degree","graduate_entry_year","graduate_graduation_year","research_fields","mentoring_topics","introduction","message_to_juniors","contact_allowed","career_mail_enabled","career_mail_consent_at","career_mail_updated_at","alumni_news_mail_enabled","alumni_news_mail_consent_at","alumni_news_mail_updated_at"],
 jobs:["company","job_title","recruit_type","employment_type","location","job_url","deadline","always_open","skills","alumni_comment","referral_available","contact_allowed","status","approved_at","approved_by","created_at","updated_at","last_mailed_at"],
 alumni_news:["news_type","title","content","company","job_title","organization","position_title","school_name","degree_or_program","event_date","location","relationship","external_url","mail_requested","mail_status","status","approved_at","approved_by","created_at","updated_at"],
 job_mail_logs:["job_ids","subject","recipient_count","sent_count","failed_count","sent_at","status","target_groups","actor_user_id"],
 alumni_news_mail_logs:["news_id","news_type","subject","recipient_count","sent_count","failed_count","sent_at","status","target_groups","actor_user_id"],
 contact_requests:["requester_name","requester_type","requester_student_id_or_year","requester_email","requester_phone","share_email","share_phone","share_competencies","category","subject","message","message_html","status","created_at","sent_at"]
};
async function rows(kind:string,scope?:{published?:boolean;member?:string}):Promise<Rec[]>{
 if(Object.hasOwn(PORTAL_TABLES,kind)){
  if(kind==="job_mail_logs"||kind==="alumni_news_mail_logs"){
   const {data,error}=await admin.from("alumni_dispatch_logs").select("*").eq("kind",kind).limit(2000);
   if(error)throw Error("DB_READ_MAIL_LOG");
   return (data||[]).map((x:any)=>({source_kind:kind,source_id:x.id,data:{...x,mail_id:x.id}}));
  }
  if(kind==="alumni"){
   const {data,error}=await admin.from("alumni_profiles")
    .select("*,member:profiles!alumni_profiles_user_id_fkey(full_name,email,student_no,alumni_student_no,graduation_year,mobile_phone,signup_type,enrollment_status,approval_status)")
    .order("updated_at",{ascending:false}).limit(2000);
   if(error){console.error("Alumni profile read",error.code);throw Error("DB_READ_ALUMNI");}
   return (data||[]).filter((d:any)=>d.member?.approval_status==="approved").map((d:any)=>{
    const p=d.member,{member,user_id,legacy_alumni_id,is_visible,...rest}=d;
    return {source_kind:kind,source_id:user_id,data:{
     ...rest,alumni_id:user_id,legacy_alumni_id:legacy_alumni_id||"",
     name:p.full_name,email:p.email,phone:p.mobile_phone||"",
     student_id:p.signup_type==="student"?p.student_no||"":p.alumni_student_no||"",
     graduation_year:p.graduation_year||d.graduation_year||"",
     status:is_visible?"APPROVED":"HIDDEN"}};
   });
  }
  let query=admin.from(PORTAL_TABLES[kind]).select("*");
  if(scope?.published&&["jobs","alumni_news"].includes(kind))query=query.eq("status","APPROVED");
  if(scope?.member&&kind==="jobs")query=query.eq("author_user_id",scope.member);
  if(scope?.member&&kind==="alumni_news")query=query.eq("subject_user_id",scope.member);
  const {data,error}=await query.order("id",{ascending:true}).limit(2000);
  if(error){console.error("Alumni records read",kind,error.code);throw Error("DB_READ_"+kind);}
  return (data||[]).map((d:any)=>{
   const row:Record<string,unknown>={...d};
   if(kind==="jobs"){row.job_id=d.id;row.alumni_id=d.author_user_id;}
   else if(kind==="alumni_news"){row.news_id=d.id;row.alumni_id=d.subject_user_id;row.submitted_by_alumni_id=d.author_user_id;}
   else {row.request_id=d.id;row.alumni_id=d.recipient_user_id||d.legacy_recipient_id;row.requester_user_id=d.sender_user_id;}
   return {source_kind:kind,source_id:d.id,data:row};
  });
 }
 const {data,error}=await admin.from("alumni_network_records").select("source_kind,source_id,data")
  .eq("source_kind",kind).order("source_id",{ascending:true}).limit(2000);
 if(error)throw Error("DB_READ_"+kind);
 return (data||[]) as Rec[];
}
async function one(kind:string,recordId:string):Promise<Rec|null>{
 // Detail requests must not load every graduate just to locate a single id.
 if(kind==="alumni"){
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(recordId);
  const query=admin.from("alumni_profiles")
   .select("*,member:profiles!alumni_profiles_user_id_fkey(full_name,email,student_no,alumni_student_no,graduation_year,mobile_phone,signup_type,enrollment_status,approval_status)");
  const {data:d,error}=await query.eq(uuid?"user_id":"legacy_alumni_id",recordId).maybeSingle();
  if(error)throw Error("DB_LOOKUP_ALUMNI");
  if(!d||d.member?.approval_status!=="approved")return null;
  const p=d.member,{member,user_id,legacy_alumni_id,is_visible,...rest}=d;
  return {source_kind:"alumni",source_id:user_id,data:{
   ...rest,alumni_id:user_id,legacy_alumni_id:legacy_alumni_id||"",
   name:p.full_name,email:p.email,phone:p.mobile_phone||"",
   student_id:p.signup_type==="student"?p.student_no||"":p.alumni_student_no||"",
   graduation_year:p.graduation_year||d.graduation_year||"",
   status:is_visible?"APPROVED":"HIDDEN"
  }};
 }

 if(Object.hasOwn(PORTAL_TABLES,kind)){
  if(kind==="job_mail_logs"||kind==="alumni_news_mail_logs"){
   const items=await rows(kind);return items.find(r=>r.source_id===recordId)||null;
  }
  const {data:d,error}=await admin.from(PORTAL_TABLES[kind]).select("*").eq("id",recordId).maybeSingle();
  if(error)throw Error("DB_LOOKUP_"+kind);
  if(!d)return null;
  const row:Record<string,unknown>={...d};
  if(kind==="jobs"){row.job_id=d.id;row.alumni_id=d.author_user_id;}
  else if(kind==="alumni_news"){row.news_id=d.id;row.alumni_id=d.subject_user_id;row.submitted_by_alumni_id=d.author_user_id;}
  else{row.request_id=d.id;row.alumni_id=d.recipient_user_id||d.legacy_recipient_id;row.requester_user_id=d.sender_user_id;}
  return {source_kind:kind,source_id:d.id,data:row};
 }
 const {data,error}=await admin.from("alumni_network_records").select("source_kind,source_id,data")
  .eq("source_kind",kind).eq("source_id",recordId).maybeSingle();
 if(error)throw Error("DB_LOOKUP_"+kind);
 return (data as Rec|null)||null;
}
async function put(kind:string,recordId:string,data:Record<string,unknown>){
 if(Object.hasOwn(PORTAL_TABLES,kind)){
  const payload:Record<string,unknown>={};
  for(const field of PORTAL_FIELDS[kind])if(Object.hasOwn(data,field))payload[field]=data[field]??null;
  let key:string;
  if(kind==="job_mail_logs"||kind==="alumni_news_mail_logs"){
   payload.kind=kind;payload.id=recordId;key="kind,id";
  }else if(kind==="alumni"){
   key="user_id";payload.user_id=recordId;
   if(data.legacy_alumni_id)payload.legacy_alumni_id=data.legacy_alumni_id;
   payload.is_visible=text(data.status)!=="HIDDEN"&&text(data.status)!=="REJECTED";
   payload.updated_at=now();
   if(!data.created_at)payload.created_at=now();
  }else{
   key="id";payload.id=recordId;
   if(kind==="jobs")payload.author_user_id=data.alumni_id;
   if(kind==="alumni_news"){payload.subject_user_id=data.alumni_id;payload.author_user_id=data.submitted_by_alumni_id||null;}
   if(kind==="contact_requests"){
    payload.recipient_user_id=data.alumni_id||null;
    payload.sender_user_id=data.requester_user_id||null;
    if(data.legacy_recipient_id)payload.legacy_recipient_id=data.legacy_recipient_id;
   }
  }
  const {error}=await admin.from(PORTAL_TABLES[kind]).upsert(payload,{onConflict:key});
  if(error){console.error("Alumni record write",kind,error.code);throw Error("DB_WRITE_FAILED:"+kind);}
  return;
 }
 // Historical dispatch and consent logs remain in the restricted archive.
 const {error}=await admin.from("alumni_network_records").upsert({
  source_kind:kind,source_id:recordId,data,updated_at:now()
 },{onConflict:"source_kind,source_id"});
 if(error){console.error("Alumni log save",kind,error.code);throw Error("DB_WRITE_FAILED");}
}
function cleanProfile(a:Record<string,unknown>){
 const o:Record<string,unknown>={};
 for(const key of PROFILE_PUBLIC)o[key]=a[key]??"";
 for(const key of ["skills","research_fields","mentoring_topics"])o[key]=strList(o[key]);
 o.contact_allowed=yes(a.contact_allowed);
 if(!o.contact_allowed){delete o.mentoring_topics;delete o.message_to_juniors;}
 return o;
}
function maskName(v:unknown){const s=text(v,80);return s.length>1?s[0]+"*"+s.slice(2):s;}
function cleanJob(j:Record<string,unknown>,a:Record<string,unknown>={}){
 return {job_id:text(j.job_id),alumni_id:text(j.alumni_id),company:text(j.company),job_title:text(j.job_title),
 recruit_type:text(j.recruit_type),employment_type:text(j.employment_type),location:text(j.location),
 job_url:text(j.job_url),deadline:dateOnly(j.deadline),always_open:yes(j.always_open),
 skills:strList(j.skills),alumni_comment:text(j.alumni_comment),referral_available:yes(j.referral_available),
 contact_allowed:yes(j.contact_allowed)&&yes(a.contact_allowed),
 created_at:text(j.created_at),alumni_name:maskName(a.name),graduation_year:text(a.graduation_year),
 alumni_job:text(a.job)};
}
function cleanNews(n:Record<string,unknown>,a:Record<string,unknown>={}){
 const ret:Record<string,unknown>={};
 for(const k of ["news_id","alumni_id","news_type","title","content","company","job_title","organization",
 "position_title","school_name","degree_or_program","location","relationship","external_url","created_at"])
  ret[k]=text(n[k]);
 ret.name=text(a.name);ret.graduation_year=text(a.graduation_year);
 ret.news_type_label=NEWS_LABELS[text(n.news_type)]||"기타";
 ret.event_date=dateOnly(n.event_date);return ret;
}
function visibleJob(j:Record<string,unknown>){
 return j.status==="APPROVED"&&(yes(j.always_open)||!dateOnly(j.deadline)||dateOnly(j.deadline)>=today());
}
class MailRejectedError extends Error{}
async function mail(to:string,subject:string,html:string,key:string){
 if(!resend)throw new MailRejectedError("메일 발송 설정이 준비되지 않았습니다.");
 const response=await fetch("https://api.resend.com/emails",{
  method:"POST",headers:{"Authorization":"Bearer "+resend,"Content-Type":"application/json",
   "Idempotency-Key":key.slice(0,250)},
  body:JSON.stringify({from:"빅데이터소프트웨어공학과 졸업생 네트워크 <"+from+">",
   to:[to],subject,html}),signal:AbortSignal.timeout(13000)
 });
 const responseData=await response.json().catch(()=>({}));
 if(!response.ok||!responseData.id){
  if(responseData.name==="daily_quota_exceeded"||responseData.name==="monthly_quota_exceeded")throw new MailQuotaError("Resend 무료 발송 한도를 초과해 발송을 중단했습니다.");
  const message="메일 발송 오류 ("+response.status+")";
  if(response.status>=400&&response.status<500&&response.status!==408&&response.status!==409)throw new MailRejectedError(message);
  throw Error(message);
 }
 return String(responseData.id);
}
async function notice(event:string,kind:string,recordId:string,to:string,subject:string,body:string){
 const {data:existing,error:foundError}=await admin.from("alumni_network_mail_outbox")
  .select("id,status").eq("event_type",event).eq("record_kind",kind)
  .eq("record_id",recordId).eq("recipient",to).maybeSingle();
 if(foundError)throw Error("MAIL_LOG_READ_FAILED");
 if(existing?.status==="sent")return true;
 let row=existing;
 if(!row){
  const {data, error}=await admin.from("alumni_network_mail_outbox")
   .insert({event_type:event,record_kind:kind,record_id:recordId,recipient:to,
    subject,html:body,status:"pending"}).select("id,status").single();
  if(error?.code==="23505")return false;
  if(error)throw Error("MAIL_LOG_CREATE_FAILED");
  row=data;
 }
 const {data:claimed,error:claimError}=await admin.from("alumni_network_mail_outbox")
 .update({status:"sending"}).eq("id",row!.id).in("status",["pending","failed"]).select("id").maybeSingle();
 if(claimError)throw Error("MAIL_LOG_CLAIM_FAILED");
 if(!claimed)return false;
 try{
  const provider=await mail(to,subject,body,"alumni-"+event+"-"+kind+"-"+recordId+"-"+to);
  const {error:saveError}=await admin.from("alumni_network_mail_outbox").update({
   status:"sent",provider_id:provider,error_message:null,sent_at:now()
  }).eq("id",row!.id);
  if(saveError)return false;
  return true;
 }catch(e){
  await admin.from("alumni_network_mail_outbox").update({
   status:(event==="job_item"||event==="news_digest"||event.startsWith("event_"))&&!(e instanceof MailRejectedError)&&!(e instanceof MailQuotaError)?"sending":"failed",error_message:text((e as Error)?.message,250)
  }).eq("id",row!.id);
  if(e instanceof MailQuotaError)throw e;
  return false;
 }
}
async function actor(request:Request):Promise<Actor>{
 const token=(request.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
 if(token.split(".").length!==3)throw Error("포털 로그인이 필요합니다.");
 const userDb=createClient(url,publishable,{auth:{persistSession:false,autoRefreshToken:false},
   global:{headers:{Authorization:"Bearer "+token}}});
 const {data:{user},error:userError}=await userDb.auth.getUser(token);
 if(userError||!user?.email||!user.email_confirmed_at)throw Error("인증된 포털 회원만 이용할 수 있습니다.");
 const {data:access,error:accessError}=await userDb.rpc("portal_learning_access");
 if(accessError||access?.read!==true)throw Error("승인된 포털 로그인 세션이 필요합니다.");
 const [{data:profile,error:profileError},{data:isAdmin,error:adminError}]=await Promise.all([
  admin.from("profiles").select("full_name,email,signup_type,enrollment_status,approval_status,alumni_source_id,graduation_year,student_no,alumni_student_no,mobile_phone")
   .eq("user_id",user.id).single(),
  userDb.rpc("portal_super_admin_allowed")
 ]);
 if(profileError||!profile||profile.approval_status!=="approved")
  throw Error("승인된 포털 계정만 이용할 수 있습니다.");
 if(adminError)throw Error("계정 권한을 확인할 수 없습니다.");
 return {id:user.id,name:profile.full_name,email:String(user.email).toLowerCase(),
  role:profile.signup_type,enrollment:profile.enrollment_status,
  alumniId:profile.alumni_source_id||null,isAdmin:isAdmin===true,
  graduationYear:profile.graduation_year||null,studentNo:profile.signup_type==="student"?profile.student_no||null:profile.alumni_student_no||null,mobilePhone:profile.mobile_phone||null};
}
function isGraduateMember(a:Actor){return (a.role==="student"||a.role==="alumni")&&(
  a.enrollment==="graduated"||(a.enrollment==="early_employment"&&!!a.alumniId));}
async function ownRecordForAccount(a:Actor):Promise<Rec|null>{
 if(!isGraduateMember(a))return null;
 return await one("alumni",a.id);
}
async function owned(a:Actor,idParam:string|undefined,_approvalRequired=true):Promise<Rec>{
 if(!isGraduateMember(a))throw Error("졸업생 또는 조기취업 포털 회원만 등록할 수 있습니다.");
 let row=await ownRecordForAccount(a);
 if(!row){
  const ts=now();
  await put("alumni",a.id,{alumni_id:a.id,name:a.name,email:a.email,
   graduation_year:String(a.graduationYear||""),status:"APPROVED",
   contact_allowed:"FALSE",created_at:ts,updated_at:ts});
  row=await one("alumni",a.id);
 }
 if(!row)throw Error("졸업생 정보를 불러오지 못했습니다.");
 if(idParam&&idParam!==row.source_id&&idParam!==row.data.legacy_alumni_id)
  throw Error("본인 졸업생 정보만 수정할 수 있습니다.");
 return row;
}
async function adminOnly(a:Actor){
 if(!a.isAdmin)throw Error("관리자 권한이 없습니다.");
}
function updatedPayload(base:Record<string,unknown>,data:Record<string,unknown>,keys:string[]){
 const obj={...base};
 for(const k of keys)if(Object.hasOwn(data,k)){
  obj[k]=["skills","mentoring_topics","research_fields"].includes(k)?strList(data[k]).join("|"):
    ["contact_allowed","always_open","referral_available","mail_requested",
     "career_mail_enabled","alumni_news_mail_enabled"].includes(k)?String(yes(data[k])).toUpperCase():text(data[k],k==="content"?2000:800);
 }
 return obj;
}
async function sendToAdmin(subject:string,body:string,kind:string,id0:string){
 const recipients=await facultyRecipients(admin,"alumni");
 const html=renderPortalMail({kind:"approval",title:subject,category:"관리자 검토",bodyHtml:mailParagraph(body),actions:[{href:site+"/admin/alumni.html",label:"관리자 승인 화면에서 확인하기"}],footerNote:"학과 관리자에게 발송되는 승인 요청 안내입니다."});
 const outcomes=[];
 for(const r of recipients){
  try{outcomes.push(await sendFacultyMail(admin,resend,"alumni",r,()=>notice("approval",kind,id0,r.email,subject,html)));}
  catch{outcomes.push(false);}
 }
 return outcomes.length>0&&outcomes.every(x=>x===true);

}

async function senderCompetencyEmail(a:Actor):Promise<string>{
 if(a.role!=="student"||a.enrollment!=="enrolled")return "";
 const [certResult,progressResult]=await Promise.all([
  admin.from("student_certifications").select("certificate_name,pass_status,verification_status")
   .eq("user_id",a.id).neq("verification_status","rejected").limit(100),
  admin.from("learning_progress").select("bank,question_id")
   .eq("user_id",a.id).limit(1000)
 ]);
 if(certResult.error||progressResult.error)throw Error("역량 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
 const certs=(certResult.data||[]).map(c=>
  "<li>"+esc(c.certificate_name)+" — "+(c.pass_status==="final"?"최종 합격":"필기 합격")+
  " ("+(c.verification_status==="verified"?"관리자 확인":"본인 등록 · 미확인")+")</li>").join("");
 const counts:Record<string,number>={coding:0,ncp:0,practical:0};
 for(const p of progressResult.data||[])if(Object.hasOwn(counts,p.bank))counts[p.bank]++;
 const learning=[["coding","코딩 기초"],["ncp","NCP"],["practical","정보처리 실기"]]
  .filter(([key])=>counts[key]>0)
  .map(([key,label])=>"<li>"+label+" 연습 문제 "+counts[key]+"종 풀이 기록</li>").join("");
 if(!certs&&!learning)return '<p>재학생이 전달을 선택했으나 등록된 자격증·학습 기록은 아직 없습니다.</p>';
 return '<section style="margin-top:22px;padding:18px;background:#f5f8fc;border-radius:12px">'+
  '<h3 style="margin-top:0">재학생 역량 정보 (본인 동의 제공)</h3>'+
  (certs?"<p><strong>자격증</strong></p><ul>"+certs+"</ul>":"")+
  (learning?"<p><strong>포털 학습 활동</strong></p><ul>"+learning+"</ul>":"")+
  '<p style="font-size:12px;color:#64748b">자격증은 단계별 합격 사실의 본인 등록 또는 관리자 확인 상태입니다. 문제풀이 수는 학습 활동 기록이며 공인 실력 평가가 아닙니다.</p></section>';
}
function safeContactMessage(delta:unknown,legacy:unknown):{plain:string;html:string}{
 if(!delta||typeof delta!=="object"||!Array.isArray((delta as {ops?:unknown[]}).ops)){
  const plain=String(legacy??"").trim();
  return {plain,html:'<div style="white-space:pre-wrap">'+esc(plain)+'</div>'};
 }
 const ops=(delta as {ops:unknown[]}).ops;
 if(ops.length>300)throw Error("문의 내용이 너무 복잡합니다.");
 let plain="",html="";
 for(const op of ops){
  if(!op||typeof op!=="object")continue;
  const o=op as {insert?:unknown;attributes?:Record<string,unknown>};
  if(typeof o.insert!=="string")continue;
  if(plain.length+o.insert.length>1501)throw Error("문의 내용은 1,500자 이하로 작성해 주세요.");
  plain+=o.insert;
  const att=o.attributes&&typeof o.attributes==="object"?o.attributes:{};
  let fragment=esc(o.insert).replace(/\r?\n/g,"<br>");
  if(att.bold===true)fragment="<strong>"+fragment+"</strong>";
  if(att.italic===true)fragment="<em>"+fragment+"</em>";
  if(att.underline===true)fragment="<u>"+fragment+"</u>";
  if(typeof att.link==="string"&&validUrl(att.link))
   fragment='<a rel="noopener noreferrer" href="'+esc(att.link)+'">'+fragment+"</a>";
  html+=fragment;
 }
 return {plain:plain.trim(),html:'<div style="line-height:1.8">'+html+"</div>"};
}

async function handle(action:string,b:Record<string,unknown>,a:Actor){
 if(action.startsWith("event")||action.startsWith("adminEvent"))return handleEvent(action,b,a,admin,notice);
 let alumniPromise:Promise<Rec[]>|null=null;
 const allAlumni=()=>alumniPromise??=(rows("alumni"));
 const approved=async()=> (await allAlumni()).filter(r=>r.data.status==="APPROVED");
 const allJobs=async()=>await rows("jobs");
 const allNews=async()=>await rows("alumni_news");
 const publicList=async()=> (await approved()).map(r=>cleanProfile(r.data));
 const jobList=async(member?:string)=>{
  if(member&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(member))return [];
  const am=new Map((await allAlumni()).map(r=>[text(r.source_id),r.data]));
  return (await rows("jobs",{published:true,member})).filter(r=>visibleJob(r.data))
   .sort((x,y)=>text(y.data.approved_at||y.data.created_at).localeCompare(text(x.data.approved_at||x.data.created_at)))
   .map(r=>cleanJob(r.data,am.get(r.source_id)||am.get(text(r.data.alumni_id))||{}));
 };
 const newsList=async(member?:string)=>{
  if(member&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(member))return [];
  const am=new Map((await allAlumni()).map(r=>[r.source_id,r.data]));
  return (await rows("alumni_news",{published:true,member})).filter(r=>r.data.status==="APPROVED")
   .sort((x,y)=>text(y.data.event_date||y.data.created_at).localeCompare(text(x.data.event_date||x.data.created_at)))
   .map(r=>cleanNews(r.data,am.get(text(r.data.alumni_id))||{}));
 };
 // Recipient data stays server-side; the browser receives group counts and a preview fingerprint.
 type Recipient={email:string;group:string;sent:boolean;sending:boolean};
 const selectedGroups=(v:unknown)=>{
  if(!Array.isArray(v)||!v.length||v.some(x=>!["alumni","grade1","grade2"].includes(String(x))))throw Error("발송 대상을 선택해 주세요.");
  return [...new Set(v.map(String))].sort();
 };
 const loadRecipients=async(kind:string,recordId:string,groups:string[]):Promise<Recipient[]>=>{
  const {data,error}=await admin.rpc("alumni_mail_recipients",{p_kind:kind,p_record:recordId,p_groups:groups});
  if(error||!Array.isArray(data))throw Error("수신 대상 조회에 실패했습니다.");
  return data;
 };
 const fingerprint=async(rows:Recipient[],groups:string[],record:Rec)=>{
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(['portal-mail-v1',groups,record.source_id,record.data.updated_at,rows.map(x=>[x.email,x.group])])));
  return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,"0")).join("");
 };
 const mailCounts=(rows:Recipient[],groups:string[])=>groups.map(group=>{
  const members=rows.filter(x=>x.group===group);
  return {group,total:members.length,sent:members.filter(x=>x.sent).length,sending:members.filter(x=>!x.sent&&x.sending).length,available:members.filter(x=>!x.sent&&!x.sending).length};
 });
 const getProfile=async(k:string)=>{
  const row=await one("alumni",k);
  if(!row||row.data.status!=="APPROVED")throw Error("졸업생 정보를 찾을 수 없습니다.");
  return row;
 };
 switch(action){
 case "list":return okay(await publicList());
 case "detail":{const p=(await getProfile(text(b.id))).data;return okay({...cleanProfile(p),...visibleProfileLinks(p)});}
 case "homePreview":{
  const [jobs,news]=await Promise.all([jobList(),newsList()]);
  return okay({jobs:jobs.slice(0,3),news:news.slice(0,4)});
 }
 case "home":{
  const [alumni,jobs,news]=await Promise.all([publicList(),jobList(),newsList()]);
  return okay({alumni,jobs:jobs.slice(0,3),news:news.slice(0,5)});
 }
 case "alumniDetail":{
  const k=text(b.id),profile=await getProfile(k);
  const [jobs,news]=await Promise.all([jobList(profile.source_id),newsList(profile.source_id)]);
  return okay({profile:{...cleanProfile(profile.data),...visibleProfileLinks(profile.data)},jobs:jobs.filter(j=>j.alumni_id===profile.source_id),news:news.filter(n=>n.alumni_id===profile.source_id)});
 }
 case "careerPublic":return okay((await approved()).filter(r=>r.data.employment_status==="취업 중"&&r.data.company&&r.data.job).map(r=>({graduation_year:text(r.data.graduation_year),masked_name:maskName(r.data.name),company:text(r.data.company),job:text(r.data.job)})).sort((x,y)=>y.graduation_year.localeCompare(x.graduation_year)||x.company.localeCompare(y.company)));
 case "jobs":return okay(await jobList());
 case "jobDetail":{
  const row=await one("jobs",text(b.id));
  if(!row||!visibleJob(row.data))throw Error("채용정보를 찾을 수 없습니다.");
  const member=await one("alumni",text(row.data.alumni_id));
  return okay(cleanJob(row.data,member?.data||{}));
 }
 case "alumniJobs":return okay(text(b.id)?await jobList(text(b.id)):[]);
 case "newsList":return okay(await newsList());
 case "newsDetail":{
  const row=await one("alumni_news",text(b.id));
  if(!row||row.data.status!=="APPROVED")throw Error("동문소식을 찾을 수 없습니다.");
  const member=await one("alumni",text(row.data.alumni_id));
  return okay(cleanNews(row.data,member?.data||{}));
 }
 case "alumniNews":return okay(text(b.id)?await newsList(text(b.id)):[]);
 case "myAlumniProfile":{
  if(!isGraduateMember(a))return okay({eligible:false,registered:false,profile:null});
  const r=await ownRecordForAccount(a);
  const identity={name:a.name,email:a.email,graduationYear:a.graduationYear,
   studentNo:a.studentNo,phone:a.mobilePhone};
  if(!r)return okay({eligible:true,registered:false,profile:null,identity});
  const payload={...r.data};delete payload.edit_pin_hash;delete payload.approval_nonce_hash;
  for(const k of ["skills","research_fields","mentoring_topics"])payload[k]=strList(payload[k]);
  for(const k of ["career_mail_enabled","alumni_news_mail_enabled","contact_allowed"])
   payload[k]=yes(payload[k]);
  return okay({eligible:true,registered:true,profile:payload,identity});
 }
 case "getOwn":{
  const row=await owned(a,text(b.alumni_id),false);
  const payload={...row.data};
  delete payload.edit_pin_hash;delete payload.approval_nonce_hash;
  for(const k of ["skills","research_fields","mentoring_topics"])payload[k]=strList(payload[k]);
  for(const k of ["career_mail_enabled","alumni_news_mail_enabled","contact_allowed"])
   payload[k]=yes(payload[k]);
  return okay(payload);
 }
 case "verifyJobAlumni":case "verifyNewsAlumni":{
  const o=await owned(a,text(b.alumni_id));
  return okay({alumni_id:o.source_id,name:maskName(o.data.name),graduation_year:text(o.data.graduation_year)});
 }
 case "newsAlumniSearch":{
  await owned(a,text(b.alumni_id));
  const q=text(b.query,80).toLowerCase();
  if(!q)throw Error("검색어를 입력해 주세요.");
  return okay((await approved()).filter(r=>[r.data.name,r.data.company,r.data.job,r.data.graduation_year]
   .join(" ").toLowerCase().includes(q)).slice(0,20).map(r=>({
    alumni_id:r.source_id,name:maskName(r.data.name),graduation_year:text(r.data.graduation_year),
    company:text(r.data.company),job:text(r.data.job)})));
 }
 case "findAlumniId":{
  const r=(await allAlumni()).find(x=>text(x.data.email).toLowerCase()===a.email
   &&text(x.data.name)===a.name);
  return {success:true,message:r?"등록된 본인 Alumni ID: "+r.source_id:"연결된 졸업생 정보가 없습니다. 학과 포털에서 정보를 등록해 주세요."};
 }
 case "requestPinReset":case "resetPin":
  return {success:true,message:"PIN 인증은 종료되었습니다. 포털 로그인과 비밀번호 재설정을 이용해 주세요."};
 case "register":case "update":case "saveMyAlumniProfile":{
   if(!isGraduateMember(a))throw Error("졸업생 또는 조기취업 포털 회원만 정보를 등록할 수 있습니다.");
   if(!a.mobilePhone)throw Error("포털 마이페이지에서 휴대전화번호를 등록해 주세요.");
   if(!yes(b.privacy_consent)||!yes(b.identity_consent))
    throw Error("개인정보 이용·본인 확인 동의가 필요합니다.");
   const maxYear=new Date(Date.now()+9*3600000).getUTCFullYear()+(a.enrollment==="early_employment"?5:0);
   const year=Number(a.graduationYear||b.graduation_year);
   if(!Number.isInteger(year)||year<1900||year>maxYear)throw Error("졸업연도가 올바르지 않습니다.");
   if(yes(b.contact_allowed)&&(!yes(b.contact_consent)||!strList(b.mentoring_topics).length))
    throw Error("연락 요청 허용 시 수신 동의와 상담 분야를 선택해 주세요.");
   const existing=await ownRecordForAccount(a),previous=existing?.data||{};
   const d=updatedPayload(previous,b,PROFILE_EDIT);
   const linkPatch=profileLinkPatch(b,previous);
   for(const field of [...PROFILE_LINK_FIELDS,"profile_links_visible"])delete d[field];
   Object.assign(d,linkPatch);
   const prevCareer=yes(previous.career_mail_enabled),nextCareer=yes(b.career_mail_enabled);
   const prevNews=yes(previous.alumni_news_mail_enabled),nextNews=yes(b.alumni_news_mail_enabled);
   Object.assign(d,{alumni_id:a.id,name:a.name,email:a.email,phone:a.mobilePhone,
    student_id:a.studentNo||"",graduation_year:String(year),
    status:existing?.data.status==="HIDDEN"?"HIDDEN":"APPROVED",
    created_at:previous.created_at||now(),updated_at:now()});
   if(!existing||prevCareer!==nextCareer){
    d.career_mail_updated_at=now();
    if(nextCareer)d.career_mail_consent_at=now();
   }
   if(!existing||prevNews!==nextNews){
    d.alumni_news_mail_updated_at=now();
    if(nextNews)d.alumni_news_mail_consent_at=now();
   }
   await put("alumni",a.id,d);
   return {success:true,message:"졸업생 정보가 저장되어 즉시 반영되었습니다.",alumni_id:a.id};
  }
  case "submitJob":case "adminCreateJob":{
  if(action==="adminCreateJob")await adminOnly(a);
  const owner=action==="submitJob"?await owned(a,text(b.alumni_id)):await getProfile(text(b.alumni_id));
  for(const required of ["company","job_title","recruit_type","employment_type","job_url"])
   if(!text(b[required]))throw Error("필수 채용정보를 입력해 주세요.");
  if(!validUrl(b.job_url))throw Error("정확한 채용공고 URL을 입력해 주세요.");
  if(!yes(b.always_open)&&(!dateOnly(b.deadline)||dateOnly(b.deadline)<today()))
   throw Error("유효한 채용 마감일을 입력해 주세요.");
  const jid=id("J"),d=updatedPayload({},b,JOB_EDIT);
  const direct=action==="adminCreateJob";
  Object.assign(d,{job_id:jid,alumni_id:owner.source_id,status:direct?"APPROVED":"PENDING",
   created_at:now(),updated_at:now(),approved_at:direct?now():"",
   approved_by:direct?a.id:"",last_mailed_at:""});
  await put("jobs",jid,d);
  return {success:true,message:direct?"채용공고를 게시했습니다. 메일 발송은 대상을 선택해 별도로 진행하세요.":"채용공고를 등록했습니다. 관리자 승인 후 공개됩니다.",job_id:jid};
 }
 case "submitNews":case "adminCreateNews":{
  if(action==="adminCreateNews")await adminOnly(a);
  else await owned(a,text(b.alumni_id));
  const type=text(b.news_type);
  if(!NEWS_LABELS[type]||!text(b.title)||!text(b.content))
   throw Error("소식 종류와 제목, 내용을 입력해 주세요.");
  if(text(b.title).length>120||text(b.content).length>2000)
   throw Error("소식 길이가 허용 범위를 초과했습니다.");
  if(b.external_url&&!validUrl(b.external_url))throw Error("유효한 외부 링크를 입력해 주세요.");
  const target=action==="adminCreateNews"?text(b.target_alumni_id):
   type==="OBITUARY"?text(b.target_alumni_id):a.id;
  if(!target)throw Error("소식 대상 졸업생을 선택해 주세요.");
  if(target!==a.id&&!a.isAdmin&&!yes(b.subject_consent))
   throw Error("다른 졸업생에 관한 소식을 등록하려면 당사자의 게시 동의를 확인해 주세요.");
  const profile=await getProfile(target);
  const nid=id("N"),d=updatedPayload({},b,NEWS_EDIT);
  Object.assign(d,{news_id:nid,alumni_id:profile.source_id,
   submitted_by_alumni_id:a.id,status:action==="adminCreateNews"?"APPROVED":"PENDING",
   mail_requested:String(yes(b.mail_requested)).toUpperCase(),
   mail_status:yes(b.mail_requested)?"WAITING":"NOT_REQUESTED",
   approved_at:action==="adminCreateNews"?now():"",approved_by:action==="adminCreateNews"?a.id:"",
   created_at:now(),updated_at:now()});
  await put("alumni_news",nid,d);
  return {success:true,message:action==="adminCreateNews"?"동문소식을 게시했습니다. 메일은 대상을 선택해 별도로 발송하세요.":"동문소식을 등록했습니다. 관리자 승인 후 공개됩니다.",news_id:nid};
 }
 case "contact":{
   const rich=safeContactMessage(b.message_delta,b.message);
   const subject=text(b.subject,100);
   if(!text(b.alumni_id)||!subject||rich.plain.length<20||rich.plain.length>1500)
    throw Error("제목과 20~1,500자의 문의 내용을 입력해 주세요.");
   const recipient=await getProfile(text(b.alumni_id));
   if(!yes(recipient.data.contact_allowed))throw Error("현재 연락을 받지 않는 졸업생입니다.");
   if(b.job_id){
    const j=await one("jobs",text(b.job_id));
    if(!j||!visibleJob(j.data)||text(j.data.alumni_id)!==recipient.source_id||
     !yes(j.data.contact_allowed))throw Error("채용정보 문의가 허용되지 않았습니다.");
   }
   const prev=(await rows("contact_requests")).filter(r=>text(r.data.requester_email).toLowerCase()===a.email
     &&text(r.data.alumni_id)===recipient.source_id
     &&Date.parse(text(r.data.created_at))>Date.now()-3600000);
   if(prev.length>=3)throw Error("연락 요청이 너무 잦습니다. 잠시 후 다시 이용해 주세요.");
   // Sender identity is always taken from the approved portal account, not form fields.
   if(yes(b.share_phone)&&!a.mobilePhone)
    throw Error("포털 마이페이지에 휴대전화번호를 먼저 등록해 주세요.");
   const competency=yes(b.share_competencies)?await senderCompetencyEmail(a):"";
   const rid=id("R");
   const requestData:Record<string,unknown>={
    request_id:rid,alumni_id:recipient.source_id,
    requester_user_id:a.id,
    requester_name:a.name,
    requester_type:a.role==="alumni"||isGraduateMember(a)?"졸업생":"재학생",
    requester_student_id_or_year:a.studentNo||String(a.graduationYear||""),
    requester_email:a.email,requester_phone:a.mobilePhone||"",
    share_email:String(yes(b.share_email)).toUpperCase(),
    share_phone:String(yes(b.share_phone)).toUpperCase(),
    share_competencies:String(!!competency).toUpperCase(),
    category:text(b.category,40),subject,message:rich.plain,
    message_html:rich.html,
    status:"PENDING",created_at:now(),sent_at:""
   };
   await put("contact_requests",rid,requestData);
   const body=renderPortalMail({kind:"contact",title:"학과 동문 연락 요청",category:"연락 요청",
    bodyHtml:mailParagraph(a.name+"님이 연락을 요청했습니다.")+mailCallout(subject,"contact","문의 제목")+rich.html+competency+
    mailDetails([["답장 이메일",yes(b.share_email)?a.email:""],["회신용 휴대전화",yes(b.share_phone)?a.mobilePhone:""]],"contact"),
    actions:[{href:site+"/alumni/index.html",label:"졸업생 네트워크 보기"}],
    footerNote:"회신 연락처는 요청자가 공유를 허용한 항목만 제공합니다."});
   const sent=await notice("contact","contact_requests",rid,text(recipient.data.email),
    "[빅데이터SW 동문] 새로운 연락 요청",body);
   requestData.status=sent?"SENT":"FAILED";
   requestData.sent_at=sent?now():"";
   await put("contact_requests",rid,requestData);
   if(!sent)throw Error("요청은 저장됐지만 메일 발송에 실패했습니다. 관리자에게 문의해 주세요.");
   return {success:true,message:"연락 요청이 정상적으로 전달되었습니다."};
  }
 case "adminList":{
  await adminOnly(a);
  const view=text(b.view)||"alumni";
  if(view==="alumni")return okay((await allAlumni()).map(r=>{
   const x=cleanProfile(r.data);
   return {...x,email:text(r.data.email),phone:text(r.data.phone),status:text(r.data.status),
    created_at:text(r.data.created_at),career_mail_enabled:consent(r.data.career_mail_enabled),
    alumni_news_mail_enabled:consent(r.data.alumni_news_mail_enabled)};
  }));
  if(view==="jobs"){
   const am=new Map((await allAlumni()).map(r=>[r.source_id,r.data]));
   return okay((await allJobs()).map(r=>{
    const d=cleanJob(r.data,am.get(text(r.data.alumni_id))||{});
    return {...d,status:r.data.status,approved_at:r.data.approved_at,last_mailed_at:r.data.last_mailed_at,
     alumni_name_admin:am.get(text(r.data.alumni_id))?.name||""};
   }));
  }
  if(view==="news"){
   const am=new Map((await allAlumni()).map(r=>[r.source_id,r.data]));
   return okay((await allNews()).map(r=>{
    const d=cleanNews(r.data,am.get(text(r.data.alumni_id))||{});
    return {...d,status:r.data.status,updated_at:r.data.updated_at??null,mail_requested:yes(r.data.mail_requested),
      mail_status:r.data.mail_status,
      target_name_admin:am.get(text(r.data.alumni_id))?.name||"",
      submitter_name_admin:am.get(text(r.data.submitted_by_alumni_id))?.name||text(r.data.submitted_by_alumni_id)};
   }));
  }
  if(view==="requests")return okay((await rows("contact_requests")).map(r=>({
   request_id:r.source_id,alumni_id:r.data.alumni_id,requester_name:r.data.requester_name,
   requester_type:r.data.requester_type,category:r.data.category,subject:r.data.subject,
   status:r.data.status,created_at:r.data.created_at
  })));
  if(view==="mail_logs"){
   const [jobs,news]=await Promise.all([rows("job_mail_logs"),rows("alumni_news_mail_logs")]);
   return okay([...jobs.map(r=>({mail_kind:"채용정보",related_id:r.data.job_ids,
      ...r.data,subject:r.data.subject||"채용정보 Digest"})),
    ...news.map(r=>({mail_kind:"동문소식",related_id:r.data.news_id,...r.data}))]
    .sort((x,y)=>text(y.sent_at).localeCompare(text(x.sent_at))));
  }
  throw Error("관리 목록이 올바르지 않습니다.");
 }
 case "adminNewsEdit":case "adminNewsDelete":case "adminNewsRestore":{
  await adminOnly(a);
  const newsId=text(b.news_id,120);
  if(!newsId||!Object.hasOwn(b,"expected_updated_at")||(b.expected_updated_at!==null&&typeof b.expected_updated_at!=="string"))
   throw Error("등록 정보 또는 수정 버전이 올바르지 않습니다. 새로고침해 주세요.");
  const changes:Record<string,string>={};
  if(action==="adminNewsEdit"){
   if(!b.changes||typeof b.changes!=="object"||Array.isArray(b.changes))throw Error("수정 내용을 입력해 주세요.");
   const patch=b.changes as Record<string,unknown>;
   const limits:Record<string,number>={news_type:40,title:120,content:2000,company:100,job_title:100,organization:100,position_title:100,school_name:100,degree_or_program:100,event_date:10,location:200,relationship:40,external_url:2000};
   for(const [key,max] of Object.entries(limits)){
    if(typeof patch[key]!=="string"||String(patch[key]).trim().length>max)throw Error("수정 항목의 값 또는 길이가 올바르지 않습니다.");
    changes[key]=String(patch[key]).trim();
   }
   if(Object.keys(patch).some(key=>!Object.hasOwn(limits,key)))throw Error("변경할 수 없는 항목입니다.");
   if(!Object.hasOwn(NEWS_LABELS,changes.news_type)||!changes.title||!changes.content)throw Error("소식 종류와 제목, 내용을 입력해 주세요.");
   if(changes.external_url&&!validUrl(changes.external_url))throw Error("유효한 외부 링크를 입력해 주세요.");
   if(changes.event_date){
    const date=new Date(changes.event_date+"T00:00:00.000Z");
    if(!/^\d{4}-\d{2}-\d{2}$/.test(changes.event_date)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==changes.event_date)throw Error("관련 날짜가 올바르지 않습니다.");
   }
   if(changes.news_type==="OBITUARY"&&!["본인","부친","모친","배우자","자녀","조부","조모","장인","장모","기타"].includes(changes.relationship))throw Error("고인과의 관계를 선택해 주세요.");
   if(changes.news_type!=="OBITUARY")changes.relationship="";
  }
  const {data:changed,error}=await admin.rpc("admin_mutate_alumni_news",{
   p_news_id:newsId,p_action:action,p_expected_updated_at:b.expected_updated_at,
   p_actor_user_id:a.id,p_changes:changes
  });
  if(error){console.error("Alumni maintenance",error.code);throw Error("동문소식 처리에 실패했습니다. 새로고침 후 다시 시도해 주세요.");}
  if(changed!==true)throw Error("동문소식이 이미 변경되었거나 처리할 수 없는 상태입니다. 새로고침해 주세요.");
  return {success:true,message:action==="adminNewsEdit"?"동문소식을 수정했습니다.":action==="adminNewsDelete"?"동문소식을 삭제했습니다. 기존 발송 이력은 유지됩니다.":"비공개 상태로 복구했습니다."};
 }
 case "adminHide":case "adminShow":
 case "adminJobHide":case "adminJobPublish":case "adminJobReject":
 case "adminNewsHide":case "adminNewsReject":
 case "adminNewsPublish":{
  await adminOnly(a);
  const isAlumni=action.startsWith("admin")&&!action.includes("Job")&&!action.includes("News");
  const kind=isAlumni?"alumni":action.includes("Job")?"jobs":"alumni_news";
  const key=isAlumni?"alumni_id":kind==="jobs"?"job_id":"news_id";
  const record=await one(kind,text(b[key]));
  if(!record)throw Error("대상 등록 정보를 찾을 수 없습니다.");
  const previousStatus=text(record.data.status);
  if(kind==="alumni_news"&&previousStatus==="DELETED")throw Error("삭제된 동문소식은 복구 후 처리할 수 있습니다.");
  const after=action.includes("Reject")?"REJECTED":action.includes("Hide")?"HIDDEN":"APPROVED";
  if(after==="REJECTED"&&previousStatus!=="PENDING")throw Error("승인 대기 중인 등록만 반려할 수 있습니다.");
  if(after==="HIDDEN"&&!isAlumni&&previousStatus!=="APPROVED")throw Error("공개된 등록만 숨길 수 있습니다.");
  if(kind==="jobs"&&after==="APPROVED"&&!yes(record.data.always_open)&&dateOnly(record.data.deadline)&&dateOnly(record.data.deadline)<today())
   throw Error("마감된 채용공고는 승인할 수 없습니다.");
  if(after==="APPROVED"&&record.data.status==="REJECTED")
   throw Error("반려된 등록은 다시 신청해야 합니다.");
  if(isAlumni){record.data.status=after;for(const field of [...PROFILE_LINK_FIELDS,"profile_links_visible"])delete record.data[field];await put(kind,record.source_id,record.data);}
  else{
   const changes={status:after,updated_at:now(),...(after==="APPROVED"?{approved_at:now(),approved_by:a.id}:{})};
   const {data:changed,error}=await admin.from(PORTAL_TABLES[kind]).update(changes).eq("id",record.source_id).eq("status",previousStatus).select("id").maybeSingle();
   if(error||!changed)throw Error("다른 관리자에 의해 상태가 변경되었거나 저장에 실패했습니다. 새로고침해 주세요.");
  }
  const {error:auditError}=await admin.from("alumni_audit_logs").insert({
   actor_user_id:a.id,action,target_kind:kind,target_id:record.source_id,
   previous_status:previousStatus,new_status:after
  });
  if(auditError)throw Error("ADMIN_AUDIT_WRITE_FAILED");
  return {success:true,message:"상태 변경이 완료되었습니다."};
 }
 case "adminMailPreview":case "adminJobSendMail":case "adminNewsSendMail":{
  await adminOnly(a);
  const kind=action==="adminMailPreview"?text(b.kind):action==="adminJobSendMail"?"jobs":"alumni_news";
  if(!["jobs","alumni_news"].includes(kind))throw Error("발송 종류가 올바르지 않습니다.");
  const record=await one(kind,text(b.record_id));
  if(!record||record.data.status!=="APPROVED"||(kind==="jobs"&&!visibleJob(record.data)))throw Error("승인되어 공개 중인 정보만 발송할 수 있습니다.");
  const groups=selectedGroups(b.groups);
  const recipients=await loadRecipients(kind,record.source_id,groups);
  const token=await fingerprint(recipients,groups,record),counts=mailCounts(recipients,groups);
  const announcement=renderAlumniAnnouncement(kind,record.source_id,record.data);
  const available=recipients.filter(x=>!x.sent&&!x.sending).length;
  if(action==="adminMailPreview")return okay({token,counts,total:recipients.length,available,subject:announcement.subject,html:announcement.html,quota:await quotaPreview(usageKey(),available)});
  if(b.confirmed!==true||b.token!==token)throw Error("발송 대상 또는 게시 내용이 변경되었습니다. 다시 대상 인원을 확인해 주세요.");
  if(!resend)throw Error("메일 발송 설정이 준비되지 않았습니다.");
  return await withMailQuota(admin,usageKey(),available,async()=>{
  const cursor=Number(b.cursor??0);
  if(!Number.isInteger(cursor)||cursor<0||cursor>recipients.length)throw Error("잘못된 발송 위치입니다.");
  // Small bounded batches keep requests within Edge Function limits; no duplicate automatic retries.
  const end=Math.min(cursor+5,recipients.length),batch=recipients.slice(cursor,end);
  const item=record.data,job=kind==="jobs";
  const {subject,html:body}=announcement;
  let sent=0,failed=0;
  for(const person of batch){
   if(person.sent||person.sending)continue;
   // Recheck current visibility and consent just before sending; never mail an opted-out member.
   const latest=await one(kind,record.source_id);
   if(!latest||latest.data.status!=="APPROVED"||latest.data.updated_at!==record.data.updated_at||(job&&!visibleJob(latest.data)))throw Error("게시 상태가 변경되어 발송을 중단했습니다.");
   const eligible=(await loadRecipients(kind,record.source_id,groups)).find(x=>x.email===person.email&&!x.sent&&!x.sending);
   if(!eligible)continue;
   if(await notice(job?"job_item":"news_digest",kind,record.source_id,person.email,subject,body))sent++;else failed++;
  }
  const stamp=now(),status=failed?"PARTIAL_FAILED":"SENT";
  if(sent+failed){
   await put(job?"job_mail_logs":"alumni_news_mail_logs",id("M"),{
    ...(job?{job_ids:record.source_id}:{news_id:record.source_id,news_type:item.news_type}),subject,
    recipient_count:String(sent+failed),sent_count:String(sent),failed_count:String(failed),sent_at:stamp,status,
    target_groups:groups.join("|"),actor_user_id:a.id});
   // Separate column update: never overwrite a concurrent moderation decision.
   const latestRecipients=await loadRecipients(kind,record.source_id,groups);
   const overall=latestRecipients.every(x=>x.sent)?"SENT":latestRecipients.some(x=>x.sent)?"PARTIAL_FAILED":status==="PARTIAL_FAILED"?"FAILED":"WAITING";
   const {error}=job&&!sent?{error:null}:await admin.from(PORTAL_TABLES[kind]).update(job?{last_mailed_at:stamp}:{mail_status:overall}).eq("id",record.source_id);
   if(error)throw Error("발송 기록 상태 저장에 실패했습니다. 재시도 전에 발송 이력을 확인해 주세요.");
  }
  return okay({sent,failed,next_cursor:end,done:end>=recipients.length});
  });
 }
 case "adminRunJobDigest":{
  await adminOnly(a);
  // Legacy bulk action cannot bypass the new recipient preview and confirmation.
  return {success:true,message:"채용정보 관리에서 게시물별 발송 대상을 확인하고 발송해 주세요."};
 }
 case "adminSendCareerConsentInvites":case "adminSendNewsConsentInvites":{
  await adminOnly(a);
  const career=action==="adminSendCareerConsentInvites";
  const key=career?"career_mail_enabled":"alumni_news_mail_enabled";
  const candidates=(await approved()).filter(person=>!text(person.data[key]));
  return await withMailQuota(admin,usageKey(),candidates.length,async()=>{
  let sent=0,failed=0;
  for(const person of candidates){
   const email=text(person.data.email);
   const message="학과 포털 로그인 후 졸업생 네트워크의 내 정보에서 "+(career?"채용공고":"동문소식")+" 메일 수신 여부를 설정해 주세요.";
   if(await notice("consent_"+key,"alumni",person.source_id,email,"[동문 네트워크] 수신 설정 안내",
    renderPortalMail({kind:career?"career":"news",title:"메일 수신 설정 안내",bodyHtml:mailParagraph(person.data.name+"님, 안녕하세요.")+mailParagraph(message),actions:[{href:site+"/alumni/alumni.html",label:"내 정보 수정"}],footerNote:"메일 수신 여부는 언제든지 변경할 수 있습니다."})))sent++;
   else failed++;
  }
  return {success:true,message:"안내 메일 "+sent+"건 발송, "+failed+"건 실패"};
  });
 }
 default:throw Error("지원하지 않는 기능입니다: "+text(action,60));
 }
}
// Only authorized, user-independent published results may be reused.
// No admin, profile-edit or private contact response enters this cache.
const PUBLIC_CACHEABLE=new Set(["list","home","jobs","newsList","careerPublic","homePreview"]);
const CACHE_MS=30000;
const publishedCache=new Map<string,{expires:number,value:unknown}>();
const publishedInFlight=new Map<string,Promise<unknown>>();
async function cachedPublic(action:string,load:()=>Promise<unknown>):Promise<unknown>{
 const hit=publishedCache.get(action);
 if(hit&&hit.expires>Date.now())return hit.value;
 if(publishedInFlight.has(action))return publishedInFlight.get(action)!;
 const pending=load().then(value=>{
  publishedCache.set(action,{expires:Date.now()+CACHE_MS,value});
  return value;
 }).finally(()=>{publishedInFlight.delete(action);});
 publishedInFlight.set(action,pending);
 return pending;
}
Deno.serve(async(request:Request)=>{
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(request.method!=="POST")return err("POST 요청만 허용됩니다.",405);
 const origin=request.headers.get("origin");
 if(origin&&origin!==site)return err("허용되지 않는 사이트입니다.",403);
 let body:Record<string,unknown>;
 try{body=await request.json();}catch{return err("요청 JSON이 올바르지 않습니다.");}
 const action=text(body.action,80);
 if(!action)return err("요청 기능이 지정되지 않았습니다.");
 try{
  if(action==="eventUnsubscribe")return result(await unsubscribeEvent(admin,(body.data as Record<string,unknown>)?.token));
  const a=await actor(request);
  const run=()=>handle(action,(body.data&&typeof body.data==="object"&&!Array.isArray(body.data)?
   body.data:{} ) as Record<string,unknown>,a);
  const data=PUBLIC_CACHEABLE.has(action)?await cachedPublic(action,run):await run();
  if(!PUBLIC_CACHEABLE.has(action)&&!["detail","jobDetail","newsDetail","alumniDetail","alumniJobs","alumniNews","myAlumniProfile"].includes(action))publishedCache.clear();
  return result(data);
 }catch(e){
  const message=text((e as Error)?.message,280)||"요청을 처리하지 못했습니다.";
  const forbidden=/권한|인증|로그인|본인|승인된 포털/.test(message);
  console.error("Alumni API",action,forbidden?"AUTH_ERROR":"ACTION_ERROR");
  return err(message,forbidden?403:400);
 }
});
