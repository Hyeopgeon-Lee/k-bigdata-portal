// A capability is not a bearer URL. Each object is authorized through user-JWT PostgREST.
const ORIGIN='https://portal.k-bigdata.kr';
const BUCKET='practice-video-pilot-private';
const ID=/^IND-P-[0-9]{4}-R[1-4]-Q(?:00[1-9]|01[0-9]|020)$/;
const JWT=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const HASH=/^[0-9a-f]{64}$/;
const caps={mp4:26214400,vtt:1048576};
const types={mp4:'video/mp4',vtt:'text/vtt; charset=utf-8'};
const common={'Cache-Control':'private, no-store, max-age=0','Pragma':'no-cache','Vary':'Origin, Authorization','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Expose-Headers':'Content-Length, Content-Type'};
function reply(status,origin='',body=null,more={}){return new Response(body,{status,headers:{...common,...(origin===ORIGIN?cors:{}),...more}});}
async function readBounded(res,limit){
 const stream=res.body;if(!stream)throw Error('empty');const reader=stream.getReader(),parts=[];let n=0;
 try{while(true){const x=await reader.read();if(x.done)break;n+=x.value.byteLength;if(n>limit)throw Error('oversize');parts.push(x.value);}}
 finally{await reader.cancel().catch(()=>{});}
 const out=new Uint8Array(n);let offset=0;for(const x of parts){out.set(x,offset);offset+=x.byteLength;}return out;
}
const hex=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
export function createPilotHandler({base,anonKey,serviceKey,fetcher=fetch}){
 const safeBase=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base);
 return async request=>{
  const origin=request.headers.get('origin')||'';
  if(origin!==ORIGIN)return reply(403);
  if(request.method==='OPTIONS')return reply(204,origin);
  if(request.method!=='POST')return reply(405,origin);
  if(!safeBase||!anonKey||!serviceKey)return reply(503,origin);
  const bearer=request.headers.get('authorization')||'';
  if(!bearer.startsWith('Bearer ')||bearer.length>10000||!JWT.test(bearer.slice(7)))return reply(401,origin);
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return reply(400,origin);
  let obj;
  try{const bytes=await readBounded(request,512);obj=JSON.parse(new TextDecoder().decode(bytes));}
  catch{return reply(400,origin);}
  if(!obj||Array.isArray(obj)||Object.keys(obj).sort().join(',')!=='id,kind,version'||typeof obj.id!=='string'||!ID.test(obj.id)||!Number.isInteger(obj.version)||obj.version<1||obj.version>99999||!Object.hasOwn(caps,obj.kind))return reply(400,origin);
  const {id,version,kind}=obj;
  try{
   const auth=await fetcher(base+'/rest/v1/rpc/portal_practice_video_reserve',{method:'POST',headers:{apikey:anonKey,Authorization:bearer,'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify({p_id:id,p_version:version,p_kind:kind}),redirect:'manual',signal:AbortSignal.timeout(6000)});
   if(!auth.ok)return reply(403,origin);
   const meta=JSON.parse(new TextDecoder().decode(await readBounded(auth,2048)));
   if(!meta||meta.version!==version||!Number.isInteger(meta.size_bytes)||meta.size_bytes<1||meta.size_bytes>caps[kind]||typeof meta.sha256!=='string'||!HASH.test(meta.sha256))return reply(403,origin);
   // Canonical id + approved version + fixed suffix; no caller path or signed URL.
   const object=await fetcher(base+'/storage/v1/object/authenticated/'+BUCKET+'/'+id+'/v'+version+'.'+kind,{headers:{apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Cache-Control':'no-store'},redirect:'manual',signal:AbortSignal.timeout(20000)});
   if(!object.ok)return reply(404,origin);
   const bytes=await readBounded(object,meta.size_bytes);
   if(bytes.length!==meta.size_bytes||await hex(bytes)!==meta.sha256)return reply(502,origin);
   // Recheck permission/version after storage read; no second quota reservation.
   const check=await fetcher(base+'/rest/v1/rpc/portal_practice_video_access',{method:'POST',headers:{apikey:anonKey,Authorization:bearer,'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify({p_id:id}),redirect:'manual',signal:AbortSignal.timeout(6000)});
   if(!check.ok)return reply(403,origin);
   const current=JSON.parse(new TextDecoder().decode(await readBounded(check,2048)));
   if(!current||current.version!==version||(kind==='mp4'?current.sha256:current.caption_sha256)!==meta.sha256||(kind==='mp4'?current.size_bytes:current.caption_bytes)!==meta.size_bytes)return reply(403,origin);
   return reply(200,origin,bytes,{'Content-Type':types[kind],'Content-Length':String(bytes.length)});
  }catch{return reply(503,origin);}
 };
}
