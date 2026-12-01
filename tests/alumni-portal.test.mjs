import assert from "node:assert/strict";
import {readFileSync,existsSync,readdirSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {services,serviceKind} from "../js/services.js";

const root=fileURLToPath(new URL("../",import.meta.url));
const read=p=>readFileSync(path.join(root,p),"utf8");
const pages=["index.html","detail.html","contact.html","alumni.html","admin.html","jobs.html","job-detail.html","job-submit.html","news.html","news-detail.html","news-submit.html","events.html"];
const actions={
 "js/app.js":["home"],"js/detail.js":["alumniDetail"],"js/contact.js":["contact"],
 "js/alumni.js":["myAlumniProfile","saveMyAlumniProfile"],"js/jobs.js":["jobs"],"js/job-submit.js":["verifyJobAlumni","submitJob"],
 "js/news.js":["newsList"],"js/news-submit.js":["verifyNewsAlumni","submitNews"],"js/admin.js":["adminList","adminCreateJob"]
};
const bridge=read("alumni/js/portal-bridge.mjs");
assert.doesNotMatch(read("alumni/css/portal-bridge.css"),/\.alumni-portal-top/,"obsolete dark navigation CSS removed");
assert.match(bridge,/portal_bootstrap/,"reuses verified portal session");
assert.match(bridge,/bootstrap\?\.access\?\.read!==true/,"server-side portal authorization");
assert.match(read("supabase/migrations/20261127215834_portal_perf_alumni_bootstrap.sql"),/where user_id=auth\.uid\(\)/,"profile lookup is own user");
assert.match(bridge,/profile\?\.approval_status!=="approved"/,"only approved members");
assert.match(bridge,/storageKey:"kbigdata-portal-auth-v1"/,"uses same portal authentication storage");
assert.match(bridge,/\.alumni_source_id/,"prefills legacy account identifier");
assert.match(bridge,/profile.enrollment_status==="early_employment"&&!!sourceId/,"linked early-employed students may enter alumni service");
assert.match(bridge,/alumniPortalAuth="approved"/,"releases page after successful auth");
assert.match(bridge,/alumniPortalAuth="blocked"/,"failed authorization keeps content blocked");
assert.match(bridge,/location\.replace\(new URL\("\.\.\/\.\.\/index\.html",import\.meta\.url\)\.href\)/,"direct fixed portal redirect without an intermediate card");
assert.match(read("alumni/css/portal-bridge.css"),/html:not\(\[data-alumni-portal-auth="approved"\]\)/,"content hidden before successful authorization");
assert.doesNotMatch(read("alumni/css/portal-bridge.css"),/alumni-portal-gate-card/,"obsolete interstitial style removed");
const cfg=read("alumni/js/config.js");
assert.match(cfg,/https:\/\/zjsindkakjfzmjgrkaou\.supabase\.co\/functions\/v1\/alumni-network-api/,"Supabase endpoint configured");
assert.doesNotMatch(cfg,/script\.google\.com/,"new portal no longer calls Apps Script");
const api=read("alumni/js/api.js");
assert.match(api,/AlumniAPI=\{request,configured\}/,"preserves API compatibility");
assert.ok(api.includes('"Authorization":"Bearer "+session.access_token'),"Supabase Auth bearer token attached");
assert.match(api,/Content-Type":"application\/json"/,"new API accepts JSON");
assert.doesNotMatch(api,/text\/plain;charset=utf-8/,"no legacy Apps Script contract");
const backend=read("supabase/functions/alumni-network-api/index.ts");
assert.match(backend,/portal_learning_access/,"server enforces portal session");
assert.match(backend,/portal_super_admin_allowed/,"admin rights checked on server");
assert.match(backend,/PORTAL_TABLES/,"operational records use normalized Supabase tables");
assert.match(backend,/alumni_network_mail_outbox/,"mail deduplication persisted");
assert.match(backend,/case "contact"/,"contact relay still supported");
assert.match(backend,/case "adminRunJobDigest"/,"legacy career digest no longer bypasses selection");
assert.match(backend,/payload.user_id=recordId/,"alumni profiles use portal UUID directly");
assert.match(backend,/case "adminMailPreview":case "adminJobSendMail":case "adminNewsSendMail"/,"all content mail requires recipient selection");
assert.doesNotMatch(backend,/await deliverNews\(d\)/,"admin-created news must not auto-send");
assert.match(backend,/alumni_news_mail_logs/,"new news mails preserve delivery history");
assert.match(backend,/portal_super_admin_allowed/,"admin permissions cannot be set by browser token");
assert.match(backend,/function isGraduateMember/,"graduates use portal account to register");
assert.match(backend,/case "myAlumniProfile"/,"personal profile automatically loaded after login");
assert.match(backend,/case "saveMyAlumniProfile"/,"personal profile saved without PIN");
assert.match(backend,/if\(!isGraduateMember\(a\)\)/,"non-graduates cannot register");
assert.match(backend,/a\.role==="student"\|\|a\.role==="alumni"/,"student account has graduated-member eligibility");
const profileHtml=read("alumni/alumni.html"),profileJs=read("alumni/js/alumni.js");
assert.match(profileHtml,/id="alumni-account-banner"/,"graduation status message is visible");
assert.match(profileHtml,/<form id="alumni-form" hidden>/,"save form hidden until authorization");
assert.doesNotMatch(profileHtml,/id="(?:lookup-pin|reset-new-pin|pin-field|pin-recovery-panel)"/,"PIN and recovery inputs removed");
assert.doesNotMatch(profileJs,/authPin|pinReset|edit_pin/i,"PIN code removed from personal profile");
assert.doesNotMatch(read("alumni/job-submit.html"),/id="job-pin"/,"job submit no PIN");
assert.doesNotMatch(read("alumni/news-submit.html"),/id="news-pin"/,"news submit no PIN");
assert.doesNotMatch(read("alumni/js/job-submit.js"),/edit_pin|#job-pin/i,"job submit uses portal login");
assert.doesNotMatch(read("alumni/js/news-submit.js"),/edit_pin|#news-pin/i,"news submit uses portal login");
const newsSubmitHtml=read("alumni/news-submit.html"),newsSubmitJs=read("alumni/js/news-submit.js");
assert.doesNotMatch(newsSubmitHtml,/id="news-account-summary"/,"login details are not repeated in the form");
assert.doesNotMatch(newsSubmitHtml,/id="news-author-name"/,"login-derived name is not repeated in the form");
assert.doesNotMatch(newsSubmitHtml,/id="news-author-email"/,"login-derived email is not repeated in the form");
assert.doesNotMatch(newsSubmitHtml,/id="(?:news-alumni-id|news-auth-button)"/,"no manual Alumni ID or verification button");
assert.match(newsSubmitJs,/await window\.alumniPortalReady/,"news submit awaits portal authentication bridge");
assert.match(newsSubmitJs,/verifyNewsAlumni'[\s\S]*?data: \{\}/,"server resolves account ownership without client identifier");
assert.match(newsSubmitJs,/alumni_id: auth\.alumni_id/,"posting uses authorized account-linked Alumni ID");
assert.doesNotMatch(newsSubmitJs,/news-auth-button|news-alumni-id|news-author-|news-account-summary|news-account-help/,"no redundant identity display");
assert.match(backend,/case "verifyJobAlumni":case "verifyNewsAlumni"/,"server verifies news author by own account");
assert.match(backend,/const o=await owned\(a,text\(b\.alumni_id\)\)/,"server ownership check cannot be bypassed");

assert.match(read("supabase/migrations/20261113054000_retire_legacy_alumni_pin_hashes.sql"),/data-'edit_pin_hash'/,"retired hashes are purged");
assert.match(backend,/async function ownRecordForAccount/,"writes require server-side owner record matching");
assert.match(backend,/return await one\("alumni",a.id\)/,"self-owned alumni records derive from authenticated UUID");
assert.match(backend,/a.enrollment==="early_employment"&&!!a.alumniId/,"approved early-employed candidates use existing linked status");
assert.match(read("docs/ALUMNI_PORTAL_INTEGRATION.md"),/서비스 종료/,"legacy standalone service retired");

assert.match(backend,/case "adminShow"/,"manager may restore public profile without re-approval");
assert.doesNotMatch(backend,/case "adminApprove"/,"removed duplicate alumni approval");
assert.match(backend,/status:"APPROVED"/,"new posts publish without duplicate approval");
assert.ok(read("alumni/js/contact.js").includes("share_competencies"),"contact supports consented competencies");
const contactHtml=read("alumni/contact.html"),contactJs=read("alumni/js/contact.js"),contactCss=read("alumni/css/contact-editor.css");
assert.match(contactHtml,/suneditor@3\.3\.3\/dist\/suneditor\.min\.css/,"MIT licensed editor pinned");
assert.match(contactHtml,/suneditor@3\.3\.3\/dist\/suneditor\.min\.js/,"no Quill runtime");
assert.doesNotMatch(contactHtml,/quill@|quill\.js/i,"old editor removed");
assert.match(contactJs,/SUNEDITOR\.create/,"SunEditor is initialized");
assert.match(contactJs,/richTextToDelta/,"rich text converted to backend-safe delta");
assert.match(contactJs,/data\.message_delta=content\.delta/,"formatted content still reaches existing API");
assert.match(contactJs,/data\.message=plain/,"plain text for validation and fallback");
assert.match(contactCss,/\.sun-editor button/,"oversized portal button styles are overridden");
assert.doesNotMatch(contactHtml,/style="min-height:180px"/,"unstyled editor removed");
const migration=read("supabase/migrations/20261113035800_migrate_alumni_network_sheets_to_private_supabase_record_store.sql");
assert.match(migration,/enable row level security/,"private tables are RLS protected");
assert.match(migration,/revoke all on public\.alumni_network_records from public,anon,authenticated/,"raw PII not client-readable");
assert.match(read("alumni/js/portal-bridge.mjs"),/window\.alumniPortalClient=client/,"frontend shares authenticated client");

for(const name of pages){
 const html=read("alumni/"+name);
 if(name==="admin.html"){assert.match(html,/location.replace\(/);assert.match(html,/admin\/alumni.html/);continue;}
 assert.doesNotMatch(html,/alumni-portal-gate/,"no intermediate login card "+name);
 assert.match(html,/<noscript>/,"script-disabled fallback "+name);
 assert.match(html,/onerror="location\.replace\('\.\.\/index\.html'\)"/,"module load failure redirects "+name);
 assert.doesNotMatch(html,/alumni-portal-top/,"duplicate navy menu removed "+name);
 assert.match(html,/class="brand" href="\.\.\/index\.html" aria-label="통합 서비스 포털 홈"/,"common portal brand returns home "+name);
 assert.match(html,/href="\.\.\/mypage\.html">마이페이지<\/a>/,"white header has my page "+name);
 assert.match(html,/<nav class="main-nav" id="portal-nav"/,"shared primary portal navigation "+name);
 assert.match(html,/href="\.\.\/css\/portal-navigation\.css\?v=/,"shared navigation styling "+name);
 assert.match(html,/\.\.\/js\/portal-navigation\.js\?v=/,"shared menu behavior "+name);
 assert.doesNotMatch(html,/class="site-nav"|class="nav-toggle"/,"no standalone alumni header "+name);
 assert.match(html,/class="container portal-service-nav portal-nav-compact"/,"compact service menu "+name);
 for(const href of ['index.html','index.html#alumni','jobs.html','events.html','news.html','alumni.html','../mypage.html'])assert.ok(html.includes('href="'+href+'"'),"service menu preserves "+href+" in "+name);
 assert.match(html,/css\/portal-bridge\.css\?v=20261201-silent-auth-1/,"mobile stylesheet cache refreshed "+name);
 assert.match(html,/js\/portal-bridge\.mjs\?v=/,"auth bridge included "+name);
 assert.match(html,/<meta name="robots" content="noindex,nofollow,noarchive">/,"private portal search policy "+name);
 for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  const url=m[1].split(/[?#]/)[0];
  if(!url||/^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(url))continue;
  assert.ok(existsSync(path.resolve(root,"alumni",url)),name+" missing "+url);
 }
}
const jsfiles=readdirSync(path.join(root,"alumni/js")).filter(x=>/\.(?:js|mjs)$/.test(x));
for(const name of jsfiles){
 const p=path.join(root,"alumni/js",name);
 const check=spawnSync(process.execPath,["--check",p],{encoding:"utf8"});
 assert.equal(check.status,0,"Syntax error "+name+": "+check.stderr);
}
for(const [name,needed] of Object.entries(actions)){
 const src=read("alumni/"+name);
 for(const action of needed)assert.ok(src.includes(action),"Legacy API action "+action+" retained in "+name);
}
for(const file of ["css/style.css","css/admin-responsive.css","css/jobs.css","css/news.css","css/detail-recovery.css","favicon.svg"])
 assert.ok(existsSync(path.join(root,"alumni",file)),"Original UI asset "+file);
assert.equal(services.find(s=>s.id==="alumni")?.url,"alumni/index.html","portal directory routes to local alumni");
assert.equal(serviceKind(services.find(s=>s.id==="alumni")),"SERVICE");
for(const p of ["index.html","services.html","recruit.html"]){
 const html=read(p);
 assert.doesNotMatch(html,/href="https:\/\/alumni\.k-bigdata\.kr\/" data-nav-id="alumni"/,"no external Alumni tab in "+p);
}
assert.ok(read("scripts/build-portal-shell.mjs").includes("'alumni'"),"generator excludes namespaced alumni HTML pages");
console.log("PASS: preserved Alumni Network pages, all assets, API operations, portal login and internal navigation");
