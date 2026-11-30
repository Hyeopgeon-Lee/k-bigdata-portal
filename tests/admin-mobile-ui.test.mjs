import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {groupCounts,matchesGrade,gradeLabel} from "../admin/js/admin-ui.mjs";
const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
for(const page of ["index","accounts","learning","certifications","rooms","help","alumni","mock-exam"]){
 const html=read("admin/"+page+".html");
 assert.match(html,page==="accounts"?/admin-mobile\.css\?v=20261128-transfer-1/:/admin-mobile\.css\?v=20261128-ui-1/);
 assert.match(html,/guard\.mjs\?v=20261128-ui-1/);
 assert.match(html,page==="accounts"?/data-admin-module-version="20261128-transfer-1"/:page==="learning"?/data-admin-module-version="20261130-python-solve-types-1"/:page==="alumni"?/data-admin-module-version="20261128-mail-daily-1"/:page==="certifications"?/data-admin-module-version="20261128-cert-dashboard-1"/:page==="help"?/data-admin-module-version="20261128-help-filter-1"/:/data-admin-module-version="20261128-ui-1"/);
}
assert.match(read("admin/js/guard.mjs"),/await import\("\.\/admin-ui\.mjs/);
assert.ok(read("admin/js/guard.mjs").indexOf("context.isAdmin!==true")<read("admin/js/guard.mjs").indexOf("setupAdminUI"));
assert.match(read("admin/css/admin-mobile.css"),/--admin-action-height:48px/);
assert.match(read("admin/css/admin-mobile.css"),/word-break:keep-all/);
assert.match(read("admin/js/rooms.js"),/q\.in\("owner_id",ids\)/);
assert.match(read("admin/js/help.js"),/q\.in\("owner_id",ids\)/);
assert.match(read("admin/js/certifications.js"),/summarize\(profiles,records,ui\.getGrade\(\)\)/);
assert.match(read("admin/js/certification-metrics.mjs"),/enrollment_status==='enrolled'/);
assert.match(read("admin/js/dashboard.js"),/p_grade:value\?Number\(value\):null/);
assert.match(read("alumni/js/admin.js"),/p_year:year/);
assert.deepEqual(groupCounts([{academic_year:1},{academic_year:2},{academic_year:2},{}],x=>x.academic_year),[[2,2],[1,1],["미설정",1]]);
assert.equal(matchesGrade({academic_year:2},"1"),false);
assert.equal(matchesGrade({academic_year:2},"2"),true);
assert.equal(matchesGrade({}, ""),true);
assert.equal(gradeLabel("1"),"1학년");
console.log("PASS: shared admin mobile styling, guard order, grade-scoped queries, and chart grouping");


