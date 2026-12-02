// The school year is July 1 through the last day of February (KST).
export const kstDate=()=>new Date(Date.now()+32400000).toISOString().slice(0,10);
export const seasonYear=(day=kstDate())=>Number(day.slice(0,4))-(Number(day.slice(5,7))<=2?1:0);
export const seasonStart=year=>String(year)+'-07-01';
export const seasonEnd=year=>String(Number(year)+1)+'-03-01'; // exclusive
export const inSeason=(day,year=seasonYear())=>day>=seasonStart(year)&&day<seasonEnd(year);
export const seasonRows=(rows,year)=>rows.filter(row=>inSeason(row.applied_date,year));
export function applicationAccess(context,day=kstDate(),write=globalThis.portalLearning?.write){
 const p=context?.profile,year=seasonYear(day),student=p?.signup_type==='student'&&p.approval_status==='approved'&&Number(p.academic_year)===2;
 const readable=!!student&&['enrolled','early_employment','leave'].includes(p.enrollment_status);
 const operating=inSeason(day,year);
 return {year,operating,readable,writable:readable&&!!write&&p.enrollment_status==='enrolled'&&operating,
  show:readable,reason:!readable?'입사지원은 승인된 2학년 재학생 전용 서비스입니다.':!operating?year+'학년도 입사지원은 7월 1일부터 이용할 수 있습니다.':p.enrollment_status!=='enrolled'?'현재 학적은 기존 지원 내역만 조회할 수 있습니다.':''};
}
export const mayShowApplication=()=>applicationAccess(globalThis.portalVerifiedContext).show;
export const mayRegisterApplication=()=>applicationAccess(globalThis.portalVerifiedContext).writable;
