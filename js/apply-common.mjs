import {classifyApplication} from './apply-recruitment-match.mjs?v=20261202-apply-1';
import {esc,table,cards,panel} from './ready-common.mjs?v=20261201-cleanup-2';
export {esc,table,cards,panel};
export const labels={applied:'서류 지원',document_pass:'서류 합격',interview:'면접',accepted:'최종 합격',rejected:'불합격',withdrawn:'지원 취소'};
export const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10);
export function shift(day,n){const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export const monday=(day=today())=>shift(day,-((new Date(day+'T00:00:00Z').getUTCDay()+6)%7));
export const active=rows=>rows.filter(r=>!r.deleted_at);
export const weekRows=(rows,start=monday())=>active(rows).filter(r=>r.applied_date>=start&&r.applied_date<=shift(start,6));
export const monthRows=(rows,day=today())=>active(rows).filter(r=>r.applied_date.startsWith(day.slice(0,7)));
export const weeks=(rows,start=monday())=>Array.from({length:6},(_,i)=>{const day=shift(start,(i-5)*7);return [day.slice(5).replace('-','/'),weekRows(rows,day).length]});
export const goalRate=(count,goal)=>goal?Math.round(count*100/goal):0;
export const safeUrl=value=>{try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}};
export const link=r=>safeUrl(r.job_url)?'<a href="'+esc(safeUrl(r.job_url))+'" target="_blank" rel="noopener noreferrer">공고 보기 ↗</a>':'—';
export function chart(rows,max=Math.max(1,...rows.map(r=>r[1]))){return '<div class="apply-chart">'+rows.map(([name,count])=>'<div class="apply-chart-row"><span>'+esc(name)+'</span><div class="ready-bar" aria-hidden="true"><i style="width:'+Math.min(100,Math.max(0,count*100/Math.max(1,max)))+'%"></i></div><strong>'+esc(count)+'건</strong></div>').join('')+'</div>'}
export function counts(rows,key){const m=new Map;for(const r of rows){const label=key(r)||'미분류';m.set(label,(m.get(label)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1]).slice(0,10)}
export const db=()=>window.portalSupabaseClient;
export async function readAll(query){let result=[];for(let i=0;;i+=500){const {data,error}=await query().range(i,i+499);if(error)throw error;result.push(...data);if(data.length<500)return result}}
export async function readGoal(){const {data,error}=await db().from('job_application_settings').select('weekly_goal').eq('id',1).single();if(error)throw error;return data.weekly_goal}
export const jobFields='id,user_id,company,position,site,job_url,applied_date,application_status,recruitment_id,deleted_at,created_at,updated_at';

export const recommendation=r=>classifyApplication({company:r.company,jobUrl:r.job_url},window.K_BIGDATA_RECRUITMENTS||[]).label;
