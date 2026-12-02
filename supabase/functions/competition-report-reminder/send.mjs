import {renderPortalMail,mailParagraph,mailCallout} from '../_shared/portal-mail.mjs';
export function template(c){
 const subject='[학과 포털] 공모전 주간보고 미제출 안내';
 const due=new Date(c.due_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
 const href='https://portal.k-bigdata.kr/competition.html?id='+encodeURIComponent(c.competition_id)+'&week='+encodeURIComponent(c.week_start);
 const text=c.full_name+' 학생, '+c.competition_name+'의 '+c.week_start+' 주간보고가 아직 제출되지 않았습니다.\n마감: '+due+'\n제출: '+href;
 const html=renderPortalMail({kind:'study',title:'공모전 주간보고를 제출해 주세요.',category:c.slot+'차 안내',bodyHtml:mailParagraph(c.full_name+' 학생, '+c.competition_name+' 주간보고가 아직 제출되지 않았습니다.')+mailCallout('대상 주차: '+c.week_start+'\n마감: '+due,'study','주간보고'),actions:[{label:'주간보고 작성',href}],footerNote:'공모전에 참여하는 재학생 중 해당 주차 미제출자에게만 안내합니다.'});
 return {subject,text,html};
}
// Testable transport: no retry after an uncertain provider response.
export async function sendCandidate(c,{claim,finish,send}){
 const id=await claim(c);
 if(!id)return 'skipped';
 let response;
 try{response=await send(c,template(c),id)}catch{await finish(id,'uncertain',null,'TRANSPORT_UNKNOWN');return 'uncertain'}
 if(response.skipped){await finish(id,'skipped',null,'RECIPIENT_NO_LONGER_ELIGIBLE');return 'skipped'}
 if(response.ok&&response.id){await finish(id,'sent',response.id,null);return 'sent'}
 const status=response.status>=400&&response.status<500?'failed':'uncertain';
 await finish(id,status,null,'HTTP_'+String(response.status||'UNKNOWN'));
 return status;
}
