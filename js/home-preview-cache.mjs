// Only display summaries, never credentials, profiles or authorization decisions.
// A tab-local entry is usable only after the server has verified the same account.
export const HOME_CACHE_KEY="kbigdata:home-preview:v1";
export const SHORTCUT_TTL=5*60*1000;
export const DAILY_TTL=60*1000;
export const ROLE_PREVIEW_TTL=5*60*1000;
export function verifiedScope(win=globalThis,now=Date.now()){
 const ctx=win.portalVerifiedContext,access=win.portalLearning,p=ctx?.profile;
 if(win.portalHomeRevalidating||access?.read!==true||!Number.isFinite(access.expires)||access.expires<=now||
    !ctx?.user?.id||ctx.user.id!==win.portalVerifiedUserId||p?.approval_status!=="approved")return null;
 return JSON.stringify([ctx.user.id,ctx.isAdmin===true,p.signup_type,p.academic_year,p.enrollment_status,access.write===true]);
}
const storage=()=>globalThis.sessionStorage;
function read(store){
 try{return JSON.parse(store().getItem(HOME_CACHE_KEY)||"null");}catch{return null;}
}
function write(value,store){
 try{store().setItem(HOME_CACHE_KEY,JSON.stringify(value));}catch{/* Storage disabled: use network. */}
}
export function clearHomePreviewCache(store=storage){
 try{store().removeItem(HOME_CACHE_KEY);}catch{}
}
export function prepareHomePreviewCache({win=globalThis,store=storage}={}){
 const scope=verifiedScope(win);
 if(!scope||read(store)?.scope!==scope)clearHomePreviewCache(store);
}
export function readHomePreview(key,ttl,{win=globalThis,store=storage,now=Date.now()}={}){
 const scope=verifiedScope(win,now),snapshot=read(store),entry=snapshot?.entries?.[key];
 if(!scope||snapshot?.scope!==scope||!entry||!Number.isFinite(entry.at)||entry.at>now||now-entry.at>=ttl)return null;
 return {at:entry.at,value:entry.value};
}
export function writeHomePreview(key,value,{win=globalThis,store=storage,now=Date.now()}={}){
 const scope=verifiedScope(win,now);
 if(!scope)return;
 const old=read(store),entries=old?.scope===scope&&old.entries&&typeof old.entries==="object"?old.entries:{};
 // Limit the cache to the two defined preview formats.
 let summary;
 if(key==="shortcuts"&&Array.isArray(value?.favorites)&&Array.isArray(value?.recent)){
  const ids=(list,limit)=>list.filter(id=>typeof id==="string"&&/^[a-z0-9-]{1,80}$/.test(id)).slice(0,limit);
  summary={favorites:ids(value.favorites,12),recent:ids(value.recent,8)};
 }else if(key==="daily"&&typeof value?.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value.day)&&Number.isInteger(value.count)&&value.count>=0&&value.count<=2){
  summary={day:value.day,count:value.count,...(value.source==="active-rounds"?{source:"active-rounds"}:{}),latest_id:typeof value.latest_id==="string"&&/^IND-P-\d{4}-R[1-4]-Q(?:00[1-9]|01[0-9]|020)$/.test(value.latest_id)?value.latest_id:null};
 }else return;
 write({scope,entries:{...entries,[key]:{at:now,value:summary}}},store);
}
export function invalidateHomePreview(key,{store=storage}={}){
 const snapshot=read(store);
 if(!snapshot?.entries||!Object.hasOwn(snapshot.entries,key))return;
 delete snapshot.entries[key];
 write(snapshot,store);
}
export function homeStudent(win=globalThis){
 if(!verifiedScope(win))return false;
 const {profile:p,isAdmin}=win.portalVerifiedContext;
 return !isAdmin&&p.signup_type==="student"&&p.enrollment_status!=="graduated"&&[1,2].includes(Number(p.academic_year));
}
export function homeAlumni(win=globalThis){
 if(!verifiedScope(win))return false;
 const {profile:p,isAdmin}=win.portalVerifiedContext;
 return !isAdmin&&(p.signup_type==="alumni"||p.enrollment_status==="graduated");
}
