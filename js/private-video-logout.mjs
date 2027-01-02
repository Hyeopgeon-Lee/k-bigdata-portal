// No identifiers or tokens persisted. Marker avoids contacting the staged
// media hostname for users who never attempted a video session.
const MARKER='portal-private-media-session';
const END='https://video.k-bigdata.kr/session/end';
export function markMediaSession(storage){try{storage.setItem(MARKER,'1');}catch{}}
export async function endMediaSession({storage,fetcher=fetch,secure=true,notify=()=>{}}={}){
 try{notify();}catch{}
 let needed=false;try{needed=storage.getItem(MARKER)==='1';}catch{needed=true;}
 if(!needed||!secure)return true;
 try{
  const r=await fetcher(END,{method:'POST',credentials:'include',cache:'no-store',keepalive:true,signal:AbortSignal.timeout(3000)});
  if(!r.ok)return false;
  try{storage.removeItem(MARKER);}catch{}
  return true;
 }catch{return false;}
}
export async function revokePortalLogout({client,endMedia}){
 // Start media cleanup without delaying either server-side revocation.
 const media=Promise.resolve().then(endMedia).catch(()=>false);
 let portal=false,auth=false;
 try{const r=await client.rpc('revoke_portal_session');portal=!!r&&!r.error&&r.data!==false;}catch{}
 try{const r=await client.auth.signOut();auth=!!r&&!r.error;}catch{}
 return {portal,auth,media:await media};
}
