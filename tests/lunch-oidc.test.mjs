import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("lunch batch uses scoped OIDC, no browser or workflow service role key",()=>{
 const w=read(".github/workflows/lunch-update.yml"),p=read("scripts/fetch-lunch.py"),o=read("supabase/functions/lunch-sync/oidc.ts"),e=read("supabase/functions/lunch-sync/index.ts");
 assert.match(w,/id-token: write/);assert.match(w,/audience=kbigdata-lunch-update/);assert.doesNotMatch(w+p,/SUPABASE_SERVICE_ROLE_KEY/);
 assert.match(o,/lunch-update\.yml@refs\/heads\/main/);assert.match(o,/claims\.ref!=="refs\/heads\/main"/);assert.match(o,/crypto\.subtle\.verify/);assert.match(o,/\["schedule","workflow_dispatch"\]/);
 assert.ok(e.indexOf("await githubIdentity(req)")<e.indexOf("Deno.env.get"));assert.match(e,/db\.rpc\("lunch_sync"/);
});
