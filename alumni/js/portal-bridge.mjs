/* Preserve portal authentication on the embedded Alumni Network pages.
 * Supabase Edge Functions now enforce member ownership and administrator permissions.
 */
import {createClient} from "https://esm.sh/@supabase/supabase-js@2.119.0?bundle";

const client=createClient(
  "https://zjsindkakjfzmjgrkaou.supabase.co",
  "sb_publishable_g8oFA9J2ZFiBc-86wa2Pew_7DzoCZab",
  {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,
    storageKey:"kbigdata-portal-auth-v1"}}
);
window.alumniPortalClient=client;
function redirectToPortal(signedOut=false){
 // Keep protected content inaccessible and use the existing portal login.
 // A fixed same-origin destination avoids an untrusted return URL or redirect loop.
 document.documentElement.dataset.alumniPortalAuth="blocked";
 window.alumniPortalMember=null;
 // Only the alumni landing page gets a fixed QR return destination.
 // Other failures (especially denied permissions) retain the portal fallback.
 if(signedOut&&["/alumni/","/alumni/index.html"].includes(location.pathname)){
  location.replace(new URL("../../qr.html?service=alumni",import.meta.url).href);
  return;
 }
 location.replace(new URL("../../index.html",import.meta.url).href);
}
async function authorize(){
 try{
  const {data:{user},error:userError}=await client.auth.getUser();
  if(userError||!user){redirectToPortal(!user);return;}
  // Use the shared server-owned session and profile bootstrap.
  const {data:bootstrap,error:bootstrapError}=await client.rpc("portal_bootstrap");
  if(bootstrapError||bootstrap?.access?.read!==true){redirectToPortal();return;}
  const profile=bootstrap.profile;
  if(profile?.approval_status!=="approved"){redirectToPortal();return;}
  if(document.documentElement.hasAttribute("data-alumni-requires-admin")&&bootstrap.admin!==true){
   redirectToPortal();return;
  }
  const label=document.getElementById("alumni-portal-member");
  if(label)label.textContent=profile.full_name||"이름 미등록";
  const sourceId=(profile.signup_type==="alumni"||["graduated","early_employment"].includes(profile.enrollment_status))?profile.alumni_source_id:null;
  if(sourceId){
   for(const selector of ["#lookup-id","#job-alumni-id","#news-alumni-id"]){
    const field=document.querySelector(selector);
    if(field&&!field.value)field.value=sourceId;
   }
  }
  // Expose only the signed-in member's minimum identity fields.
  window.alumniPortalMember={name:profile.full_name||"",email:user.email||"",
   graduationYear:profile.graduation_year||null,alumniId:sourceId||null,
   eligibleForAlumni:(profile.signup_type==="alumni"||profile.signup_type==="student")&&(
    profile.enrollment_status==="graduated"||(profile.enrollment_status==="early_employment"&&!!sourceId))};
  document.documentElement.dataset.alumniPortalAuth="approved";
 }catch(error){
  console.error("Alumni portal bridge unavailable",error?.code||"unknown");
  redirectToPortal();
 }
}
window.alumniPortalReady=authorize();
await window.alumniPortalReady;
let lastCheck=Date.now();
window.addEventListener("pageshow",event=>{if(event.persisted){document.documentElement.style.visibility="hidden";void authorize().finally(()=>{document.documentElement.style.visibility="";});}});
document.addEventListener("visibilitychange",()=>{
 if(!document.hidden&&document.documentElement.dataset.alumniPortalAuth==="approved"&&Date.now()-lastCheck>=60000){
  lastCheck=Date.now();
  client.auth.getUser().then(({data,error})=>{if(error||!data.user)redirectToPortal(!data.user);})
   .catch(()=>redirectToPortal());
 }
});
