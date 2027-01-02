// Recommendations remain grade-specific; only verified practical submissions count as progress.
const practice=Object.freeze({id:"practical",title:"산업기사 실기 기출문제 2개 풀기",detail:"정답 여부와 관계없이 직접 제출한 문제를 집계합니다.",url:"practical-rounds.html",automatic:true});
export const TODAY_TASKS=Object.freeze({
 "1":Object.freeze([practice,
  {id:"docs",title:"개발 공식문서 주제 1개 공부하기",detail:"오늘 배운 기술을 하나 골라 읽어 보세요.",url:"docs.html"},
  {id:"project",title:"프로젝트 제작 단계 확인하기",detail:"기획·구현·테스트 중 현재 단계를 확인해 보세요.",url:"project-guide.html"}]),
 "2":Object.freeze([
  {id:"recruit",title:"추천 채용공고 1건 검토하기",detail:"직무·지원요건·마감일을 원문에서 확인하세요.",url:"recruit.html"},
  {id:"interview",title:"기술면접 답변 1개 직접 연습하기",detail:"답을 읽기 전에 자신의 말로 설명해 보세요.",url:"interview.html"},practice])
});
export function koreaDay(now=Date.now()){
 if(!Number.isFinite(now))return "";
 return new Date(now+9*3600000).toISOString().slice(0,10);
}
export function completedPracticalCount(attempts,day=koreaDay()){
 const done=new Set();
 for(const item of Array.isArray(attempts)?attempts:[]){
  if(!item||typeof item.questionId!=="string"||!item.questionId||!Number.isFinite(item.submittedAt))continue;
  if(item.viewedExplanation!==true||item.autoRevealed===true||koreaDay(item.submittedAt)!==day)continue;
  done.add(item.questionId);
 }
 return done.size;
}
export function makeDailyPlan(grade,attempts,day=koreaDay()){
 return makeDailyPlanFromCount(grade,Math.min(2,completedPracticalCount(attempts,day)),day);
}
export function makeDailyPlanFromCount(grade,completed,day=koreaDay()){
 const audience=grade==="2"?"2":"1",count=Math.max(0,Math.min(2,Number.isInteger(completed)?completed:0));
 const tasks=TODAY_TASKS[audience].map(task=>task.automatic?{...task,done:count===2,count,total:2}:task);
 return {grade:audience,day,tasks,count,total:2,next:tasks.find(task=>task.automatic&&!task.done)||tasks.find(task=>!task.automatic)||tasks[0]};
}
