// Generate the same portal header for every protected alumni page.
// Extract only the shared header chrome, not the root login gate or page styles.
import {readFileSync,writeFileSync} from 'node:fs';
import {renderHeader} from './portal-shell-template.mjs';
import {shellVersion} from '../js/portal-navigation-model.mjs';
import {normalizeAssetRefs} from './asset-versioning.mjs';
const check=process.argv.includes('--check');
const version='20261201-alumni-shell-1';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
function update(file,source){
 if(read(file)===source)return;
 if(check)throw new Error('Regenerate alumni portal shell: '+file);
 writeFileSync(new URL('../'+file,import.meta.url),source);
}
const rootStyle=read('css/style.css');
const logo=rootStyle.split('\n').filter(line=>/^\.brand-mark(?:\s|::)/.test(line));
if(logo.length!==5)throw new Error('Shared brand mark has changed; update alumni shell extraction.');
const auth=read('css/portal-auth.css');
const chrome=auth.split('/* Responsive portal header: accessible icon actions, without oversized text boxes. */')[1]?.split('/* Member administration:')[0]?.trim();
if(!chrome?.includes('.site-header #portal-account-button.portal-account-trigger'))throw new Error('Shared header chrome not found');
const css='/* Generated from the portal header styles by scripts/build-alumni-shell.mjs. */\n'+
 ':root { --color-primary-dark: #0b1739; }\n'+
 logo.map(line=>line.replaceAll('.brand-mark',':where(.site-header) .brand-mark')).join('\n')+'\n'+
 '//ADAPTER\n'+
 chrome+'\n';
update('alumni/css/portal-shell.css',css.replace('//ADAPTER',`/* Isolate the legacy alumni content styles from the shared shell. */
html[data-alumni-shell] body { overflow-x: clip; -webkit-font-smoothing: antialiased; }
.site-header, .site-header *, .site-header *::before, .site-header *::after,
.portal-service-nav, .portal-service-nav * { box-sizing: border-box; }
.site-header .header-inner { min-height: 0; max-width: none; padding: 0; }
.site-header .brand { color: #111c35; font-weight: 400; line-height: inherit; }
.site-header .main-nav a { color: inherit; }
.site-header .main-nav a[aria-current] { color: var(--portal-nav-active); }
.portal-service-nav a { text-decoration: none; }
`));
const routes={
 'index.html':'index.html','detail.html':'index.html#alumni','contact.html':'index.html#alumni',
 'alumni.html':'alumni.html','jobs.html':'jobs.html','job-detail.html':'jobs.html','job-submit.html':'jobs.html',
 'events.html':'events.html','news.html':'news.html','news-detail.html':'news.html','news-submit.html':'news.html'
};
const links=[['index.html','홈'],['index.html#alumni','졸업생 찾기'],['jobs.html','채용정보'],['events.html','행사·특강'],['news.html','동문소식'],['alumni.html','내 졸업생 정보'],['../mypage.html','마이페이지']];
const assets=`<!-- alumni:portal-shell-assets:start -->
<link rel="stylesheet" href="../css/portal-navigation.css?v=${shellVersion}">
<link rel="stylesheet" href="css/portal-shell.css?v=${version}">
<script defer src="../js/portal-navigation.js?v=${version}"></script>
<!-- alumni:portal-shell-assets:end -->`;
for(const [file,current] of Object.entries(routes)){
 const path='alumni/'+file;
 let html=read(path).replace(/<html\b([^>]*)>/,(_,a)=>`<html${a.replace(/\sdata-alumni-shell(?:="[^"]*")?/,'')} data-alumni-shell>`);
 const nav=`<nav class="container portal-service-nav portal-nav-compact" aria-label="졸업생 네트워크 메뉴">
  <div class="portal-nav-current"><strong class="portal-nav-title">졸업생 네트워크</strong></div>
  <details class="portal-nav-more"><summary>서비스 메뉴</summary><div class="portal-nav-other">
    <section class="portal-nav-other-group"><strong>졸업생 네트워크</strong><div>${links.map(([href,label])=>`<a tabindex="0" href="${href}"${href===current?' aria-current="page"':''}>${label}</a>`).join('')}</div></section>
  </div></details>
</nav>`;
 const region=`<!-- alumni:portal-shell:start -->\n${renderHeader({group:'career'},{prefix:'../',accountLink:true})}\n${nav}\n<!-- alumni:portal-shell:end -->`;
 const existing=/<!-- alumni:portal-shell:start -->[\s\S]*?<!-- alumni:portal-shell:end -->/;
 const legacy=/<header class="site-header">[\s\S]*?<\/header>/;
 if(!existing.test(html)&&!legacy.test(html))throw new Error('Missing alumni header: '+path);
 html=html.replace(existing.test(html)?existing:legacy,region);
 const assetsRegion=/<!-- alumni:portal-shell-assets:start -->[\s\S]*?<!-- alumni:portal-shell-assets:end -->/;
 html=html.replace(assetsRegion.test(html)?assetsRegion:/<\/head>/,assetsRegion.test(html)?assets:assets+'\n</head>');
 update(path,normalizeAssetRefs(path,html));
}
console.log(`${check?'Verified':'Generated'} shared alumni shell for ${Object.keys(routes).length} protected pages.`);
