import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';

const root=new URL('../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
const size=path=>statSync(new URL(path,root)).size;
const staticImports=source=>[...source.matchAll(/^import\s+[^;]+?from\s+["']([^"']+)["'];?$/gm)].map(m=>m[1]);
const modulePath=specifier=>specifier.split('?')[0];
const importsModule=(source,path)=>staticImports(source).some(specifier=>modulePath(specifier)===path);
const lazyModule=(source,path)=>[...source.matchAll(/import\(["']([^"']+)["']\)/g)].some(match=>modulePath(match[1])===path);
const entry=(html,path)=>[...html.matchAll(/<script\b[^>]*\b(?:src|data-module)=["']([^"']+)["'][^>]*>/g)].some(match=>modulePath(match[1])===path&&match[1].includes('?v='));

const learning=read('js/learning-ui.js');
const shell=read('js/portal-shell.js');
const shellEntry=read('js/portal-shell-entry.js');
const portalUx=read('js/portal-ux.js');
const searchUi=read('js/search-ui.js');
const practicalUi=read('js/practical-ui.js');
const practicalData=read('js/practical-data.js');
const interviewUi=read('js/interview-ui.js');
const jobs=read('js/jobs.js');

const passes=[
 ['01 lightweight shell routes non-catalog pages',()=>{
   for(const page of ['index.html','practical.html','project-guide.html']){
    const html=read(page);
    assert.ok(entry(html,'js/portal-shell-entry.js'),page);
    assert.ok(!html.includes('js/learning-ui.js'),page);
   }
 }],
 ['02 catalog pages keep page-aware loader',()=>{
   for(const page of ['jobs.html','certifications.html','docs.html','interview.html']){
    assert.ok(entry(read(page),'js/learning-ui.js'),page);
   }
 }],
 ['03 learning loader has no static heavy datasets',()=>{
   const imports=staticImports(learning);
   for(const heavy of ['./jobs.js','./docs.js','./certifications.js','./interview.js','./search.js'])assert.ok(!imports.includes(heavy),heavy);
   assert.ok(imports.some(x=>x.includes('portal-shell.js')));
   assert.ok(imports.some(x=>x.includes('search-core.js')));
 }],
 ['04 page datasets are loaded only by page intent',()=>{
   for(const path of ['./jobs.js','./docs.js','./certifications.js','./interview-ui.js'])assert.ok(lazyModule(learning,path),path);
   assert.ok(learning.includes('if(page==="certifications")'));
   assert.ok(learning.includes('if(page==="jobs")'));
   assert.ok(learning.includes('if(page==="docs")'));
 }],
 ['05 global search index is lazy and debounced',()=>{
   assert.ok(!staticImports(searchUi).some(x=>x.includes('search.js')));
   assert.ok(lazyModule(searchUi,'./search.js'));
   assert.ok(searchUi.includes('setTimeout(search,90)'));
 }],
 ['06 practical bank avoids global portal index',()=>{
   assert.ok(importsModule(practicalUi,'./search-core.js'));
   assert.ok(!practicalUi.includes('from "./search.js"'));
   assert.ok(practicalUi.includes('bankSearchTimer'));
   assert.ok(practicalUi.includes('setTimeout(()=>{filters.query=value;pageLimit=24;render();},80)'));
   assert.ok(practicalData.includes('load("index.json")'));
   assert.ok(practicalData.includes('load(language.toLowerCase()+".json")'));
   assert.ok(!practicalData.includes('const imported=await load("../data/practical/normalized.json")'));
 }],
 ['07 interview practice avoids jobs/search payloads',()=>{
   assert.ok(importsModule(interviewUi,'./search-core.js'));
   assert.ok(importsModule(interviewUi,'./interview-links.js'));
   assert.ok(!interviewUi.includes('from "./search.js"'));
   assert.ok(!interviewUi.includes('from "./jobs.js"'));
   assert.ok(interviewUi.includes('interviewSearchTimer'));
 }],
 ['08 portal UX imports heavy data only for job detail',()=>{
   const imports=staticImports(portalUx);
   for(const heavy of ['./jobs.js','./docs.js','./certifications.js'])assert.ok(!imports.includes(heavy),heavy);
   assert.ok(portalUx.includes('async function enhanceJobDetail'));
   assert.ok(/import\("\.\/jobs\.js(?:\?v=[a-z0-9-]+)?"\)/.test(portalUx));
   assert.ok(portalUx.includes('import("./certifications.js")'));
   assert.ok(/import\("\.\/docs\.js(?:\?v=[a-z0-9-]+)?"\)/.test(portalUx));
 }],
 ['09 initial home shell stays within raw-source budget',()=>{
   const bytes=['js/portal-shell.js','js/portal-ux.js','js/portal-navigation.js','js/search-ui.js','js/services.js'].reduce((n,p)=>n+size(p),0);
   assert.ok(bytes<40*1024,'home initial static source '+bytes+' bytes');
   assert.ok(shell.includes('await initPortalUX()'));
   assert.ok(shell.includes('initGroupedSearch()'));
 }],
 ['10 detail cross-links no longer load 150 interview answers',()=>{
   assert.ok(!learning.includes('questions.some('));
   assert.ok(!learning.includes('import("./interview.js'));
   assert.ok(learning.includes('const categories=item.interviewCategories||[]'));
   assert.ok(learning.includes('const interviewLinks = job.interviewCategories||[]'));
   assert.ok(/^export \{interviewRoleLinks\} from "\.\/interview-links\.js(?:\?v=[\w-]+)?";/.test(jobs));
 }],
 ['11 direct shell entry invokes portal initialization',()=>{
   assert.ok(importsModule(shellEntry,'./portal-shell.js'));
   assert.ok(shellEntry.includes('initPortalShell()'));
 }]
];

for(const [name,run] of passes){run();console.log('PASS '+name);}
console.log('FINAL: 11/11 portal performance architecture passes.');
