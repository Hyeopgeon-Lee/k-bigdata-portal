import {questions, supplementaryQuestions, allInterviewQuestions} from "../data/interview-questions.js?v=20261203-interview-1";
import {getInterviewGlossary} from "../data/interview-glossary.js?v=20261203-interview-1";
export {questions, supplementaryQuestions, allInterviewQuestions, getInterviewGlossary};
export {interviewSources} from "../data/interview-sources.js?v=20261203-interview-1";

export const interviewGroups = [...new Set(questions.map(q => q.group))];
export const interviewJobTags = ["공통", "백엔드", "Java", "데이터엔지니어", "AI개발", "클라우드", "DevOps"];
export const interviewPriorities = ["필수", "직무별", "심화", "보충문항"];
export const questionSearchText = q => [q.id, q.code, q.displayCode, q.group, q.category, q.subCategory, q.question,
  q.priority, q.shortAnswer, q.detailedAnswer, q.aliases, ...q.keywords, ...q.followUps, ...q.jobTags,
  ...getInterviewGlossary(q).flatMap(term=>[term.title,term.definition,term.meaning])].join(" ");
// Keep all prior category URLs working, but do not filter by stale historical codes.
const legacyCategories = Object.freeze({
 "Java":"Java·객체지향","자료구조 / 알고리즘":"자료구조·알고리즘","자료구조·Java 컬렉션":"자료구조·알고리즘","컴퓨터공학 기초":"자료구조·알고리즘",
 "데이터베이스 / SQL":"데이터베이스·SQL","Spring Boot":"Spring Boot·MyBatis·JPA","Spring Boot·Backend":"Spring Boot·MyBatis·JPA",
 "네트워크":"네트워크·HTTP·웹 보안","네트워크·Web·HTTP":"네트워크·HTTP·웹 보안","Linux":"운영체제·Linux","운영체제":"운영체제·Linux",
 "Git·GitHub":"Git·SW공학·테스트","소프트웨어공학·협업":"Git·SW공학·테스트",
 "Docker":"Docker·클라우드·DevOps","Docker·Kubernetes":"Docker·클라우드·DevOps","DevOps":"Docker·클라우드·DevOps",
 "DevOps·Cloud Native·MSA":"Docker·클라우드·DevOps","Kubernetes":"Docker·클라우드·DevOps","MSA":"Docker·클라우드·DevOps","Cloud":"Docker·클라우드·DevOps",
 "AI / 빅데이터":"Python·AI·빅데이터","AI·데이터 기초":"Python·AI·빅데이터"
});
export const normalizeInterviewCategory = category => Object.hasOwn(legacyCategories,category) ? legacyCategories[category] : category;
export function matchesInterviewCategory(question, category) {
  category=normalizeInterviewCategory(category);
  return category === "전체" || question.group === category;
}
// For the mixed pool, prioritize essential knowledge (7 of 10 where available).
// An explicit job/priority/subject filter always controls the available pool, and
// smaller pools gracefully fill from the remaining questions without duplicates.
export function selectRandomQuestions(pool, count, random = Math.random) {
  const shuffle = values => {
    const items = [...values];
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  };
  const unique = [...new Map(pool.map(q => [q.id, q])).values()];
  const target = Math.min(Math.max(0, Math.floor(count)), unique.length);
  if(!target)return [];
  const balanced=(items,n)=>{
    const buckets=shuffle([...new Set(items.map(q=>q.group))]).map(group=>shuffle(items.filter(q=>q.group===group)));
    const out=[];
    while(out.length<Math.min(n,items.length)){
      for(const bucket of buckets)if(bucket.length&&out.length<n)out.push(bucket.pop());
    }
    return out;
  };
  const essential=unique.filter(q=>q.priority==="필수");
  const other=unique.filter(q=>q.priority!=="필수");
  const requested=target===1?(random()<0.7?1:0):Math.round(target*.7);
  const required=Math.min(essential.length,Math.max(target-other.length,requested));
  return shuffle([...balanced(essential,required),...balanced(other,target-required)]);
}
