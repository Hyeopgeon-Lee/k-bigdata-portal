# QR 학식 평가 — 검증용 브랜치
- 학생: /lunch.html (공개 조회, 기존 QR 로그인 후 평가); 관리자: /admin/lunch.html.
- DB migration draft: supabase/lunch-feedback-review.sql. **운영 DB 미적용**. 현재 관리자 권한 함수와 기존 포털 세션을 사용한다.
- Importer: python scripts/fetch-lunch.py --dry-run. 공식 사이트 .meal_box .week_move .week 날짜와 table.tbl_table.menu의 열을 검증한다. 배치는 월요일 07:30, 08:30, 09:30, 10:30, 11:00 및 화~금요일 10:00 KST.
- 배치는 기존 포털 방식과 동일한 GitHub OIDC 단기 토큰으로 전용 Edge Function(lunch-sync)을 호출한다. 서비스 키는 Supabase 내부 환경에서만 사용한다. main 브랜치의 특정 워크플로와 schedule/workflow_dispatch 이벤트에 한정한다. 수동 실행은 GitHub 권한 보유자가 Actions에서 수행한다.
- 평가 시간: 한국시간 당일 11:40 이후, 승인된 재학생(1·2학년), 현재 메뉴 버전에 한함. 투표 원자료는 private schema에 유지. 메뉴 변경 시 전체 평가 이전 버전과 삭제 음식 평가를 보존하되 현행 통계에는 제외.
- 검증 필요: 실제 정상 식단 HTML, 빈 식단/날짜 오류, DB migration과 RLS/권한/동시 투표, 로그인 후 QR 복귀, 관리자 UI/모바일 시각 회귀, Actions 실행/무료 사용량. 검증 완료 전 운영 브랜치 병합 금지.
- 엑셀에서 열 수 있는 UTF-8 BOM CSV 제공; native XLSX와 포털 내부 배치 dispatch API는 미구현.

- 2026-12-07~11 공식 과거 식단 HTML에서 음식명 내부 쉼표와 알러지유발 안내를 확인. 별도 안내 필드 및 날짜 행 검사 추가. QA workflow와 fixture 테스트 추가.

- 회귀 실패 원인: QR 전용 공개 화면의 shell 생성 대상 제외 누락, 관리자 업무 타일 개수 변경 미반영. 기존 qr.html 예외와 동일하게 lunch.html을 별도 페이지로 지정하고 관리자 공통 메뉴에 추가. SQL의 dollar quote 오류를 수정하고 격리 PostgreSQL 16 테스트를 추가함. 운영 환경에는 적용하지 않음.

- 2026-12-13: 격리 PostgreSQL 및 기존 권한/공통 레이아웃 CI 통과. Desktop QA에서 새 페이지를 기준 브랜치에서도 조회하려던 오류를 수정하고 신규 화면 360/390/768/1280/1440 폭, 평가 선택/취소, 관리자 통계와 CSV 버튼 검증을 추가.

- 배치 보안 강화: 별도 장기 서비스 키를 GitHub에 등록하지 않고 기존 OIDC 신뢰 모델을 사용. Edge Function 배포 및 실제 main 스케줄 호출 검증 필요.

- 브라우저 테스트 실패 원인은 공통 style.css의 인증 전 visibility:hidden. 학식 전용 CSS에서 main 요소만 공개 표시 예외 처리(다른 화면과 서버 권한 불변). 실제 브라우저 검사 유지.

- 공통 인증 숨김 규칙의 ID 선택자 우선순위를 반영해 학식 전용 main ID로 한정. 격리 Chromium fixture에서 360/390/768/1280/1440px 공개 표시·클릭·가로 넘침·인증 마커 부재 및 다른 요소 숨김 확인. 전체 포털 CI 별도 확인.
