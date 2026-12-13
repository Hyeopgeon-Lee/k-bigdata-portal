# 관리자 학식 UI 개선 검증 계획
- 비교 기준: admin/mail.html의 event-fields select/date 입력, 공통 admin-kpis / admin-chart / users-table. 기존 관리자 헤더와 업무 메뉴 유지.
- 변경 범위: admin/lunch.html, admin/css/lunch-admin.css, admin/js/lunch.js. DB/RPC/배치 및 공개 학식 페이지 변경 없음.
- 360/390/768/1280/1440px의 실제 브라우저 검증: 이메일 관리와 select/date computed style 비교, KPI 4개, 차트, 학년 변경/조회, 가로 넘침, 콘솔 오류, 캡처. 기존 Desktop QA에 추가. 실제 결과는 CI 완료 후 판정.
- 운영 관리자 계정 직접 로그인 테스트 및 캡처 육안 검토: 미실행. 배포 전 필수 검증 완료 필요.
