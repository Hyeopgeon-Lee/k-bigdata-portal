(function(){
  'use strict';
  const U=AlumniUI;
  const arr=v=>Array.isArray(v)?v.join(' · '):v||'';
  const narrative=v=>String(v||'').replace(/\r\n?/g,'\n').replace(/[ \t]+\*[ \t]+/g,'\n• ').replace(/[ \t]+(\d+\.)[ \t]+(?=[가-힣A-Za-z])/g,'\n\n$1 ').replace(/[ \t]+(\d+-\d+)[ \t]+(?=['"0-9A-Za-z가-힣])/g,'\n$1 ').replace(/\n{3,}/g,'\n\n').trim();
  const row=(k,v)=>{const value=arr(v);return value?`<dt>${U.esc(k)}</dt><dd>${U.esc(value)}</dd>`:''};
  const tags=(k,v)=>{
    const values=(Array.isArray(v)?v:String(v??'').split(/[,|\n]+/)).map(x=>String(x??'').trim()).filter(Boolean);
    return values.length?`<dt>${U.esc(k)}</dt><dd class="profile-tags">${values.map(x=>`<span class="chip">${U.esc(x)}</span>`).join('')}</dd>`:'';
  };
  const state=v=>{if(!v)return '';const kind=v==='취업 중'?'employed':String(v).startsWith('대학원')?'study':v==='구직 중'?'seeking':'neutral';return `<span class="profile-state" data-state="${kind}">${U.esc(v)}</span>`};
  const message=v=>v?`<dt>후배에게 한마디</dt><dd class="profile-message">${U.esc(narrative(v))}</dd>`:'';
  const section=(t,c,cls='')=>c?`<section class="form-section detail-card ${cls}"><h2>${U.esc(t)}</h2><dl class="detail-list">${c}</dl></section>`:'';
  function webUrl(v){try{const u=new URL(String(v||''));return['http:','https:'].includes(u.protocol)?u.href:''}catch(_){return''}}
  function companyRow(name,url){if(!name)return'';const safe=webUrl(url);return`<dt>회사</dt><dd>${safe?`<a href="${U.esc(safe)}" target="_blank" rel="noopener noreferrer">${U.esc(name)}</a>`:U.esc(name)}</dd>`}
  function profileLinks(a){
    const items=[
      ['LinkedIn 프로필',a.linkedin_url,'<path d="M4 9v11M4 4v1M10 20V9m0 4a5 5 0 0 1 10 0v7"/>'],
      ['GitHub 프로필',a.github_url,'<path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 4l-4 16"/>'],
      ['개인 기술 블로그',a.tech_blog_url,'<path d="M12 7v14M3 4h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5v15h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3z"/>']
    ];
    const links=items.map(([label,value,icon])=>{const safe=webUrl(value);return safe&&safe.startsWith('https:')?`<a class="button button--secondary" href="${U.esc(safe)}" target="_blank" rel="noopener noreferrer" aria-label="${U.esc(label)} (새 창)"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>${U.esc(label)} ↗</a>`:''}).filter(Boolean);
    return links.length?`<div class="actions profile-links" aria-label="온라인 프로필">${links.join('')}</div>`:'';
  }
  document.addEventListener('DOMContentLoaded',async()=>{
    const id=U.params().get('id'),st=U.qs('#detail-status'),root=U.qs('#detail');
    if(!id)return U.status(st,'잘못된 접근입니다.','error');
    try{
      const result=await AlumniAPI.request('alumniDetail',{params:{id}}),a=result.data.profile,jobs=result.data.jobs||[],news=result.data.news||[],companyUrl=webUrl(a.company_url);
      let html=`<header class="panel detail-head"><div class="profile-summary"><div><div class="profile-name-row"><h2 class="profile-name">${U.esc(a.name)}</h2>${state(a.employment_status)}</div>${[a.graduation_year?`${a.graduation_year}년 졸업`:"",a.company,a.job].filter(Boolean).length?`<p class="profile-meta">${U.esc([a.graduation_year?`${a.graduation_year}년 졸업`:"",a.company,a.job].filter(Boolean).join(" · "))}</p>`:""}</div></div>${profileLinks(a)}</header>${a.introduction?`<section class="form-section detail-card profile-about"><h2>자기소개</h2><p class="profile-introduction">${U.esc(narrative(a.introduction))}</p></section>`:""}<div class="detail-grid">`;
      html+=section('취업 정보',row('현재 상태',a.employment_status)+companyRow(a.company,a.company_url)+row('직무',a.job)+row('입사연도',a.employment_year)+row('주요 업무',narrative(a.job_description))+tags('주요 기술',a.skills));
      if(a.bachelor_status&&a.bachelor_status!=='미취득')html+=section('학사학위',row('상태',a.bachelor_status)+row('대학',a.bachelor_school)+row('전공',a.bachelor_major)+row('연도',a.bachelor_year));
      if(a.graduate_status&&a.graduate_status!=='진학하지 않음')html+=section('대학원',row('상태',a.graduate_status)+row('구분',a.graduate_school_type)+row('대학원',a.graduate_school)+row('전공',a.graduate_major)+row('학위과정',a.graduate_degree)+row('입학연도',a.graduate_entry_year)+row('졸업연도',a.graduate_graduation_year)+tags('연구분야',a.research_fields));
      if(a.contact_allowed)html+=section('후배 상담',tags('상담 가능 분야',a.mentoring_topics)+message(a.message_to_juniors),'detail-card--mentoring');
      html+='</div>';
      if(companyUrl||a.contact_allowed){html+='<div class="actions detail-actions">';if(companyUrl)html+=`<a class="button button--secondary" href="${U.esc(companyUrl)}" target="_blank" rel="noopener noreferrer">회사 홈페이지</a>`;if(a.contact_allowed)html+=`<a class="button" href="contact.html" data-contact-id="${U.esc(a.alumni_id)}">선배에게 연락 요청하기</a>`;html+='</div>'}
      html+='<section class="section profile-jobs"><div class="section-heading"><h2 class="section-title">이 선배가 공유한 채용정보</h2><a href="jobs.html">전체 채용정보 →</a></div><div class="cards cards--three">'+(jobs.length?jobs.map(JobUI.card).join(''):'<p class="empty">현재 모집중인 공유 채용정보가 없습니다.</p>')+'</div></section>';
      if(news.length)html+='<section class="section profile-news"><div class="section-heading"><h2 class="section-title">최근 동문소식</h2><a href="news.html">전체 동문소식 →</a></div><div class="cards news-list">'+news.slice(0,5).map(NewsUI.card).join('')+'</div></section>';
      root.innerHTML=html;root.hidden=false;st.hidden=true;
    }catch(e){U.status(st,e.message,'error')}
  });
})();
