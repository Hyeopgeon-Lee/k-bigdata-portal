import {services} from "./services.js?v=20270102-practical-menu-1";
import {readHomePreview,writeHomePreview,invalidateHomePreview,SHORTCUT_TTL} from "./home-preview-cache.mjs?v=20270102-practical-retire-1";
const LEGACY_KEY="kbigdata-portal-ui-v1";
const validIds=new Set(services.map(service=>service.id));
const state={favorites:[],recent:[]};
let userId=null,loaded=false,loadPromise=null,writeQueue=Promise.resolve(),lastLoad=0,revision=0,pendingWrites=0,reconcileNeeded=false;
const home=()=>globalThis.document?.body?.hasAttribute("data-portal-home")===true;
function dirty(){revision++;lastLoad=0;invalidateHomePreview("shortcuts");}
function finishWrite(failed=false){
 pendingWrites--;dirty();reconcileNeeded||=failed;
 if(!pendingWrites&&reconcileNeeded){reconcileNeeded=false;void Promise.resolve(loadPromise).then(()=>load(true));}
}
const identity=()=>globalThis.portalVerifiedUserId;
function useIdentity(id){
 if(userId===id)return;
 userId=id;loaded=false;loadPromise=null;lastLoad=0;revision++;state.favorites=[];state.recent=[];
}
const authorized=()=>!globalThis.portalHomeRevalidating&&globalThis.portalLearning?.read===true&&Date.now()<globalThis.portalLearning.expires;
const canWrite=()=>authorized()&&globalThis.portalLearning?.write===true;
const client=()=>globalThis.portalSupabaseClient;
const notify=()=>window.dispatchEvent(new Event("portal-personal-updated"));
const canonicalServiceId=id=>id==="major-quiz-bigdata"?"major-quiz":id;
function validList(items,limit){return [...new Set((items||[]).map(canonicalServiceId).filter(id=>validIds.has(id)))].slice(0,limit);}
async function load(force=false){
 if(!authorized()||!client()||!identity())return;
 const owner=identity();useIdentity(owner);
 if(loadPromise)return loadPromise;
 if(pendingWrites)return;
 if(!force){
  if(loaded&&(!home()||Date.now()-lastLoad<SHORTCUT_TTL))return;
  const cached=home()?readHomePreview("shortcuts",SHORTCUT_TTL):null;
  if(cached&&Array.isArray(cached.value?.favorites)&&Array.isArray(cached.value?.recent)){
   state.favorites=validList(cached.value.favorites,12);state.recent=validList(cached.value.recent,8);
   loaded=true;lastLoad=cached.at;notify();return;
  }
 }
 const started=revision;
 const promise=(async()=>{
  const [favs,recent]=await Promise.all([
   client().from("user_favorites").select("service_id").eq("user_id",owner).order("created_at",{ascending:false}).limit(13),
   client().from("user_recent_services").select("service_id").eq("user_id",owner).order("last_opened_at",{ascending:false}).limit(9)
  ]);
  if(favs.error||recent.error)throw favs.error||recent.error;
  if(identity()!==owner||userId!==owner||!authorized()||started!==revision||pendingWrites)return;
  state.favorites=validList(favs.data?.map(x=>x.service_id),12);
  state.recent=validList(recent.data?.map(x=>x.service_id),8);
  loaded=true;lastLoad=Date.now();writeHomePreview("shortcuts",{favorites:state.favorites,recent:state.recent});notify();
 })().catch(error=>{
  console.error("Personal services sync failed",error);
  window.dispatchEvent(new Event("portal-personal-error"));
 }).finally(()=>{if(loadPromise===promise)loadPromise=null;});
 loadPromise=promise;return promise;
}
const ownsState=()=>authorized()&&identity()===userId;
export const getFavorites=()=>ownsState()?state.favorites.slice():[];
export const getRecent=()=>ownsState()?state.recent.slice():[];
export const isPersonalLoaded=()=>ownsState()&&loaded;
export function toggleFavorite(id){
 if(!validIds.has(id)||!loaded||!canWrite()||!ownsState())return getFavorites().includes(id);
 const owner=identity();
 const old=state.favorites.slice(),already=old.includes(id);
 if(!already&&old.length>=12)return false;
 dirty();pendingWrites++;
 state.favorites=already?old.filter(item=>item!==id):[id,...old];notify();
 writeQueue=writeQueue.then(async()=>{
  if(!canWrite()||identity()!==owner)return;
  const response=already
   ? await client().from("user_favorites").delete().eq("user_id",owner).in("service_id",id==="major-quiz"?["major-quiz","major-quiz-bigdata"]:[id])
   : await client().from("user_favorites").upsert({user_id:owner,service_id:id,created_at:new Date().toISOString()},{onConflict:"user_id,service_id"});
  if(response.error)throw response.error;
 }).then(()=>finishWrite(),error=>{finishWrite(true);console.error("Favorite update failed",error);window.dispatchEvent(new Event("portal-personal-error"));});
 return !already;
}
function matchService(raw){
 try{
  const url=new URL(raw,location.href);
  if(!["https:","http:"].includes(url.protocol))return null;
  return services.find(service=>{
   const dest=new URL(service.url,location.origin);
   return url.origin===dest.origin&&(!dest.hash||dest.hash===url.hash)&&(url.pathname===dest.pathname||(dest.origin!==location.origin&&url.pathname.startsWith(dest.pathname.endsWith("/")?dest.pathname:dest.pathname+"/")));
  })||null;
 }catch{return null;}
}
const recorded=new Map();
export function recordService(id){
 if(!validIds.has(id)||!canWrite())return;
 const owner=identity();
 if(!owner)return;
 useIdentity(owner);
 const dedupeKey="kbigdata:recent:"+owner+":"+id;
 let previous=recorded.get(dedupeKey)||0;
 try{previous=Math.max(previous,Number(sessionStorage.getItem(dedupeKey)||0));}catch{}
 if(Date.now()-previous<60000)return;
 const openedAt=Date.now();
 recorded.set(dedupeKey,openedAt);
 try{sessionStorage.setItem(dedupeKey,String(openedAt));}catch{}
 dirty();pendingWrites++;
 state.recent=[id,...state.recent.filter(v=>v!==id)].slice(0,8);notify();
 writeQueue=writeQueue.then(async()=>{
  const payload={user_id:owner,service_id:id,last_opened_at:new Date(openedAt).toISOString()};
  let previousError=null;
  for(let attempt=0;attempt<3;attempt++){
   if(!canWrite()||identity()!==owner)return;
   try{
    const {error}=await client().from("user_recent_services")
      .upsert(payload,{onConflict:"user_id,service_id"});
    if(!error)return;
    previousError=error;
    const transient=[429,502,503,504].includes(Number(error.status||0))||
      /(?:gateway|timeout|fetch failed|network)/i.test(error.message||"");
    if(!transient)break;
   }catch(error){previousError=error;}
   if(attempt<2)await new Promise(resolve=>setTimeout(resolve,350*Math.pow(2,attempt)+Math.random()*400));
  }
  throw previousError||Error("RECENT_SERVICE_SAVE_FAILED");
 }).then(()=>finishWrite(),error=>{
  finishWrite(true);
  if(recorded.get(dedupeKey)===openedAt){recorded.delete(dedupeKey);try{if(Number(sessionStorage.getItem(dedupeKey))===openedAt)sessionStorage.removeItem(dedupeKey);}catch{}}
  console.error("Recent service save failed",error);
  window.dispatchEvent(new Event("portal-personal-error"));
 });
}
export async function importLegacyShortcuts(){
 if(!canWrite())throw Error("읽기 전용 계정은 가져올 수 없습니다.");
 await writeQueue;
 await load(true);
 const owner=identity();
 if(!owner||!ownsState()||!loaded||!canWrite())throw Error("LOGIN_REQUIRED");
 let value;
 try{value=JSON.parse(globalThis.localStorage.getItem(LEGACY_KEY)||"null");}catch{}
 const favorites=validList(value?.favorites,12),recent=validList(value?.recent,8);
 if(!favorites.length&&!recent.length)return 0;
 const newFaves=favorites.filter(id=>!state.favorites.includes(id)).slice(0,12-state.favorites.length);
 const newRecent=recent.filter(id=>!state.recent.includes(id));
 dirty();
 const results=await Promise.all([
  newFaves.length?client().from("user_favorites").upsert(newFaves.map(service_id=>({user_id:owner,service_id})),{onConflict:"user_id,service_id"}):Promise.resolve({error:null}),
  newRecent.length?client().from("user_recent_services").upsert(newRecent.map(service_id=>({user_id:owner,service_id})),{onConflict:"user_id,service_id"}):Promise.resolve({error:null})
 ]);
 dirty();
 const issue=results.find(x=>x.error)?.error;
 if(issue)throw issue;
 await load(true);
 return newFaves.length+newRecent.length;
}
export function initRecentTracking(){
 async function onReady(){
  if(document.querySelector("#favorite-services")||document.querySelector("[data-favorite]")||/\/services\.html$/.test(location.pathname))await load();
  const current=matchService(location.href);
  if(current)recordService(current.id);
 }
 window.addEventListener("portal-learning-ready",()=>void onReady());
 if(home()){
  window.addEventListener("portal-home-revalidated",()=>void load(true));
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)void load();});
 }
 if(authorized())void onReady();
 document.addEventListener("click",event=>{
  const target=event.target;
  if(!(target instanceof Element))return;
  const anchor=target.closest("a[href]");
  if(!anchor)return;
  const service=matchService(anchor.href);
  if(service){
   if(new URL(service.url,location.href).origin!==location.origin)recordService(service.id);
   if(location.hostname==="portal.k-bigdata.kr"&&typeof window.gtag==="function")
    window.gtag("event","portal_service_open",{service_key:service.id,page_context:document.documentElement.dataset.portalPage||"unknown"});
  }
 });
}
