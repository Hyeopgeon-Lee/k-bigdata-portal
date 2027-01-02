// Private media binding only. Never log a JWT, Cookie, object key or response body.
const ID=/^IND-P-[0-9]{4}-R[1-4]-Q(?:00[1-9]|01[0-9]|020)$/;
const SHA=/^[a-f0-9]{64}$/;
const COOKIE='__Host-portal_media';
const TTL=300;
const enc=new TextEncoder(), dec=new TextDecoder();
const b64u=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function unb64u(s){if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s))throw Error('invalid');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));}
function validEnv(env){
 try{return new URL(env.PORTAL_ORIGIN).origin===env.PORTAL_ORIGIN&&env.PORTAL_ORIGIN.startsWith('https://')&&new URL(env.MEDIA_ORIGIN).origin===env.MEDIA_ORIGIN&&env.MEDIA_ORIGIN.startsWith('https://')&&new URL(env.SUPABASE_URL).origin===env.SUPABASE_URL&&env.SUPABASE_URL.startsWith('https://')&&!!env.SUPABASE_PUBLISHABLE_KEY&&!!env.MEDIA&&!!env.MEDIA_QUOTA&&unb64u(env.MEDIA_COOKIE_KEY).length===32;}catch{return false;}
}
function headers(origin){
 const h=new Headers({'Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Pragma':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'Vary':'Origin'});
 if(origin){h.set('Access-Control-Allow-Origin',origin);h.set('Access-Control-Allow-Credentials','true');h.set('Access-Control-Expose-Headers','Accept-Ranges, Content-Range, Content-Length, ETag');}
 return h;
}
function response(status,origin,body=null,extra={}){
 const h=headers(origin);for(const [k,v] of Object.entries(extra))h.set(k,String(v));return new Response(body,{status,headers:h});
}
function cookieHeader(token,seconds){return COOKIE+'='+token+'; Path=/; Max-Age='+seconds+'; Secure; HttpOnly; SameSite=Strict';}
function getCookie(request){const found=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));if(found.length!==1)return null;const v=found[0].slice(COOKIE.length+1);return v.length<=3800?v:null;}
function bearer(request){
 const m=/^Bearer ([A-Za-z0-9._-]{10,3000})$/.exec(request.headers.get('Authorization')||'');return m?m[1]:null;
}
// The decoded expiration is a ceiling only. Signature and claims are
// validated by the Supabase gateway on every authorization RPC.
function jwtExpiry(jwt){
 try{const chunks=jwt.split('.');if(chunks.length!==3)return 0;const {exp}=JSON.parse(dec.decode(unb64u(chunks[1])));return Number.isSafeInteger(exp)?exp:0;}catch{return 0;}
}
async function key(env){return crypto.subtle.importKey('raw',unb64u(env.MEDIA_COOKIE_KEY),'AES-GCM',false,['encrypt','decrypt']);}
async function seal(env,value){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('portal-media-v1')},await key(env),enc.encode(JSON.stringify(value)));
 return b64u(iv)+'.'+b64u(cipher);
}
async function unseal(env,token){
 try{const pieces=token.split('.');if(pieces.length!==2)return null;const iv=unb64u(pieces[0]);if(iv.length!==12)return null;
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode('portal-media-v1')},await key(env),unb64u(pieces[1]));
  const x=JSON.parse(dec.decode(plain));if(!ID.test(x.id)||!Number.isSafeInteger(x.version)||x.version<1||!Number.isSafeInteger(x.exp)||x.exp<=Math.floor(Date.now()/1000)||typeof x.jwt!=='string'||x.jwt.length>3000||jwtExpiry(x.jwt)<x.exp)return null;return x;
 }catch{return null;}
}
function validMeta(m,id){
 return !!m&&m.id===id&&Number.isSafeInteger(m.version)&&m.version>=1&&m.version<=99999&&SHA.test(m.sha256)&&Number.isSafeInteger(m.size_bytes)&&m.size_bytes>=1&&m.size_bytes<=104857600&&Number.isSafeInteger(m.duration_ms)&&m.duration_ms>=1&&m.duration_ms<=600000&&
 ((m.caption_sha256==null&&m.caption_bytes==null)||(SHA.test(m.caption_sha256)&&Number.isSafeInteger(m.caption_bytes)&&m.caption_bytes>=1&&m.caption_bytes<=1048576));
}
async function authorize(env,jwt,id,fetcher){
 if(jwtExpiry(jwt)<=Math.floor(Date.now()/1000))return null;
 const res=await fetcher(env.SUPABASE_URL+'/rest/v1/rpc/portal_practice_video_access',{method:'POST',headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+jwt,'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify({p_id:id}),redirect:'manual',signal:AbortSignal.timeout(6000)});
 if(res.status===401||res.status===403)return null;if(!res.ok)throw Error('authorization unavailable');
 const metadata=await res.json();return validMeta(metadata,id)?metadata:null;
}
function parseRange(header,size){
 if(header===null)return null;
 const match=/^bytes=(\d{0,16})-(\d{0,16})$/.exec(header);
 if(!match||(!match[1]&&!match[2]))return false;
 let start,end;
 if(!match[1]){const n=Number(match[2]);if(!Number.isSafeInteger(n)||n===0)return false;start=Math.max(0,size-n);end=size-1;}
 else{start=Number(match[1]);end=match[2]?Number(match[2]):size-1;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||end<start)return false;end=Math.min(end,size-1);}
 return {start,end,length:end-start+1};
}
function mediaInfo(meta,type){
 const caption=type==='captions',sha=caption?meta.caption_sha256:meta.sha256,size=caption?meta.caption_bytes:meta.size_bytes;
 if(!sha||!size)return null;
 return {key:'private-practice/'+meta.id+'/v'+meta.version+'/'+sha+(caption?'.vtt':'.mp4'),sha,size,mime:caption?'text/vtt; charset=utf-8':'video/mp4'};
}
function objectMatches(obj,info){return obj&&obj.size===info.size&&obj.customMetadata?.sha256===info.sha;}
export class PrivateVideoWorker {
 constructor(env,fetcher=fetch){this.env=env;this.fetcher=fetcher;}
 async handle(req){
  const env=this.env;
  if(!validEnv(env))return response(503,null);
  const origin=req.headers.get('Origin');
  // Even a same-site request must be generated by the exact HTTPS portal origin.
  if(origin!==env.PORTAL_ORIGIN)return response(403,null);
  try{
   const url=new URL(req.url);
   if(url.origin!==env.MEDIA_ORIGIN||url.search||url.hash)return response(400,origin);
   if(req.method==='OPTIONS'){
    const target=/^\/(session(?:\/end)?|(?:video|captions)\/IND-P-[0-9]{4}-R[1-4]-Q(?:00[1-9]|01[0-9]|020)\/v[1-9][0-9]{0,4})$/.test(url.pathname);
    const method=req.headers.get('Access-Control-Request-Method');
    const requested=(req.headers.get('Access-Control-Request-Headers')||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
    if(!target||!['GET','HEAD','POST'].includes(method)||requested.some(x=>!['authorization','content-type','range','if-range'].includes(x)))return response(403,origin);
    return response(204,origin,null,{'Access-Control-Allow-Methods':'GET, HEAD, POST','Access-Control-Allow-Headers':'Authorization, Content-Type, Range, If-Range','Access-Control-Max-Age':'0'});
   }
   if(url.pathname==='/session/end'&&req.method==='POST')return response(204,origin,null,{'Set-Cookie':cookieHeader('',0)});
   if(url.pathname==='/session'&&req.method==='POST'){
    const jwt=bearer(req);if(!jwt)return response(401,origin);
    if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||'')||Number(req.headers.get('Content-Length')||0)>256)return response(400,origin);
    const reader=req.body?.getReader();if(!reader)return response(400,origin);let bytes=0;const chunks=[];for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>256){await reader.cancel();return response(400,origin);}chunks.push(value);}const raw=dec.decode(Uint8Array.from(chunks.flatMap(x=>Array.from(x))));
    let obj;try{obj=JSON.parse(raw);}catch{return response(400,origin);}
    if(!obj||Object.keys(obj).length!==1||typeof obj.id!=='string'||!ID.test(obj.id))return response(400,origin);
    const meta=await authorize(env,jwt,obj.id,this.fetcher);if(!meta)return response(403,origin);
    const now=Math.floor(Date.now()/1000),exp=Math.min(now+TTL,jwtExpiry(jwt)-1);
    if(exp<=now)return response(401,origin);
    const token=await seal(env,{jwt,id:obj.id,version:meta.version,exp});if(token.length>3800)return response(401,origin);
    return response(200,origin,JSON.stringify({video:'/video/'+meta.id+'/v'+meta.version,captions:meta.caption_sha256?'/captions/'+meta.id+'/v'+meta.version:null,expires_at:exp,duration_ms:meta.duration_ms}),{'Content-Type':'application/json','Set-Cookie':cookieHeader(token,exp-now)});
   }
   const parts=/^\/(video|captions)\/(IND-P-[0-9]{4}-R[1-4]-Q(?:00[1-9]|01[0-9]|020))\/v([1-9][0-9]{0,4})$/.exec(url.pathname);
   if(!parts)return response(404,origin);
   if(!['GET','HEAD'].includes(req.method))return response(405,origin,null,{'Allow':'GET, HEAD'});
   const token=getCookie(req),session=token?await unseal(env,token):null;
   const version=Number(parts[3]);
   if(!session||session.id!==parts[2]||session.version!==version)return response(403,origin);
   const meta=await authorize(env,session.jwt,session.id,this.fetcher);
   if(!meta||meta.version!==version)return response(403,origin);
   const info=mediaInfo(meta,parts[1]);if(!info)return response(404,origin);
   // Reserve worst-case read operations before object access (HEAD + GET).
   const budget=Number(env.MEDIA_MONTHLY_READ_BUDGET||0);
   if(!Number.isSafeInteger(budget)||budget<=0||budget>1000000)return response(503,origin);
   const quota=env.MEDIA_QUOTA.get(env.MEDIA_QUOTA.idFromName('monthly-read-budget'));
   const reserve=await quota.fetch('https://quota.internal/reserve',{method:'POST',body:JSON.stringify({count:req.method==='HEAD'?1:2,budget}),headers:{'Content-Type':'application/json'}});
   if(reserve.status!==200)return response(reserve.status===429?429:503,origin);
   const head=await env.MEDIA.head(info.key);if(!objectMatches(head,info))return response(404,origin);
   const etag=head.httpEtag||'"'+head.etag+'"';
   const actualRange=req.headers.get('If-Range')&&req.headers.get('If-Range')!==etag?null:req.headers.get('Range');
   const range=parseRange(actualRange,info.size);
   const extra={'Accept-Ranges':'bytes','Content-Type':info.mime,'Content-Length':range?range.length:info.size,'ETag':etag,'Content-Disposition':'inline'};
   if(range===false)return response(416,origin,null,{'Content-Range':'bytes */'+info.size,'Accept-Ranges':'bytes','Content-Length':'0'});
   if(range)extra['Content-Range']='bytes '+range.start+'-'+range.end+'/'+info.size;
   const status=range?206:200;
   if(req.method==='HEAD')return response(status,origin,null,extra);
   const stored=await env.MEDIA.get(info.key,{...(range?{range:{offset:range.start,length:range.length}}:{}),onlyIf:{etagMatches:head.etag}});
   if(!objectMatches(stored,info)||stored.etag!==head.etag||!stored.body)return response(404,origin);
   return response(status,origin,stored.body,extra);
  }catch{
   // Intentionally generic. No tokens, IDs, paths, database errors or stack traces.
   return response(503,origin);
  }
 }
}
// Aggregate only; no user IDs, content IDs, IPs or per-view tracking. Account
// usage by other resources is not visible here; set a conservative approved
// allocation after verifying the provider billing window and account quota.
export class MediaQuota {
 constructor(state){this.state=state;}
 async fetch(req){
  try{
   if(req.method!=='POST'||new URL(req.url).pathname!=='/reserve')return new Response(null,{status:404});
   const {count,budget}=await req.json();
   if(![1,2].includes(count)||!Number.isSafeInteger(budget)||budget<=0||budget>1000000)return new Response(null,{status:503});
   const month=new Date().toISOString().slice(0,7);
   const allowed=await this.state.storage.transaction(async txn=>{
    const row=await txn.get('aggregate');
    const used=row?.month===month?row.used:0;
    if(!Number.isSafeInteger(used)||used<0||used+count>budget)return false;
    await txn.put('aggregate',{month,used:used+count});return true;
   });
   return new Response(null,{status:allowed?200:429});
  }catch{return new Response(null,{status:503});}
 }
}
export default {fetch:(req,env)=>new PrivateVideoWorker(env).handle(req)};
export {parseRange};
