import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {qrService,qrAllowed,qrEntryURL} from "../js/portal-qr.mjs";
const origin="https://portal.k-bigdata.kr";
const cases={lunch:"/lunch.html",help:"/help.html",alumni:"/alumni/index.html",room:"/room.html"};
test("permanent, safe QR destinations",()=>{
  for(const [id,path] of Object.entries(cases)){
    const url=qrEntryURL(origin,id);
    assert.equal(url,origin+"/qr.html?service="+id);
    assert.equal(qrService(url).path,path);
    assert.equal(qrService(url+"&next=https://evil.test").path,path);
  }
  for(const suffix of ["","?service=unknown","?service=__proto__","?service=constructor","?service=//evil.test","?service=https%3A%2F%2Fevil.test","?service=%3Cscript%3E","?service=help&service=room"]){
    assert.equal(qrService(origin+"/qr.html"+suffix),null,suffix);
  }
  assert.equal(qrService(origin+"/index.html?service=help"),null);
  assert.equal(qrEntryURL(origin,"toString"),null);
});
test("QR policy does not grant new access",()=>{
  for(const id of Object.keys(cases)){
    const service=qrService(qrEntryURL(origin,id));
    assert.equal(qrAllowed(service,{read:false,write:true},true),false);
    assert.equal(qrAllowed(service,{read:true,write:true},false),true);
    assert.equal(qrAllowed(service,{read:true,write:false},false),id==="alumni");
    assert.equal(qrAllowed(service,{read:true,write:false},true),id!=="help"&&id!=="lunch");
  }
});
test("entry uses only existing auth, and root alumni route restores fixed return",()=>{
  const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
  const html=read("qr.html"),entry=read("js/portal-qr-entry.mjs"),auth=read("js/portal-auth.mjs"),bridge=read("alumni/js/portal-bridge.mjs");
  assert.match(html,/noindex,nofollow,noarchive/);
  assert.match(entry,/import\("\.\/portal-auth\.mjs\?v=/);
  assert.doesNotMatch(entry,/createClient|localStorage|sessionStorage/);
  assert.match(auth,/const resetLink=qrDestination\?qrEntryURL/);
  assert.match(auth,/emailRedirectTo:qrDestination\?resetLink/);
  assert.match(auth,/resetPasswordForEmail\(email,\{redirectTo:resetLink\}\)/);
  assert.match(auth,/if\(!qrAllowed\(qrDestination,access,isAdmin\)\)/);
  assert.ok(auth.indexOf("if(qrDestination){")>auth.indexOf('if(access?.read!==true)'));
  assert.match(bridge,/\/alumni\/index\.html/);
  assert.match(bridge,/qr\.html\?service=alumni/);
  assert.match(bridge,/redirectToPortal\(!user\)/);
  assert.match(bridge,/bootstrap\?\.access\?\.read!==true/);
});
