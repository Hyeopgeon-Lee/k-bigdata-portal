import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const edge=read("supabase/functions/alumni-network-api/index.ts");
const sql=read("supabase/migrations/20261223120000_admin_alumni_news_maintenance.sql");
const start=edge.indexOf(' case "adminNewsEdit":case "adminNewsDelete":case "adminNewsRestore":');
const end=edge.indexOf(' case "adminHide":case "adminShow":',start);
assert(start>=0&&end>start);
const src=stripTypeScriptTypes("async function handle(action,b,a){switch(action){"+edge.slice(start,end)+"}}");
const labels={OTHER:"기타",OBITUARY:"부고"};
const text=(v,max=2000)=>String(v??"").trim().slice(0,max);
const validUrl=v=>{try{return ["http:","https:"].includes(new URL(v).protocol)}catch{return false}};
function harness(changed=true,error=null){
 const calls=[];
 const admin={rpc:async(name,args)=>{calls.push({name,args});return {data:changed,error}}};
 const only=async a=>{if(!a.isAdmin)throw Error("권한 없음")};
 const handle=new Function("admin","adminOnly","text","NEWS_LABELS","validUrl", src+"\nreturn handle;")(admin,only,text,labels,validUrl);
 return {handle,calls};
}
const a={id:"test-actor",isAdmin:true},other={id:"other",isAdmin:false};
const patch={news_type:"OTHER",title:"수정 제목",content:"내용",company:"",job_title:"",organization:"",position_title:"",school_name:"",degree_or_program:"",event_date:"",location:"",relationship:"",external_url:""};
const args={news_id:"TEST-NEWS",expected_updated_at:"v1",changes:patch};
test("admin access required for all mutations",async()=>{
 for(const action of ["adminNewsEdit","adminNewsDelete","adminNewsRestore"]){const h=harness();await assert.rejects(h.handle(action,args,other),/권한/);assert.equal(h.calls.length,0)}
});
test("edit sends explicit fields and record version, not identity or mail state",async()=>{
 const h=harness();const result=await h.handle("adminNewsEdit",args,a);
 assert.equal(result.success,true);assert.equal(h.calls.length,1);
 assert.deepEqual(h.calls[0],{name:"admin_mutate_alumni_news",args:{p_news_id:"TEST-NEWS",p_action:"adminNewsEdit",p_expected_updated_at:"v1",p_actor_user_id:a.id,p_changes:patch}});
});
test("reject invalid, malformed or privileged edits",async()=>{
 for(const x of [{title:" "},{title:"a".repeat(121)},{content:"a".repeat(2001)},{external_url:"javascript:alert(1)"},{event_date:"2026-02-30"},{news_type:"BOGUS"},{news_type:"OBITUARY"},{mail_status:"SENT"},{subject_user_id:"other"}]){
  const h=harness();await assert.rejects(h.handle("adminNewsEdit",{...args,changes:{...patch,...x}},a));assert.equal(h.calls.length,0);
 }
 for(const action of ["adminNewsEdit","adminNewsDelete","adminNewsRestore"]){const h=harness();await assert.rejects(h.handle(action,{news_id:args.news_id,changes:patch},a));assert.equal(h.calls.length,0);}
});
test("delete and restore use versioned RPC and no mail sends",async()=>{
 const h=harness();for(const action of ["adminNewsDelete","adminNewsRestore"]){assert.equal((await h.handle(action,args,a)).success,true);}
 assert.deepEqual(h.calls.map(x=>x.args.p_action),["adminNewsDelete","adminNewsRestore"]);
 assert(h.calls.every(x=>Object.keys(x.args.p_changes).length===0));
 const stale=harness(false);await assert.rejects(stale.handle("adminNewsDelete",args,a),/새로고침/);
});
test("database contract: lock, compare version, preserve rows and mail data, audit atomically, restrict role",()=>{
 assert.match(sql,/for update/i);assert.match(sql,/v_version is distinct from p_expected_updated_at/i);
 assert.match(sql,/then 'DELETED'/);assert.match(sql,/v_after := 'HIDDEN'/);
 assert.doesNotMatch(sql,/delete from|mail_status\s*=|subject_user_id\s*=|author_user_id\s*=/i);
 assert.match(sql,/insert into public\.alumni_audit_logs/i);
 assert.match(sql,/revoke all on function[\s\S]*from public, anon, authenticated/i);
 assert.match(sql,/grant execute on function[\s\S]*to service_role/i);
 assert.match(edge,/previousStatus==="DELETED"/);
 assert.match(edge,/row\.data\.status!=="APPROVED"/);
});
