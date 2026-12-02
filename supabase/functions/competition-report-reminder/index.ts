import {createClient} from "npm:@supabase/supabase-js@2.49.10";
import {githubIdentity} from "./oidc.ts";
import {withMailQuota,getMailQuota} from "../_shared/mail-quota.mjs";
import {sendCandidate} from "./send.mjs";
const key=Deno.env.get("RESEND_API_KEY")||"";
const from=Deno.env.get("REPORT_FROM_EMAIL")||"noreply@noreply.k-bigdata.kr";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const reply=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
type Candidate={competition_id:string;user_id:string;week_start:string;slot:number;email:string;full_name:string;competition_name:string;due_at:string};
async function rpc(name:string,args:Record<string,unknown>={}){
 const {data,error}=await db.rpc(name,args);if(error)throw Error('DATABASE_ERROR');return data;
}
Deno.serve(async req=>{
 if(req.method!=='POST')return reply({ok:false,error:'METHOD_NOT_ALLOWED'},405);
 const event=await githubIdentity(req);if(!event)return reply({ok:false,error:"NOT_AUTHORIZED"},401);
 let dry=true;try{const b=await req.json();dry=b.dry_run!==false;}catch{return reply({ok:false,error:'INVALID_BODY'},400)}
 if(event!=='schedule'&&!dry)return reply({ok:false,error:'SCHEDULE_ONLY_SENDING'},403);
 try{
  const candidates=(await rpc('competition_reminder_candidates')) as Candidate[];
  if(dry)return reply({ok:true,dry_run:true,candidates:candidates.length});
  if(!candidates.length)return reply({ok:true,candidates:0,sent:0});
  // Shared provider quota mutex plus atomic database claim. Bounded batch duration is below the lock lease.
  const quota=await getMailQuota(key);if(quota.available===0)return reply({ok:false,error:"MAIL_QUOTA_EXHAUSTED"},503);
  const batch=candidates.slice(0,Math.min(12,quota.available)),counts:Record<string,number>={sent:0,failed:0,uncertain:0,skipped:0};
  await withMailQuota(db,key,batch.length,async()=>{
   for(const c of batch){
    const result=await sendCandidate(c,{
     claim:(x:Candidate)=>rpc('competition_reminder_claim',{p_competition:x.competition_id,p_user:x.user_id,p_week:x.week_start,p_slot:x.slot}),
     finish:(id:string,status:string,provider:string|null,error:string|null)=>rpc('competition_reminder_finish',{p_id:id,p_status:status,p_provider:provider,p_error:error}),
     send:async(x:Candidate,mail:{subject:string;text:string;html:string},id:string)=>{
      const email=await rpc('competition_reminder_recipient',{p_id:id});
      if(!email)return {skipped:true,ok:false,status:0,id:null};
      const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'competition-weekly-'+id},body:JSON.stringify({from,to:[email],...mail}),signal:AbortSignal.timeout(6000)});
      const body=await r.json().catch(()=>({}));
      return {ok:r.ok,status:r.status,id:typeof body.id==='string'?body.id:null};
     }
    });
    counts[result]=(counts[result]||0)+1;
   }
  });
  return reply({ok:true,candidates:candidates.length,...counts,remaining:Math.max(0,candidates.length-batch.length)});
 }catch{return reply({ok:false,error:'MAIL_QUOTA_OR_DATABASE_BLOCKED'},503)}
});
