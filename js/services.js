export const categories = {
  "career": {
    "id": "career",
    "label": "취업 · 진로",
    "english": "CAREER",
    "description": "목표 직무를 찾고 취업 준비 점검·입사지원·동문 연결로 이어가세요"
  },
  "learning": {
    "id": "learning",
    "label": "학습 · 역량",
    "english": "LEARNING",
    "description": "자격증·기술면접·공식 Reference와 기술 흐름을 함께 학습하세요"
  },
  "project": {
    "id": "project",
    "label": "프로젝트 · 성장",
    "english": "PROJECT & GROWTH",
    "description": "선배들의 결과물을 살펴보고 문제 해결형 졸업작품을 설계하세요"
  },
  "campus": {
    "id": "campus",
    "label": "학과 생활",
    "english": "CAMPUS LIFE",
    "description": "학습 공간과 학과 시설을 더 편리하게 이용하세요"
  }
};
export const services = [
  {id:"major-quiz",name:"전공퀴즈",englishName:"MAJOR QUIZ",category:"learning",url:"major-quiz.html",icon:"book",accent:"blue",order:8.55,description:"스프링 41문항과 빅데이터 처리 기술 60문항을 과목별로 학습하세요.",shortDescription:"전체 101문항 · 과목별 필터",tags:["스프링","Spring","MyBatis","웹프로그래밍","빅데이터","하둡","Hadoop","맵리듀스","객관식"],aliases:"전공 퀴즈 스프링 스프링부트 빅데이터 처리 기술 문제풀이",featured:false},
  {id:"engineer-written",name:"정보처리기사 필기 기출문제",englishName:"ENGINEER WRITTEN EXAM",category:"learning",url:"engineer-written.html",icon:"book",accent:"blue",order:9.44,description:"2022·2023·2024·2025년 1·2·3회와 2026년 1·2회 총 1,400문항을 5과목별·회차별로 학습하세요.",shortDescription:"과목별·회차별 문제풀이 및 실전 모의고사",tags:["정보처리기사","필기","기출문제","CBT"],aliases:"기사 필기 정보처리기사 문제은행",featured:false},
  {
    id:"industrial-written", name:"정보처리산업기사 필기 기출문제", englishName:"INDUSTRIAL ENGINEER WRITTEN EXAM",
    category:"learning", url:"industrial-written.html", icon:"book", accent:"blue", order:9.45,
    description:"2022~2026년 산업기사 필기 기출문제 840문항을 학습하세요.",
    shortDescription:"과목별·회차별 문제풀이 및 실전 모의고사",
    tags:["정보처리산업기사","필기","기출문제","CBT","문제은행"], aliases:"산업기사 필기 정보처리 필기 연도별 회차별 기출",featured:false
  },
  {id:'study',name:'자율학습 관리',englishName:'AFTER SCHOOL STUDY',category:'learning',url:'study.html',icon:'clipboard',accent:'blue',order:4.2,
   description:'매주 월요일 자율학습 계획을 등록하고 학습 시작·종료, 누적 공부시간과 실천율을 확인하세요.',
   shortDescription:'주간 학습계획 등록 및 학습시간 관리',
   tags:['자율학습','방과 후','공부시간','학습계획','미참여 사유'],aliases:'남아서 공부 방과후 귀가 계획 실천율 공부한 시간',featured:false},
  {
    id:"ncp", name:"NCP 기출문제", englishName:"NAVER CLOUD PRACTICE",
    category:"learning", url:"ncp.html", icon:"book", accent:"blue", order:9.2,
    description:"2025년 공개 복원기출 기반 학습문제 75개 · 원문 자료 6건",
    shortDescription:"네이버 클라우드 자격증 기출문제 풀이",
    tags:["NCP","NAVER CLOUD","NCP-200","NCP-202","NCP-207","클라우드","DevOps"],
    aliases:"네이버클라우드 NCP 자격증 Professional 문제풀이 연습문제 시험 준비", featured:false
  },
  {
    id:"coding", name:"기초 프로그래밍·명령어 450제", englishName:"PROGRAMMING & COMMAND PRACTICE",
    category:"learning", url:"coding.html", icon:"book", accent:"blue", order:8.5,
    description:"Java·C·Python 프로그래밍 300문제, SQL 100문제와 Ubuntu 명령어 50문제를 직접 연습하세요.",
    shortDescription:"Java·C·Python·SQL·Ubuntu 기초 문제풀이",
    tags:["Java","C언어","Python","SQL","Ubuntu","기초 프로그래밍","명령어"], aliases:"기초코딩 코딩 450제 신입생 기초 프로그래밍 명령어 변수 추적 파이썬 SQL C언어 자바 우분투 리눅스 한줄주석", featured:false
  },
  {
    id:"learning-videos", name:"기초 학습영상", englishName:"LEARNING VIDEOS",
    category:"learning", url:"https://ai.k-bigdata.kr/learning/", icon:"book", accent:"blue", order:8.52,
    description:"컴퓨터·개발 기초, Java, SQL, 리눅스·VMware 학습영상으로 개념을 익힌 다음 기초학습 문제를 풀어보세요.",
    shortDescription:"무료 공개 4개 과정 · 75강",
    tags:["컴퓨터","Java","SQL","Linux","VMware","쇼츠"], aliases:"학습동영상 유튜브 재생목록 예비 신입생 기초 학습영상 강의", featured:false
  },
  {
    id:"k-bigdata-hub", name:"K-BigData Hub · GitHub 연동", englishName:"K-BIGDATA HUB",
    category:"learning", url:"k-bigdata-hub.html", icon:"book", accent:"blue", order:8.6,
    description:"우리 학과 학생이 개발한 Chrome 확장 프로그램을 설치하고 기초 코딩 풀이 코드를 GitHub에 등록하세요.",
    shortDescription:"코딩 문제 풀이 코드 GitHub 저장 (11기 박성현 학생 개발)",
    tags:["GitHub","Chrome","확장 프로그램","코딩","포트폴리오"], aliases:"깃허브 크롬 확장프로그램 K-BigData Hub 소스코드 저장 설치 사용법", featured:false
  },
  {
    id:"practical", name:"기존 정보처리 실기 코딩·SQL", englishName:"PAPER FIRST PRACTICE", legacy:true,
    category:"learning", url:"practical.html", icon:"book", accent:"blue", order:9.5,
    description:"정보처리기사·산업기사 실기 C, Java, Python, SQL 비공식 복원기출을 직접 손으로 풀어보세요.",
    shortDescription:"Java·C·Python·SQL 실기 문제풀이",
    tags:["C","Java","Python","SQL"], aliases:"실기 코딩 SQL 문제은행 종이 풀이 복원기출 정보처리기사 정보처리산업기사 오답노트", featured:false
  },
  {id:"practical-rounds",name:"정보처리산업기사 실기 기출문제",englishName:"INDUSTRIAL ENGINEER PRACTICAL EXAM",category:"learning",url:"practical-rounds.html",icon:"book",accent:"blue",order:9.5,description:"회차별 기출문제와 유형별 학습, 실전 모의고사를 이용하세요.",shortDescription:"14회차 · 280문항 · C·Java·Python·SQL·이론",tags:["정보처리산업기사","실기","기출문제","모의고사"],aliases:"산업기사 실기 회차별 유형별 문제은행 오답노트",featured:false},
  {
    "id": "ready",
    "name": "취업 준비 점검",
    "englishName": "Career Ready",
    "category": "career",
    "description": "GitHub, 이력서, 자기소개서, 프로젝트, 자격증 등 취업 준비 현황을 등록하고 점검하는 서비스",
    "shortDescription": "이력서·자기소개서·포트폴리오 준비 현황 관리",
    "url": "ready.html",
    "icon": "clipboard",
    "accent": "blue",
    "tags": [
      "GitHub",
      "이력서",
      "자기소개서",
      "프로젝트",
      "포트폴리오"
    ],
    "featured": true,
    "order": 1
  },
  {
    id:"recruit",
    name:"추천 채용공고",
    englishName:"Job Openings",
    category:"career",
    description:"학과에서 확인한 현재 채용공고를 한 곳에서 보고 지원현황 등록까지 바로 연결하는 서비스",
    shortDescription:"학과 추천 기업의 채용정보 확인",
    url:"recruit.html",
    icon:"clipboard",
    accent:"blue",
    tags:["채용공고","기업","신입","입사지원"],
    featured:true,
    order:1.5
  },
  {
    "id": "apply",
    "name": "입사지원 현황",
    "englishName": "Job Apply",
    "category": "career",
    "description": "학생별 기업 입사지원 내용을 등록하고 주간 지원 목표 및 지원 현황을 확인하는 서비스",
    "shortDescription": "기업별 입사지원 및 진행 상황 관리",
    "url": "apply.html",
    "icon": "send",
    "accent": "indigo",
    "tags": [
      "기업지원",
      "지원직무",
      "주간목표",
      "지원이력"
    ],
    "featured": false,
    "order": 2
  },
  {
    "id": "alumni",
    "name": "졸업생 네트워크",
    "englishName": "Alumni Network",
    "category": "career",
    "description": "졸업생 정보, 채용정보, 동문소식 및 선배와의 연락을 지원하는 학과 네트워크 서비스",
    "shortDescription": "졸업생 취업정보 및 선후배 교류",
    "url": "alumni/index.html",
    "icon": "users",
    "accent": "purple",
    "tags": [
      "졸업생",
      "채용정보",
      "동문소식",
      "선배연락"
    ],
    "featured": false,
    "order": 3
  },
  {
    id:"schedule",
    name:"학과 주요 일정",
    englishName:"Department Schedule",
    category:"campus",
    description:"학사·시험·프로젝트·취업·자격증·행사를 달력과 목록으로 확인하는 학과 주요 일정 서비스",
    shortDescription:"학사·시험·취업·학과 행사 일정",
    url:"schedule.html",
    icon:"calendar",
    accent:"cyan",
    tags:["학사","시험","프로젝트","취업","자격증","행사","달력"],
    aliases:"학과 일정 학사 일정 일정표 날짜 달력 공지",
    featured:false,
    order:3.5
  },
  {
    "id": "room",
    "name": "프로젝트실 예약",
    "englishName": "Project Room",
    "category": "campus",
    "description": "빅데이터소프트웨어공학과 프로젝트실 8318호와 8319호의 예약 및 사용 현황을 확인하는 서비스",
    "shortDescription": "8318호·8319호 예약 및 이용 현황",
    "url": "room.html",
    "icon": "calendar",
    "accent": "cyan",
    "tags": [
      "8318",
      "8319",
      "예약",
      "프로젝트",
      "스터디"
    ],
    "featured": false,
    "order": 4
  },
  {
    "id": "help",
    "name": "학과 요청 · 신고",
    "englishName": "Help Desk",
    "category": "campus",
    "description": "장비·시설 고장 및 학과 운영과 관련한 요청사항을 등록하고 처리상태를 확인하는 서비스",
    "shortDescription": "시설·장비 고장 신고 및 요청사항 관리",
    "url": "help.html",
    "icon": "wrench",
    "accent": "teal",
    "tags": [
      "시설",
      "장비",
      "고장신고",
      "요청사항"
    ],
    "featured": false,
    "order": 5
  },
  {
    "id": "portfolio",
    "name": "학과 포트폴리오",
    "englishName": "Project Archive",
    "category": "project",
    "description": "졸업생과 재학생이 만든 졸업작품 및 프로젝트실습 소프트웨어의 시연 기록을 살펴보는 서비스",
    "shortDescription": "재학생과 졸업생의 프로젝트 및 졸업작품 모음",
    "url": "https://portfolio.k-bigdata.kr/",
    "icon": "users",
    "accent": "purple",
    "tags": [
      "졸업작품",
      "프로젝트실습",
      "시연영상",
      "아이디어"
    ],
    "featured": false,
    "order": 6
  },
  {
    "id": "competition",
    "name": "공모전 관리",
    "englishName": "Competition Management",
    "category": "project",
    "description": "공모전 팀 구성 및 개인별 주간보고, 일정과 개발 진척도를 확인하세요.",
    "shortDescription": "팀별 프로젝트 진행 및 주간보고",
    "url": "competition.html",
    "icon": "clipboard",
    "accent": "blue",
    "tags": ["한이음", "드림업", "공모전", "주간보고"],
    "featured": false,
    "order": 7
  },
  {
    "id": "project-guide",
    "name": "졸업작품 주제 가이드",
    "englishName": "Problem Solving Guide",
    "category": "project",
    "description": "기술부터 정하지 않고 실제 문제를 발견해 소프트웨어 서비스로 해결하는 주제 선정 안내",
    "shortDescription": "졸업작품 주제 선정 및 프로젝트 기획",
    "url": "project-guide.html",
    "icon": "clipboard",
    "accent": "blue",
    "tags": [
      "문제발견",
      "사용자",
      "MVP",
      "검증"
    ],
    "featured": false,
    "order": 7
  },
  {
    "id": "jobs",
    "name": "IT 직무 가이드",
    "englishName": "IT Career Guide",
    "category": "career",
    "shortDescription": "IT 직무별 주요 업무 및 필요 역량",
    "description": "실제 IT 직무의 역할과 필요한 기술을 이해하세요.",
    "icon": "users",
    "order": 0,
    "url": "jobs.html",
    "accent": "blue",
    "tags": [],
    "featured": false
  },
  {
    "id": "resume",
    "name": "자기소개서 작성 가이드",
    "englishName": "Cover Letter Guide",
    "category": "career",
    "shortDescription": "항목별 작성 방법 및 자기소개서 예시",
    "description": "신입 IT 직무 자기소개서 작성 원칙, 항목별 좋은 예시·나쁜 예시, AI 프롬프트 템플릿을 제공합니다.",
    "icon": "clipboard",
    "order": 0.5,
    "url": "resume.html",
    "accent": "indigo",
    "tags": ["자기소개서", "좋은 예시", "나쁜 예시", "AI 프롬프트"],
    "aliases": "자소서 자기소개서 작성법 지원동기 성장과정 성격 장단점 직무역량 프로젝트 협업 입사 후 포부 AI 프롬프트",
    "featured": false
  },
  {
    "id": "certifications",
    "name": "IT 자격증",
    "englishName": "IT Certifications",
    "category": "learning",
    "shortDescription": "IT 분야별 자격증 및 취득 정보",
    "description": "교육과 IT 직무에 관련된 주요 자격증을 확인하세요.",
    "icon": "clipboard",
    "order": 9,
    "url": "certifications.html",
    "accent": "blue",
    "tags": [],
    "featured": false
  },
  {
    "id": "interview",
    "name": "기술면접 문제은행",
    "englishName": "Interview Practice",
    "category": "learning",
    "shortDescription": "IT 직무별 기술면접 예상 질문 및 답변 연습",
    "description": "신입 IT 기술면접 핵심 질문을 짧게 반복 연습하세요.",
    "icon": "users",
    "order": 10,
    "url": "interview.html",
    "accent": "blue",
    "tags": [],
    "featured": false
  },
  {
    "id": "docs",
    "name": "개발 공식문서",
    "englishName": "Developer Docs",
    "category": "learning",
    "shortDescription": "프로그래밍 언어 및 개발 기술 공식문서 모음",
    "description": "정확한 기술 사용법과 공식 Reference를 확인하세요.",
    "icon": "clipboard",
    "order": 11,
    "url": "docs.html",
    "accent": "blue",
    "tags": [],
    "featured": false
  },
  {
    "id": "tech-blog", "name": "기술 블로그", "englishName": "TECH BLOG",
    "category": "learning", "url": "https://prof.k-bigdata.kr/blog/",
    "description": "AI·클라우드·DevOps·빅데이터 등 최신 IT 기술과 실무 흐름을 학습하세요.",
    "shortDescription": "AI·빅데이터·클라우드 등 최신 IT 기술 학습",
    "source": "이협건 교수 기술 블로그", "aliases": "Kubernetes 쿠버네티스 K8s 데브옵스 클라우드 기술 변화 블로그",
    "icon": "book", "accent": "blue", "tags": ["AI", "Cloud Native", "DevOps", "Big Data"],
    "featured": false, "order": 12
  }
];

export const serviceKind = service => ["tech-blog","learning-videos"].includes(service.id) ? "EXTERNAL" : ["alumni","ready","competition"].includes(service.id) ? "SERVICE" : /^https:\/\//.test(service.url) ? "SERVICE" : "GUIDE";
export const serviceAudience = service => ["ready","apply","room","help","competition"].includes(service.id) ? "학생 운영" : service.id === "alumni" ? "동문 네트워크" : ["portfolio","tech-blog","learning-videos"].includes(service.id) ? "공개 참고자료" : "포털 학습";
export const isExternal = url => /^https:\/\//.test(url);
export const studentJourney = [
  {id:"jobs", title:"직무 탐색", description:"어떤 일을 하고 무엇을 준비할지 찾기"},
  {id:"docs", title:"기술 학습", description:"공식 Reference와 실무 흐름 함께 읽기", companion:"tech-blog"},
  {id:"certifications", title:"자격증·실기 준비", description:"목표 직무에 맞는 자격과 실기 연습", companion:"practical-rounds"},
  {id:"project-guide", title:"프로젝트", description:"사용자 문제를 발견하고 구현·검증하기", companion:"portfolio"},
  {id:"resume", title:"자기소개서", description:"내 경험을 직무와 연결해 설득력 있게 정리하기"},
  {id:"interview", title:"기술면접", description:"자신의 말로 설명하고 꼬리질문 연습하기"},
  {id:"ready", title:"취업 준비 점검", description:"GitHub·포트폴리오·이력서 확인하기"},
  {id:"apply", title:"입사지원", description:"실제 지원 기업과 진행 상황 관리하기"},
  {id:"alumni", title:"졸업생 네트워크", description:"선배의 경험과 채용 정보 나누기"}
];
export const quickActions = ["coding","practical-rounds","certifications","docs"];
export const portalNavLinks = [
  {id:"jobs",label:"직무",group:"career"},
  {id:"recruit",label:"채용공고",group:"career"},
  {id:"resume",label:"자소서",group:"career"},
  {id:"ready",label:"취업준비",group:"career"},
  {id:"apply",label:"입사지원",group:"career"},
  {id:"alumni",label:"졸업생",group:"career"},
  {id:"certifications",label:"자격증",group:"learning"},
  {id:"ncp",label:"NCP 기출문제",group:"learning"},
  {id:"major-quiz",label:"전공퀴즈",group:"learning"},
  {id:"coding",label:"기초학습",group:"learning"},
  {id:"learning-videos",label:"학습영상 ↗",group:"learning"},
  {id:"k-bigdata-hub",label:"GitHub 연동",group:"learning"},
  {id:"study",label:"자율학습",group:"learning"},
  {id:"practical-rounds",label:"정보처리산업기사 실기 기출문제",group:"learning"},
  {id:"engineer-written",label:"기사 필기",group:"learning"},
  {id:"industrial-written",label:"산업기사 필기",group:"learning"},
  {id:"interview",label:"기술면접",group:"learning"},
  {id:"docs",label:"공식문서",group:"learning"},
  {id:"tech-blog",label:"기술블로그 ↗",group:"learning"},
  {id:"competition",label:"공모전 관리",group:"project"},
  {id:"project-guide",label:"프로젝트가이드",group:"project"},
  {id:"portfolio",label:"포트폴리오 ↗",group:"project"},
  {id:"schedule",label:"학과일정",group:"campus"},
  {id:"room",label:"프로젝트실",group:"campus"},
  {id:"help",label:"학과요청",group:"campus"}
];
// Backward-compatible alias for older code/tests.
export const learningLinks = portalNavLinks;
export const footerLinks = [
  {name:"학과 공식 홈페이지", url:"https://www.kopo.ac.kr/kangseo/content.do?menu=1547"},
  {name:"학과 홍보 홈페이지", url:"https://ai.k-bigdata.kr/"},
  {name:"교수 기술 블로그", url:"https://prof.k-bigdata.kr/blog/"},
  {name:"학과 포트폴리오", url:"https://portfolio.k-bigdata.kr/"},
  {name:"프로젝트 작품전시회", url:"https://contest.k-bigdata.kr/"}
];
