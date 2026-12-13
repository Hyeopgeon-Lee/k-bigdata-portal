import {createClient} from "npm:@supabase/supabase-js@2.49.10";
import {githubIdentity} from "./oidc.ts";
const response=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST")return response({ok:false},405);
 if(!await githubIdentity(req))return response({ok:false},401);
 try{
  const raw=await req.text();
  if(raw.length>40000)return response({ok:false},413);
  const payload=JSON.parse(raw);
  if(payload.mode!=="sync"&&payload.mode!=="error")return response({ok:false},400);
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)return response({ok:false},503);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=payload.mode==="sync"
    ?await db.rpc("lunch_sync",{p_week:payload.p_week,p_days:payload.p_days})
    :await db.rpc("lunch_sync_error",{p_detail:String(payload.p_detail||"IMPORT_FAILED").slice(0,100)});
  if(error){console.error("LUNCH_RPC_FAILED",error.code);return response({ok:false},422);}
  return response({ok:true,data});
 }catch{return response({ok:false},400);}
});
