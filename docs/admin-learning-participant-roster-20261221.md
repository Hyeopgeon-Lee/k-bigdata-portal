# 관리자 문제 풀이 학생 명단 — 구현 검증표 (2026-12-21)

- 기준: main 0e6ccc9973b5bc2e91155045bdb1e20bd664ec9d, admin/learning.html의 학년별 학습 대시보드.
- 비교 대상: 기존 관리자 자율학습/필기시험/전공퀴즈 학생 명단, admin-mobile.css 공통 버튼 규격, admin/css/learning-visualization.css 기존 상태 색.
- 학생용 문제 풀이 7개 서비스는 수정하지 않았다. 관련 경로의 공통 디자인 회귀 및 실측은 미실행.
- 대상: 전체·참여·미참여, 학년, 과목, 날짜, 문제별 참여·정답·오답·미판정.
- PC: 우측 모달, 모바일(700px 이하): 전체 화면 모달. 검색/정렬, 키보드 Escape, 닫기, 원래 버튼 포커스, 개인별 세부 수치.
- DB: 운영 변경 없는 신규 read-only RPC. 서버 슈퍼 관리자 검사, 학적 스냅샷 기준, 소규모 문제 집계 제한, 인원 불일치 시 명단 미반환. 과거 이름은 현재 프로필(없으면 이름 미확인), 풀이 기록은 보존된 기록을 재조회하므로 동일 인원이라도 과거 개별 명단의 완전한 복원은 보장하지 않는다.
- 기존 집계/내보내기 함수 및 스냅샷 포맷 변경 없음. 명단은 공유 이미지·복사·로컬 저장에 포함하지 않는다.

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| JS 문법, 신규 RPC 범위/권한/집계 계약 정적 검사 | PASS | node --check, learning-participant-roster.test.mjs 3/3 |
| 기존 차트/정답·오답 표시·공유 회귀 | PASS | admin-learning-visualization.test.mjs |
| 파일 변경 충돌·버전 일관성 | PASS (확보한 파일 범위) | git diff --check, asset-versioning.mjs |
| 360/390/768/1280/1440 실제 Chromium 렌더링 및 스크린샷 | NOT_TESTED | 로컬 Chromium 본체와 Playwright 브라우저 미설치; browser.mjs CI 연결 |
| 기존 관리자 화면 교차 computed style/시각 비교 | NOT_TESTED | 브라우저 실행 불가 |
| SQL 실제 실행/권한/통계 일치 | NOT_TESTED | 로컬 PostgreSQL/PGlite 미설치; db.mjs CI 연결 |
| 전체 저장소/기존 브라우저 회귀 | NOT_TESTED | 직접 clone TLS 인증서 제약; GitHub 파일별 읽기 |
| 운영 DB 적용 및 실관리자 조회 | NOT_TESTED | 구현만 요청, 운영 변경 금지 |

배포 gate: BLOCKED. 새 브랜치/검토 PR에서 CI 실행 및 캡처 육안 검수, 운영 DB 마이그레이션 전 권한/기존 데이터 보존 확인, 7서비스 공통 디자인 적용 범위 확인 후 배포 승인. DB RPC를 프론트보다 먼저 적용하고 기존 URL에서 실관리자/일반학생 권한 및 개인정보 미노출 확인. 롤백은 프론트 이전 버전 복구, 신규 RPC 접근 제거(기존 데이터 변경 없음).

CI 1차: 관리자 정적 검사와 PostgreSQL 통합 단계 성공. 공통 CSS 버전 불일치(preflight, faculty) 및 학년별 버튼 추가에 따른 기존 단일 버튼 선택자 실패 발견으로 신규 패널 CSS를 전용 파일로 분리하고 공통 CSS는 복구했다. 재검증 전 배포 금지.
기존 학년별 집계 문구 구분자를 보존하고 상세 보기 테스트는 실제 버튼명으로 선택하도록 보완했다.
