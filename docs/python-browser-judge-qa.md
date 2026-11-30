# Python 기초 100제 브라우저 자동 채점

## 운영 구조
- Python 3.14 (Pyodide 314.0.8)만 사용. 코드 실행과 테스트 검사는 브라우저의 opaque-origin sandbox iframe 및 일회성 Web Worker에서 수행한다. Judge0, LLM, GPU, 별도 실행 서버는 필요하지 않다.
- 100문제의 원래 예제 입력·출력, 힌트, 정답과 설명 유지. 테스트는 공통의 versioned 데이터 파일에서 사용한다(318개). 명시적 풀이 조건은 AST 검사, 함수 10문제의 반환값과 계약은 실제 호출로 검사한다.
- 동일 실행 요청은 코드 스냅샷에 고정된다. 각 테스트 2.5초, 시작 45초, 코드 10,000자, 출력 12,000자 제한. 사용자 취소 및 문제 이동 시 실행기를 제거한다.
- 최신 제출 코드·판정만 Supabase의 기존 learning_attempts에 직접 저장한다. 실패 시 메모리에만 동일 client_attempt_id를 유지하여 재시도한다. 새 Python 코드·시도·자가평가의 localStorage/sessionStorage 쓰기는 하지 않는다. 다른 과목 및 기존 서버 기록은 유지한다. 기존 기기에 남아 있는 레거시 데이터는 강제 삭제하지 않는다.
- 브라우저 판정과 테스트 케이스의 신뢰 수준은 **연습용(client)**이다. 테스트 케이스, 채점 로직, 결과는 학생이 브라우저 도구로 확인하거나 변경할 수 있으며 엄격한 시험/부정행위 판정용으로 사용할 수 없다. 브라우저 특성상 하드 메모리 제한은 제공하지 않는다. 향후 시험용은 서버 측 격리 실행기가 필요하다.
- 최초 실행 시 고정 CDN 런타임 다운로드 필요. 캡처한 코드·정답은 CDN 또는 별도 실행 API로 전송하지 않는다. CDN 자산 HTTP 캐시와 로그인·UI 설정은 학습 코드·판정 저장과 별개이다.

## 재현
```sh
npm install --no-save --no-package-lock pyodide@314.0.8 playwright@1.56.1
npx playwright install --with-deps chromium
node scripts/qa-coding-python.mjs
node scripts/qa-python-judge.mjs
node --test tests/*.test.mjs
python3 -m http.server 8765 --bind 127.0.0.1
# 다른 터미널
node tests/python-judge-browser.mjs
node tests/python-judge-isolation-browser.mjs
node tests/python-judge-admin-browser.mjs
node tests/coding-page-browser.mjs
```

브라우저 QA는 실제 Pyodide 배포 패키지와 격리된 모의 Supabase 계정으로 실행한다. 테스트용 DB fixture의 저장은 운영 사이트의 브라우저 저장과 무관하다. 외부 CDN 접근이 제한된 곳에서는 설치된 CodeMirror 모듈을 네트워크 모의로 제공하여 동일 편집기 코드를 검증할 수 있다. 운영 마이그레이션 적용 시 기존 RLS/권한과 새 관리자 RPC의 권한을 확인한다.
