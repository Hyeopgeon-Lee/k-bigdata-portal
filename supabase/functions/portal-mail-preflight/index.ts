import {getMailQuota} from "../_shared/mail-quota.mjs";
const repo="Hyeopgeon-Lee/k-bigdata-portal",workflow=repo+"/.github/workflows/portal-mail-preflight.yml@refs/pull/101/merge",audience="kbigdata-portal-mail-preflight";
function b64url(value:string){
 const normalized=value.replace(/-/g,"+").replace(/_/g,"/");
 const raw=atob(normalized+"=".repeat((4-normalized.length%4)%4));
 return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
export async function githubIdentity(req:Request):Promise<"pull_request"|null>{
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
    claims.ref!=="refs/pull/101/merge"||claims.workflow_ref!==workflow||
    claims.head_ref!=="feature/portal-mail-management-20261211"||claims.base_ref!=="main"||
    claims.event_name!=="pull_request"||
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
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"METHOD_NOT_ALLOWED"},405);
 if(!await githubIdentity(req))return json({error:"UNAUTHORIZED"},401);
 const key=Deno.env.get("RESEND_USAGE_API_KEY")||Deno.env.get("RESEND_API_KEY")||"";
 try{
 const quota=await getMailQuota(key);
 const sender=Deno.env.get("REPORT_FROM_EMAIL")||"noreply@noreply.k-bigdata.kr";
 const sendKeyConfigured=Boolean(Deno.env.get("RESEND_API_KEY"));
 return json({ok:true,usage_verified:true,sender_configured:sendKeyConfigured&&Boolean(sender),send_key_configured:sendKeyConfigured,capacity_for_17:quota.available>=17,daily_cap_valid:quota.daily.limit<=100,monthly_cap_valid:quota.monthly.limit<=3000,send_gate_open:Deno.env.get("PORTAL_CAMPAIGN_SEND_ENABLED")==="true"});
 }catch{return json({ok:false,usage_verified:false,error:"USAGE_UNAVAILABLE"},503);}
});
