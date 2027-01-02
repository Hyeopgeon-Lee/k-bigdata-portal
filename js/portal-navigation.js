// Independent of content modules: static links remain usable if those modules fail.
(()=>{
  'use strict';
  if(document.documentElement.dataset.portalNavigationReady)return;
  document.documentElement.dataset.portalNavigationReady='true';
  const menu=document.querySelector('.portal-menu');
  if(!menu)return;
  // Expose the new written-exam service on existing generated page shells.
  // Future shell regeneration adds the same link statically; avoid duplicates.
  const learningGroup=[...document.querySelectorAll(".portal-nav-other-group")].find(section=>
    section.querySelector("strong")?.textContent?.trim()==="학습 · 역량");
  const practicalLink=learningGroup?.querySelector('a[data-nav-id="practical"]');
  if(practicalLink&&!learningGroup.querySelector('a[data-nav-id="industrial-written"]')){
    const link=document.createElement("a");
    link.href="industrial-written.html";
    link.dataset.navId="industrial-written";
    link.dataset.navGroup="learning";
    link.textContent="산업기사 필기";
    if(document.documentElement.dataset.portalPage==="industrial-written")link.setAttribute("aria-current","page");
    practicalLink.after(link);
  }
  if(practicalLink&&!learningGroup.querySelector('a[data-nav-id="engineer-written"]')){
    const link=document.createElement("a");
    link.href="engineer-written.html";
    link.dataset.navId="engineer-written";
    link.dataset.navGroup="learning";
    link.textContent="기사 필기";
    if(document.documentElement.dataset.portalPage==="engineer-written")link.setAttribute("aria-current","page");
    practicalLink.after(link);
  }
  const toggle=menu.querySelector('summary');
  const compact=matchMedia('(max-width:1240px)');
  const disclosures=[menu,...document.querySelectorAll('.portal-nav-more')];
  function sync(){toggle.setAttribute('aria-expanded',String(menu.open));}
  function close(node,restore=false){if(node===menu&&!compact.matches)return;node.open=false;if(restore)node.querySelector('summary')?.focus();sync();}
  function resize(){menu.open=!compact.matches;sync();}
  resize();
  compact.addEventListener('change',resize);
  menu.addEventListener('toggle',()=>{if(!compact.matches&&!menu.open)menu.open=true;sync();});
  document.addEventListener('click',event=>{
    for(const node of disclosures)if(node.open&&(!node.contains(event.target)||event.target.closest('a')))close(node);
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const open=disclosures.filter(node=>node.open&&(node!==menu||compact.matches));
    const target=open.find(node=>node.contains(document.activeElement))||open.at(-1);
    if(target){event.preventDefault();close(target,true);}
  });
  window.addEventListener('pageshow',resize);
  // Group anchors on the home page can change without a new document.
  function currentGroup(){if(!document.body.hasAttribute('data-portal-home'))return;const group=location.hash.slice(1);document.querySelectorAll('#portal-nav a').forEach(link=>{link.removeAttribute('aria-current');if(link.dataset.portalGroup===group)link.setAttribute('aria-current','location');});if(!document.querySelector('#portal-nav [aria-current]'))document.querySelector('#portal-nav a')?.setAttribute('aria-current','page');}
  currentGroup();window.addEventListener('hashchange',currentGroup);
})();


// Alumni uses the same navigation behavior but its own verified session bridge.
// Explicit auth-module pages already load authentication themselves. Avoid a second
// initialization if a cached shell and a newly deployed module are mixed.
// Scope the detection locally so reloading this shared script cannot redeclare a global lexical binding.
{
  const explicitAuth=[...document.scripts].some(script=>script.type==="module"&&/\/portal-auth\.mjs(?:\?|$)/.test(script.src));
  if(!document.documentElement.hasAttribute("data-alumni-shell")&&!explicitAuth)import("./portal-auth.mjs?v=20270102-private-video-2").catch(() => {
    const notice=document.getElementById("learning-notice");
    if(notice)notice.prepend("로그인 서비스를 연결할 수 없습니다. 새로고침해 주세요. ");
  });
}
