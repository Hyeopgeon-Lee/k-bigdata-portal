import {categories, services, portalNavLinks} from './services.js?v=20270102-practical-menu-1';

export const shellVersion = '20261112-page-intro-2';
export const portalPages = {
  index: {title:'통합 포털', group:null},
  services: {title:'전체 서비스', group:null, directory:true, eyebrow:'ALL SERVICES', description:'필요한 서비스를 찾아보세요.', headingId:'directory-title'},
  coding: {title:'기초 코딩 450제', group:'learning', eyebrow:'CODING PRACTICE', description:'Java·C·Python·SQL·Ubuntu 문제풀이', headingId:'coding-heading', quiz:true},
  'k-bigdata-hub': {title:'K-BigData Hub · GitHub 연동', group:'learning', eyebrow:'STUDENT DEVELOPED · CHROME EXTENSION', description:'기초 코딩 문제의 내 풀이를 GitHub에 기록하는 Chrome 확장 프로그램입니다.'},
  study: {title:'자율학습 관리', group:null, navGroup:'learning', eyebrow:'STUDENT LEARNING · AFTER SCHOOL', description:'이번 주 자율학습을 계획하고 기록하세요.', locked:true},
  'study-absence': {title:'자율학습 미참여 사유', group:null, locked:true},
  mypage: {title:'마이페이지', group:null, locked:true},
  'my-certifications': {title:'나의 자격증', group:null, navGroup:'learning', locked:true},
  'weekly-report': {title:'나의 주간 리포트', group:null, navGroup:'learning', eyebrow:'STUDENT DASHBOARD · WEEKLY REPORT', description:'지난주 학습과 취업 준비를 돌아보고 이번 주를 계획하세요.', locked:true},
  'my-learning': {title:'나의 학습현황', group:null, navGroup:'learning', eyebrow:'STUDENT LEARNING · MY PROGRESS', description:'문제풀이와 오답 복습 현황을 확인하세요.', locked:true},
  'teacher-learning': {title:'학급 학습통계', group:null, navGroup:'learning', eyebrow:'SUPER ADMIN · WEEKLY LEARNING', description:'학생 학습 현황과 주간 메일 발송을 관리하세요.', locked:true},
  'engineer-written': {title:'정보처리기사 필기 기출문제',group:'learning',eyebrow:'WRITTEN EXAM',description:'2022·2023·2024·2025년 1·2·3회와 2026년 1·2회 총 1,400문항을 학습하세요.',headingId:'engineer-written-title',quiz:true},
  'industrial-written': {title:'정보처리산업기사 필기 기출문제', group:'learning', eyebrow:'WRITTEN EXAM', description:'2022~2026년 산업기사 필기 기출문제 840문항을 학습하세요.',headingId:'industrial-written-title',quiz:true},
  practical: {title:'기존 정보처리 실기 코딩·SQL', group:null, navGroup:'learning', eyebrow:'PRACTICAL EXAM', description:'정보처리기사·정보처리산업기사의 C·Java·Python·SQL 실기 기출문제를 학습하세요.', headingId:'portal-intro-title-practical', quiz:true},
  'practical-rounds': {title:'정보처리산업기사 실기 기출문제', group:'learning', eyebrow:'PRACTICAL EXAM', description:'회차별 문제를 학습하거나 연습용 실전 모의고사를 진행하세요.', quiz:true, locked:true},
  interview: {title:'기술면접 문제은행', group:'learning', eyebrow:'TECHNICAL INTERVIEW', description:'IT 직무 기술면접 문제풀이'},
  certifications: {title:'IT 자격증', group:'learning', eyebrow:'CERTIFICATIONS', description:'자격증별 시험 정보와 취득 시기를 확인하세요.'},
  "major-quiz": {title:"전공퀴즈",group:"learning",eyebrow:"MAJOR QUIZ",description:"전공별 객관식 퀴즈로 학습 내용을 점검하세요.",headingId:"major-quiz-title",quiz:true},
  ncp: {title:'NCP 기출문제', group:'learning', eyebrow:'NCP CERTIFICATION', description:'NCP Professional 공개 복원문제 75문항을 학습하고 원문 번호와 출처를 확인하세요.', headingId:'ncp-title', quiz:true},
  docs: {title:'개발 공식문서', group:'learning', eyebrow:'OFFICIAL DOCUMENTATION', description:'공식 기술문서를 찾아보세요.'},
  ready: {title:"취업 준비 점검",group:"career",eyebrow:"CAREER READINESS",description:"GitHub·포트폴리오·서류 준비 현황을 확인하세요.",locked:true},
  apply: {title:"입사지원 현황",group:"career",eyebrow:"JOB APPLICATIONS",description:"입사지원 내역을 등록하고 주간 목표를 확인하세요.",locked:true},
  jobs: {title:'IT 직무 가이드', group:'career', eyebrow:'IT CAREERS', description:'직무별 핵심 역량을 확인하세요.'},
  resume: {title:'자기소개서 작성 가이드', group:'career', eyebrow:'COVER LETTER GUIDE', description:'실제 경험과 행동을 근거로 지원 직무에 적합한 이유를 보여주는 자기소개서를 작성하세요.'},
  recruit: {title:'추천 채용공고', group:'career', eyebrow:'JOB OPENINGS', description:'학과 추천 채용공고'},
  competition: {title:"공모전 관리",group:"project",eyebrow:"PROJECT & GROWTH",description:"팀 구성, 주간보고 및 공모전 일정을 확인하세요.",locked:true},
  'project-guide': {title:'기술보다 문제에서 시작하세요', group:'project', eyebrow:'PROJECT GUIDE', description:'실제 사용자의 문제를 발견하고 소프트웨어 서비스로 해결하는 프로젝트를 설계하세요.'},
  schedule: {title:'학과 주요 일정', group:'campus', eyebrow:'DEPARTMENT SCHEDULE', description:'학과 일정을 확인하세요.', headingId:'schedule-title'},
  room: {title:'프로젝트실 예약', group:'campus', eyebrow:'PROJECT ROOM · STUDENT BOOKING', description:'8318호·8319호 예약', locked:true},
  help: {title:'학과 요청 · 문의', group:'campus', eyebrow:'STUDENT SERVICE · HELP DESK', description:'시설·수업·프로젝트 관련 요청을 등록하세요.', locked:true}
};
export const groups = Object.values(categories);
export const navigationItems = portalNavLinks.map(item=>{
  const service=services.find(service=>service.id===item.id);
  if(!service)throw new Error('Unknown navigation service: '+item.id);
  return {...item,url:service.url};
});
export const officialWebsite = 'https://www.kopo.ac.kr/kangseo/content.do?menu=1547';
