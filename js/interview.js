import {questions} from "../data/interview-questions.js?v=20261009-reviewed-150-3";
import {getInterviewGlossary} from "../data/interview-glossary.js?v=20261009-glossary-1";
export {questions, getInterviewGlossary};
export {interviewSources} from "../data/interview-sources.js?v=20261009-reviewed-150-3";

export const interviewGroups = [...new Set(questions.map(q => q.group))];
export const interviewJobTags = ["공통", "백엔드", "Java", "데이터엔지니어", "AI개발", "클라우드", "DevOps"];
export const questionSearchText = q => [q.id, q.code, q.group, q.category, q.subCategory, q.question,
  q.shortAnswer, q.detailedAnswer, q.aliases, ...q.keywords, ...q.followUps, ...q.jobTags,
  ...getInterviewGlossary(q).flatMap(term=>[term.title,term.definition,term.meaning])].join(" ");
const legacyCategories = Object.freeze({"Linux":"운영체제·Linux","Kubernetes":"Docker·Kubernetes","MSA":"DevOps·Cloud Native·MSA","Cloud":"DevOps·Cloud Native·MSA","컴퓨터공학 기초":"자료구조 / 알고리즘"});
export const normalizeInterviewCategory = category => Object.hasOwn(legacyCategories,category) ? legacyCategories[category] : category;
export function matchesInterviewCategory(question, category) {
  category=normalizeInterviewCategory(category);
  return category === "전체" || question.group === category || question.category === category;
}
// Round-robin across shuffled fields; no duplication, no pool mutation, graceful short pools.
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
  const buckets = shuffle([...new Set(unique.map(q => q.group))])
    .map(group => shuffle(unique.filter(q => q.group === group)));
  const result = [], target = Math.min(Math.max(0, Math.floor(count)), unique.length);
  while (result.length < target) {
    for (const bucket of buckets) {
      if (bucket.length && result.length < target) result.push(bucket.pop());
    }
  }
  return shuffle(result);
}
