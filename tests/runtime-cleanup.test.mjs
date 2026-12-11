import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {questions,matchesInterviewCategory,normalizeInterviewCategory} from '../js/interview.js';
import {jobs} from '../js/jobs.js';
import {docs} from '../js/docs.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(path.join(root,p),'utf8');
const excluded=read('_config.yml').split('\n').map(l=>l.match(/^  - (.+)$/)?.[1]).filter(Boolean);
const explicitlyIncluded=read('_config.yml').split(/\nexclude:/)[0].split('\n').map(l=>l.match(/^  - (.+)$/)?.[1]).filter(Boolean);
const excludedPath=p=>!explicitlyIncluded.includes(p)&&excluded.some(x=>p===x||p.startsWith(x+'/'));
const collect=(dir='')=>readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>{
 const p=path.posix.join(dir,e.name);
 if(e.name.startsWith('.')||e.name==='node_modules'||e.name==='ui-screenshots'||e.name==='test-results'||excludedPath(p))return [];
 return e.isDirectory()?collect(p):[p];
});
test('live learning filters and historical bookmarks resolve to available questions',()=>{
 for(const item of [...jobs,...docs])for(const category of item.interviewCategories)
  assert.ok(questions.some(q=>matchesInterviewCategory(q,category)),item.id+' '+category);
 for(const old of ['Linux','Kubernetes','MSA','Cloud','컴퓨터공학 기초']){
  assert.notEqual(normalizeInterviewCategory(old),old);
  assert.ok(questions.some(q=>matchesInterviewCategory(q,old)),old);
 }
});
test('Pages exclusions preserve runtime resources and indexed generated bank',()=>{
 const runtime=collect().filter(p=>/\.(html|js|mjs|css)$/.test(p));
 for(const file of runtime){
  const content=read(file);
  const matches=file.endsWith('.html')?[...content.matchAll(/(?:href|src|data-module)="([^"]+)"/g)]:
   [...content.matchAll(/(?:\bfrom\s*|\bimport\s*\(|\bnew URL\s*\()\s*['"]((?:\.\.\/|\.\/)[^'"]+)['"]/g)];
  for(const [,url] of matches){
   if(/^(?:[a-z]+:|#|\/\/)/i.test(url))continue;
   if(!url||url.startsWith('?')||url.includes("${"))continue;
   const resolved=path.posix.normalize(url.startsWith('/')?url.slice(1):path.posix.join(path.posix.dirname(file),url.split(/[?#]/)[0]));
   assert.ok(!excludedPath(resolved),file+' references excluded '+resolved);
  }
 }
 for(const f of ['index','c','java','python','sql'])assert.ok(existsSync(path.join(root,'data/practical/indexed',f+'.json')));
 for(const f of ['coding-ubuntu-foundations.js','coding-ubuntu-advanced.js','ncp-resources.js']){
  assert.ok(!existsSync(path.join(root,'data',f)));
  assert.ok(existsSync(path.join(root,'tests/fixtures/legacy-learning',f)));
 }
});
test('migration closes three legacy RPCs and guards duplicate index removal; scan archive does not delete rows',()=>{
 const security=read('supabase/migrations/20261129072448_retire_legacy_signup_rpcs_and_duplicate_written_index.sql');
 assert.equal((security.match(/revoke execute on function public\.register_portal_member(?:_v[23])?\(/g)||[]).length,3);
 assert.doesNotMatch(security,/revoke execute on function public\.register_portal_member_v4/);
 assert.match(security,/old_def is distinct from keep_def/);
 assert.match(security,/pg_constraint/);
 const archive=read('supabase/migrations/20261129072549_archive_retired_written_scan_sources.sql');
 assert.match(archive,/alter table public\.written_exam_scanned_sources set schema private/);
 assert.match(archive,/before_count is distinct from after_count/);
 assert.doesNotMatch(archive,/\b(?:drop table|delete from|truncate)\b/i);
});
