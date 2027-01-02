// Pilot media exists only in ephemeral browser Blob URLs. No R2 cookie or network request.
const MARKER='portal-private-media-session';
export function markMediaSession(storage){try{storage.setItem(MARKER,'1');}catch{}}
export async function endMediaSession({storage,notify=()=>{}}={}){
 let closed=true;try{notify();}catch{closed=false;}
 try{storage?.removeItem(MARKER);}catch{closed=false;}
 return closed;
}
export async function revokePortalLogout({client,endMedia}){
 // Start local media cleanup without delaying either server-side revocation.
 const media=Promise.resolve().then(endMedia).catch(()=>false);
 let portal=false,auth=false;
 try{const r=await client.rpc('revoke_portal_session');portal=!!r&&!r.error&&r.data!==false;}catch{}
 try{const r=await client.auth.signOut();auth=!!r&&!r.error;}catch{}
 return {portal,auth,media:await media};
}
