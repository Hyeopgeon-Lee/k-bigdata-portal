# 포털 QR 접속 안내 및 검증

## 영구 주소

- 학과 요청: `https://portal.k-bigdata.kr/qr.html?service=help`
- 졸업생 네트워크: `https://portal.k-bigdata.kr/qr.html?service=alumni`
- 프로젝트실 예약: `https://portal.k-bigdata.kr/qr.html?service=room`

QR에는 공개 서비스 키만 들어간다. 목적지 경로를 바꾸더라도 위 주소는 유지하고 `js/portal-qr.mjs`의 고정 매핑만 수정한다. 임의 리디렉션 URL은 받지 않는다. `qr.html`은 포털 공통 인증 화면만 표시하는 진입 페이지이므로 공통 서비스 메뉴 생성 대상은 아니다.

기존 Supabase Auth 세션 및 서버 `portal_bootstrap` 판정을 재사용하며, 목적지 서비스도 기존 자체 인가와 RLS를 다시 확인한다. QR 접속을 위해 새 DB, 계정, 토큰 또는 추가 로컬 저장소를 만들지 않는다. 학과 요청은 기존 write 권한, 프로젝트실은 write 또는 관리자 권한, 졸업생 네트워크는 read 권한을 요구한다. 승인/학적 상태, 90일 세션 만료 및 기존 회원가입 방침은 유지한다.
직접 졸업생 네트워크 홈에 미로그인 진입하면 고정 QR 경로에서 로그인 후 홈으로 돌아간다. 졸업생 하위 페이지 및 승인·권한 오류는 기존 포털 홈 fallback을 유지해 리디렉션 루프를 예방한다.

회원가입 인증/비밀번호 재설정 메일의 redirectTo에는 해당 고정 QR 주소만 포함된다. `docs/auth-setup.md`에 기록된 운영 도메인 redirect wildcard를 사용한다. 실제 메일은 검증 중 발송하지 않았다. 브라우저 간 세션은 자동 공유되지 않으므로 새 스마트폰 또는 앱 내 브라우저에서는 그 브라우저에서 로그인해야 한다.

## 검증 근거(2026-12-01)

기준: 운영 소스 main `45bce0a`, 학과 요청 기존 로그인 카드. 변경: QR 로그인 카드(기존 CSS와 컴포넌트 재사용). Chromium 로컬 HTTP, 인증 및 서비스 API 모의 서버, 글꼴/콘솔/스크린샷 검증. 실제 계정이나 운영 DB 변경 없음.

| 항목 | 결과 | 근거 |
|---|---|---|
| 기존 인증 컴포넌트의 글꼴, 크기, 굵기, 줄높이, 색상, 배경, radius, padding, width, minHeight | PASS | 5개 요소의 computed style 정확 일치, 서비스 3개 × 폭 5개 |
| 반응형 360/390/768/1280/1440 | PASS | 15개 실제 렌더링 캡처와 가로 넘침 검사 |
| 버튼 및 입력 터치 크기, 초기 입력 포커스, 링크 | PASS | 높이 43px 이상, 기존 키보드·focus CSS 유지, 정상/오류 경로 클릭 |
| 인증 상태·권한·만료·오류 | PASS | 로그인 오류, 세션 재사용, 졸업생 제한, 관리자 예약, 승인 대기, 만료 처리, 임의 외부 URL 거부, 모듈 로드 실패 |
| 비밀번호 재설정/가입 후 목적지 | PASS (모의 Auth) | redirectTo, 복구 이벤트, 새 비밀번호 설정 후 로그인 및 해당 목적지 이동 |
| 기존 단위/회귀 | PASS | `node --test tests/*.test.mjs` 212개, generated shell/asset version 일치 |
| 운영 실계정 로그인 및 실메일 | NOT_TESTED | 실사용 회원 인증/메일 발송은 수행하지 않음 |
| 실제 iOS/Android 기기 | NOT_TESTED | 로컬 Chromium 반응형 검증, GitHub 기존 브라우저 행렬에 QR 테스트 추가 |
| CMS | NOT_APPLICABLE | GitHub Pages 정적 포털 |

브라우저 검증 명령: 기존 Playwright Chromium 실행 환경에서 `python3 -m http.server 8765` 후 `node tests/portal-qr-browser.mjs`. 생성 캡처 및 실측 JSON은 `ui-screenshots/qr/`에 기록한다. CI는 기존 Shared portal shell QA 워크플로를 사용한다.

복구: 이 변경 커밋을 되돌리면 기존 기능과 인증으로 복귀한다. DB 스키마나 데이터를 수정하지 않았다. QR 안내물을 배포한 뒤에는 QR 전용 경로를 유지하거나 기존 포털 주소로 안내해야 한다.
