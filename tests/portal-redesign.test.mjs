import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {categories,services,studentJourney,footerLinks,serviceKind} from '../js/services.js';
import {jobs,jobGroups,interviewRoleLinks,jobLearningDocs} from '../js/jobs.js';
import {certifications} from '../js/certifications.js';
import {questions,allInterviewQuestions,matchesInterviewCategory} from '../js/interview.js';
import {docs} from '../js/docs.js';
import {matches,searchIndex} from '../js/search.js';
import {navigationItems,portalPages} from '../js/portal-navigation-model.mjs';
import {renderHeader} from '../scripts/portal-shell-template.mjs';
const root=new URL('../',import.meta.url);
const baseline=JSON.parse(readFileSync(new URL('portal-baseline.json',import.meta.url),'utf8'));
for(const [key,data] of Object.entries({jobs,certifications,questions,docs})){if(key==='questions'){for(const id of baseline.questions)assert.ok(allInterviewQuestions.some(x=>x.id===id),id+' historical question ID');assert.equal(questions.length,150);}else if(key==='jobs')for(const id of baseline.jobs)assert.ok(data.some(x=>x.id===id),id+' permanent ID');else assert.deepEqual(data.map(x=>x.id),baseline[key],key+' permanent IDs');}
for(const [id,url] of Object.entries(baseline.services))assert.equal(services.find(s=>s.id===id)?.url,url);
assert.equal(new Set(services.map(s=>s.id)).size,services.length);
assert.deepEqual(navigationItems.map(item=>item.id).sort(),services.filter(item=>!item.legacy).map(item=>item.id).sort());
assert.deepEqual(Object.keys(categories),['career','learning','project','campus']);
const expected={career:['jobs','resume','ready','recruit','apply','alumni'],learning:['study','coding','learning-videos','major-quiz','k-bigdata-hub','certifications','ncp','engineer-written','industrial-written','practical-rounds','interview','docs','tech-blog'],project:['portfolio','competition','project-guide'],campus:['schedule','room','help']};
for(const [category,ids] of Object.entries(expected))assert.deepEqual(services.filter(s=>!s.legacy&&s.category===category).sort((a,b)=>a.order-b.order).map(s=>s.id),ids);
assert.equal(services.find(s=>s.id==='tech-blog').url,'https://prof.k-bigdata.kr/blog/');
assert.equal(serviceKind(services.find(s=>s.id==='tech-blog')),'EXTERNAL');
assert.equal(services.find(s=>s.id==='learning-videos').url,'https://ai.k-bigdata.kr/learning/');
assert.equal(serviceKind(services.find(s=>s.id==='learning-videos')),'EXTERNAL');
assert.deepEqual(studentJourney.map(s=>s.id),['jobs','docs','certifications','project-guide','resume','interview','ready','apply','alumni']);
for(const step of studentJourney){assert.ok(services.some(s=>s.id===step.id));if(step.companion)assert.ok(services.some(s=>s.id===step.companion));}
assert.deepEqual(jobGroups.flatMap(g=>g.ids).sort(),jobs.map(j=>j.id).sort());
for(const q of questions)for(const tag of q.jobTags){const link=interviewRoleLinks[tag];assert.ok(link);const id=new URL(link,'https://portal.k-bigdata.kr/').searchParams.get('id');if(id)assert.ok(jobs.some(j=>j.id===id));}
assert.equal(footerLinks.length,5);assert.ok(footerLinks.some(l=>l.url==='https://contest.k-bigdata.kr/'));
const pages=readdirSync(root,{recursive:true}).filter(p=>p.endsWith('.html')&&p.replaceAll('\\','/')!=='notion/callback.html'&&!/^(?:\.git|node_modules|ui-screenshots|test-results|alumni|supabase)[\\/]/.test(p));
for(const page of pages){
 const html=readFileSync(new URL(page.replaceAll('\\','/'),root),'utf8').replaceAll('\r\n','\n');
 const pageId=page.replace(/\.html$/,'');
  if(!portalPages[pageId]||pageId==='teacher-learning'){
   // Admin routes have a separate role-gated shell tested by admin-isolation.
   assert.match(html,/<meta name="robots" content="noindex,\s*nofollow(?:,\s*noarchive)?">/,page);
   continue;
  }
  assert.ok(html.includes(renderHeader(portalPages[pageId])),page+' canonical header');
 assert.match(html,/<meta name="robots" content="noindex,\s*nofollow(?:,\s*noarchive)?">/,page);
 assert.ok(!html.includes('content="index, follow"'));
 for(const text of ['skip-link','menu-toggle','aria-controls="portal-nav"',page==='practical.html'?'study-footer':'footer-links'])assert.ok(html.includes(text),page+' '+text);
 for(const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g))if(!/^(https?:|#|mailto:)/.test(url))assert.ok(existsSync(new URL(url.split(/[?#]/)[0],root)),page+' '+url);
}
for(const service of services)if(!service.url.startsWith('https://'))assert.ok(existsSync(new URL(service.url,root)));
for(const item of searchIndex)if(!item.url.startsWith('https://'))assert.ok(existsSync(new URL(item.url.split(/[?#]/)[0],root)),item.url);
for(const job of jobs){
 assert.ok(jobLearningDocs(job,docs).length,job.id+' docs');
 for(const id of job.certifications)assert.ok(certifications.some(c=>c.id===id));
 for(const c of job.interviewCategories)assert.ok(questions.some(q=>matchesInterviewCategory(q,c)));
}
for(const term of ['Kubernetes','쿠버네티스','K8s','DevOps','데브옵스','Cloud','클라우드','기술 블로그'])assert.ok(searchIndex.some(r=>r.url==='https://prof.k-bigdata.kr/blog/'&&matches(r.text,term)),term+' blog');
for(const type of ['IT 직무','IT 자격증','개발 공식문서','기술면접 문제','외부 학습 사이트'])assert.ok(searchIndex.some(r=>r.type===type&&matches(r.text,'Kubernetes')),type);
assert.equal(matches('JavaScript','Java'),false);assert.equal(matches('Storage','RAG'),false);
assert.equal(readFileSync(new URL('CNAME',root),'utf8').trim(),'portal.k-bigdata.kr');
const ui=readFileSync(new URL('js/learning-ui.js',root),'utf8');
const shell=readFileSync(new URL('js/portal-shell.js',root),'utf8');
assert.ok(ui.includes('jobLearningDocs(job,docs)'));
assert.ok(shell.includes('footerLinks.map'));
assert.ok(shell.includes('rel="noopener noreferrer"'));
const navigation=readFileSync(new URL('js/portal-navigation.js',root),'utf8');
assert.ok(navigation.includes("event.key!=='Escape'")&&navigation.includes("querySelector('summary')?.focus()"));
assert.ok(!shell.includes('closeMenu'),'menu listeners have one owner');
console.log('PASS: all stable IDs/URLs, ordered categories and complete registry, journey, blog search, cross-links, all HTML noindex, resources, CNAME and common footer/menu.');
