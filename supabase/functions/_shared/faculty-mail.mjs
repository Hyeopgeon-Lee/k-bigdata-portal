import {withMailQuota} from "./mail-quota.mjs";

// Exact verified service-side recipient list; never accept an address from a browser.
export async function facultyRecipients(db,kind,eventAt){
  const args={p_kind:kind};
  if(eventAt)args.p_event_at=eventAt;
  const {data,error}=await db.rpc("faculty_mail_recipients",args);
  if(error||!Array.isArray(data))throw Error("FACULTY_RECIPIENTS_UNAVAILABLE");
  return data;
}
// Serial delivery: duplicate claims are handled by each existing per-recipient log.
// Check the current recipient list again after acquiring the quota lock.
export async function sendFacultyMail(db,key,kind,recipient,send,eventAt){
  const usageKey=typeof Deno!=="undefined"?(Deno.env.get("RESEND_USAGE_API_KEY")||key):key;
  return withMailQuota(db,usageKey,1,async()=>{
    const current=await facultyRecipients(db,kind,eventAt);
    if(!current.some(r=>r.email===recipient.email))return "disabled";
    return send();
  });
}
export async function facultyIdempotency(base,email,legacy=false){
  if(legacy)return base;
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(email));
  return base+"-"+Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("").slice(0,32);
}
