export const springQuestions = [
  {
    "id": "WEB-R2-03-01",
    "week": 3,
    "stem": "의존성 주입에서 생성자 주입을 설명한 문장은?",
    "options": [
      "객체의 필드에만 의존 객체를 전달한다",
      "객체가 필요로 하는 의존 객체를 생성자를 통해 전달한다",
      "객체의 Setter 메서드로만 의존 객체를 전달한다",
      "의존 객체를 전달하지 않고 공통 로깅 기능만 분리한다"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-03-02",
    "week": 3,
    "stem": "AOP를 적용하여 여러 서비스에 공통으로 존재하는 로깅을 관리하는 목적은?",
    "options": [
      "모든 서비스에서 트랜잭션과 로깅을 제거한다",
      "각 서비스마다 동일한 로깅 코드를 반복한다",
      "로깅을 핵심 비즈니스 로직으로 변경한다",
      "핵심 로직과 로깅 로직을 분리한다"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-03-03",
    "week": 3,
    "stem": "컴포넌트를 스캔하여 빈 등록을 수행하는 스프링 어노테이션은?",
    "options": [
      "@Transactional",
      "@Configuration",
      "@ComponentScan",
      "@EnableAutoConfiguration"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-03-04",
    "week": 3,
    "stem": "빌드 과정 중 Java 소스 코드를 바이트코드로 변환하는 단계는?",
    "options": [
      "테스트",
      "패키징",
      "컴파일",
      "배포"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-03-05",
    "week": 3,
    "stem": "Maven의 mvn clean 명령이 수행하는 작업은?",
    "options": [
      "이전 빌드 파일 삭제",
      "로컬 저장소에 패키지 설치",
      "이전 빌드 파일 유지 및 배포",
      "Spring Boot 애플리케이션 실행"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-04-01",
    "week": 4,
    "stem": "공지사항 예제에서 날짜 관련 공통 기능을 모아 둔 클래스는?",
    "options": [
      "INoticeMapper",
      "CmmUtil",
      "DateUtil",
      "NoticeDTO"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-04-02",
    "week": 4,
    "stem": "MyBatis XML에서 SQL 문자열 직접 치환 없이 입력값을 파라미터로 바인딩하는 표기는?",
    "options": [
      "${DTO 변수명}",
      "#{DTO 변수명}",
      "parameterType",
      "resultType"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-04-03",
    "week": 4,
    "stem": "MyBatis의 조회 SQL에서 반환된 결과를 매핑할 객체 타입을 지정하는 속성은?",
    "options": [
      "resultType",
      "${DTO 변수명}",
      "parameterType",
      "#{DTO 변수명}"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-04-04",
    "week": 4,
    "stem": "공지사항 등록 화면을 단순 표시하는 요청에서 등록 SQL을 즉시 실행하지 않는 이유는?",
    "options": [
      "화면을 표시할 때마다 등록 SQL이 실행되기 때문이다.",
      "등록 화면에서 결과를 DB에 저장해야만 화면을 볼 수 있기 때문이다.",
      "등록 화면 표시와 실제 등록 요청은 별도 동작이기 때문이다.",
      "등록 화면은 JSP를 실행하지 않기 때문이다."
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-04-05",
    "week": 4,
    "stem": "Controller의 데이터 처리까지 정상 완료됐지만 지정된 JSP 경로가 잘못되어 404가 발생했다. 직접 수정해야 할 항목은?",
    "options": [
      "Mapper의 SQL id",
      "DB 접속 비밀번호",
      "Controller가 반환하는 뷰 경로와 실제 JSP 경로의 불일치",
      "브라우저 요청 포트"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-05-01",
    "week": 5,
    "stem": "Lombok의 @ToString을 DTO 클래스에 적용한 목적은?",
    "options": [
      "메일을 SMTP 서버에 발송한다",
      "메일 수신자를 DB에서 조회한다",
      "메일 발송 결과를 JSP에 표시한다",
      "toString() 메서드를 자동 생성한다"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-05-02",
    "week": 5,
    "stem": "@Value로 spring.mail.username 설정을 읽는 이유는?",
    "options": [
      "메일 제목을 자동 생성하기 위해",
      "설정 파일에 있는 발신 계정값을 변수에 주입하기 위해",
      "발송 결과를 JSP로 변환하기 위해",
      "메일 발송 메서드를 실행하기 위해"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-05-03",
    "week": 5,
    "stem": "메일 객체를 준비한 뒤 실제 발송 요청을 실행하는 메서드는?",
    "options": [
      "toString()",
      "CmmUtil.nvl()",
      "mailSender.send()",
      "request.getParameter()"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-05-04",
    "week": 5,
    "stem": "IMailService 인터페이스의 doSendMail 메서드 정의와 구현 클래스의 관계는?",
    "options": [
      "인터페이스는 발송 결과만 화면에 표시하고 구현 클래스는 요청을 받지 않는다",
      "인터페이스는 SQL 조회만 하고 구현 클래스는 JSP 경로만 반환한다",
      "인터페이스는 JSP 화면을 생성하고 구현 클래스는 메일 주소만 저장한다",
      "인터페이스는 기능을 명세하고 구현 클래스는 실제 전송 로직을 작성한다"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-05-05",
    "week": 5,
    "stem": "메일 발송의 성공·실패 결과를 사용자 화면에 표시하는 구성 요소는?",
    "options": [
      "IMailService",
      "JavaMailSender",
      "JSP",
      "MailDTO"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-06-01",
    "week": 6,
    "stem": "대칭키 암호화 방식과 해시 방식의 차이 중 복호화 가능 여부를 올바르게 설명한 문장은?",
    "options": [
      "AES는 키로 복호화할 수 있고 SHA-256은 복호화 연산을 제공하지 않는다",
      "SHA-256은 키로 복호화할 수 있고 AES는 복호화가 불가능하다",
      "AES와 SHA-256은 모두 키로 복호화할 수 있다",
      "AES와 SHA-256은 모두 복호화 연산이 없다"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-06-02",
    "week": 6,
    "stem": "Lombok의 @Getter와 @Setter가 DTO에서 자동 생성하는 것은?",
    "options": [
      "회원가입 결과와 인증번호",
      "필드의 조회 메서드와 설정 메서드",
      "JSON 문자열과 메일 본문",
      "SQL의 SELECT와 INSERT 문"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-06-03",
    "week": 6,
    "stem": "회원가입 예제에서 DB에 접근하여 SQL을 실행하는 계층은?",
    "options": [
      "Controller",
      "DTO",
      "JSP",
      "Mapper"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-06-04",
    "week": 6,
    "stem": "회원 ID 중복 검사에서 EXISTS_YN이 N일 때 해당 ID의 조회 결과 의미는?",
    "options": [
      "동일한 ID가 조회되지 않았다",
      "회원가입이 완료되었다",
      "동일한 ID가 조회되었다",
      "이메일 인증이 완료되었다"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-06-05",
    "week": 6,
    "stem": "IUserInfoService와 UserInfoService의 관계를 올바르게 설명한 것은?",
    "options": [
      "전자는 후자의 SQL Mapper이고 후자는 JSP이다",
      "전자는 기능 규격을 정의하고 후자는 이를 구현한다",
      "전자는 JSP 화면이고 후자는 SQL XML이다",
      "전자는 회원 데이터 DTO이고 후자는 DB 테이블이다"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-07-01",
    "week": 7,
    "stem": "JSP request 객체의 자바 타입은?",
    "options": [
      "HttpServletResponse",
      "HttpSession",
      "ServletContext",
      "HttpServletRequest"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-07-02",
    "week": 7,
    "stem": "sendRedirect로 페이지를 이동할 때 이전 요청과 새 요청의 관계는?",
    "options": [
      "세션을 종료해야만 새 요청이 발생한다",
      "브라우저가 새 요청을 보내지만 이전 request 객체를 그대로 사용한다",
      "클라이언트가 새 요청을 보내므로 같은 request 객체가 유지되지 않는다",
      "서버 내부 전달이므로 같은 request 객체를 유지한다"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-07-03",
    "week": 7,
    "stem": "HttpSession에 사용자 값을 저장하는 메서드는?",
    "options": [
      "invalidate()",
      "getParameter()",
      "getAttribute(String name)",
      "setAttribute(String name, Object value)"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-07-04",
    "week": 7,
    "stem": "pageContext 객체가 지원하는 범위의 조합은?",
    "options": [
      "session, application만",
      "request, session만",
      "page, request, session, application",
      "page, request만"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-07-05",
    "week": 7,
    "stem": "JSP 예외 처리 페이지에서 exception 내장 객체를 사용하기 위한 페이지 디렉티브의 설정은?",
    "options": [
      "isErrorPage=\"true\"",
      "request 값 조회",
      "session 값 삭제",
      "isErrorPage=\"false\""
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-08-01",
    "week": 8,
    "stem": "해시값을 이용하는 로그인 예제에서 비밀번호 원문을 복호화하지 않고 비교하는 대상은?",
    "options": [
      "입력 비밀번호 원문과 DB 해시값",
      "입력 비밀번호의 해시값과 DB의 회원 아이디",
      "입력 비밀번호의 해시값과 DB의 비밀번호 해시값",
      "입력 회원 아이디와 DB 비밀번호 해시값"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-08-02",
    "week": 8,
    "stem": "로그인 요청에서 ID와 비밀번호를 받아 Service에 전달하고 결과를 JSP에 전달하는 구성 요소는?",
    "options": [
      "DTO",
      "Mapper",
      "Controller",
      "JSP"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-08-03",
    "week": 8,
    "stem": "MyBatis에서 입력값 존재 여부에 따라 SQL 조건의 포함 여부를 결정하는 문법 요소는?",
    "options": [
      "parameterType",
      "if 조건절",
      "AS 별칭",
      "resultType"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-08-04",
    "week": 8,
    "stem": "비밀번호 찾기 예제에서 기존 비밀번호를 보여주는 대신 수행하는 작업은?",
    "options": [
      "기존 비밀번호의 해시값을 복호화한다",
      "회원가입을 다시 완료한다",
      "회원 아이디를 임의로 변경한다",
      "비밀번호 재설정 화면으로 이동한다"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-08-05",
    "week": 8,
    "stem": "비밀번호 재설정 기능을 DB에 반영하기 위해 Mapper.xml에 작성하는 SQL의 목적은?",
    "options": [
      "공지사항 조회수를 증가시킨다",
      "기존 회원의 비밀번호 정보를 변경한다",
      "기존 회원 아이디만 조회한다",
      "새 회원을 추가한다"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-09-01",
    "week": 9,
    "stem": "CSS 선택자에서 직계 자식과 모든 하위 요소를 구분하는 표기는?",
    "options": [
      "직계 자식은 공백, 모든 하위 요소는 >",
      "직계 자식은 >, 모든 하위 요소는 공백",
      "직계 자식은 +, 모든 하위 요소는 >",
      "직계 자식은 #, 모든 하위 요소는 +"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-09-02",
    "week": 9,
    "stem": "Java에서 HTML 응답을 분석하여 태그·속성·텍스트를 추출하는 데 사용하는 라이브러리는?",
    "options": [
      "Tesseract",
      "Jsoup",
      "JavaMailSender",
      "Ehcache"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-09-03",
    "week": 9,
    "stem": "영화 수집 테이블의 복합 기본키가 COLLECT_TIME과 SEQ일 때 허용되지 않는 두 레코드의 조합은?",
    "options": [
      "COLLECT_TIME과 SEQ가 모두 다르다",
      "두 레코드의 COLLECT_TIME과 SEQ가 모두 동일하다",
      "SEQ만 같고 COLLECT_TIME은 다르다",
      "COLLECT_TIME만 같고 SEQ는 다르다"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-09-04",
    "week": 9,
    "stem": "스프링에서 @Scheduled 기반 스케줄링을 활성화할 때 실습에서 추가하는 어노테이션은?",
    "options": [
      "@ResponseBody",
      "@EnableScheduling",
      "@EnableWebSocket",
      "@EnableCaching"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-09-05",
    "week": 9,
    "stem": "스프링 스케줄링에서 이전 실행이 끝난 시점부터 다음 실행까지의 간격을 지정하는 속성은?",
    "options": [
      "fixedDelay",
      "CRON",
      "initialDelay",
      "fixedRate"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-10-01",
    "week": 10,
    "stem": "이미지에서 인식된 문자열을 소리로 읽어 주는 기능의 명칭은?",
    "options": [
      "LSTM",
      "TTS",
      "Tesseract",
      "OCR"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-10-02",
    "week": 10,
    "stem": "Tesseract 4.x부터 적용된 학습 기반 문자 인식 알고리즘으로 자료에 명시된 것은?",
    "options": [
      "TTS",
      "OCR",
      "LSTM",
      "OpenCV"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-10-03",
    "week": 10,
    "stem": "세로로 작성된 한국어 문자를 인식하도록 제공된 학습 모델은?",
    "options": [
      "tessdata",
      "eng",
      "kor.traineddata",
      "kor_vert.traineddata"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-10-04",
    "week": 10,
    "stem": "이미지 문자 인식 실습에서 Service의 반환 결과로 명시한 것은?",
    "options": [
      "업로드한 파일의 문자 인식 결과",
      "회원가입 결과",
      "메일 발송 성공 여부",
      "공지사항 조회수"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-10-05",
    "week": 10,
    "stem": "OCR 서비스에서 한국어 대신 영어 문자 인식을 지정할 때 자료에 나온 언어 설정값은?",
    "options": [
      "kor_vert.traineddata",
      "kor",
      "tessdata",
      "eng"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-11-01",
    "week": 11,
    "stem": "API 요청에 필요한 날짜 같은 입력값을 의미하는 구성 요소는?",
    "options": [
      "Parameter",
      "Endpoint",
      "JSON",
      "Response"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-11-02",
    "week": 11,
    "stem": "호출량 제한이 명시된 API 문서를 읽을 때 확인해야 하는 수량은?",
    "options": [
      "API 응답 JSON 키의 문자열 길이",
      "서버 포트 번호",
      "DTO의 필드 개수",
      "허용된 분당 또는 일별 호출 수"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-11-03",
    "week": 11,
    "stem": "날씨 API 실습에서 인증키를 설정하는 스프링 부트 환경 설정 파일은?",
    "options": [
      "NetworkUtil",
      "WeatherDTO",
      "DateUtil",
      "application.properties"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-11-04",
    "week": 11,
    "stem": "날씨 API의 URL 호출 기능을 여러 곳에서 재사용하도록 만든 공통 클래스는?",
    "options": [
      "NetworkUtil",
      "WeatherDTO",
      "WeatherDailyDTO",
      "DateUtil"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-11-05",
    "week": 11,
    "stem": "여러 일자의 날씨 정보를 담기 위한 WeatherDTO 내부 데이터 구조는?",
    "options": [
      "API 키를 담는 문자열 하나",
      "일별 날씨 DTO 하나만",
      "일별 날씨 DTO의 List",
      "날짜 변환 함수 하나"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-13-01",
    "week": 13,
    "stem": "WebSocket 연결 전환이 완료된 뒤 메시지를 송수신하는 기본 단위는?",
    "options": [
      "프레임",
      "JSP 페이지",
      "SQL 쿼리",
      "HTTP 요청을 매 메시지마다 새 연결로 전송"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-13-02",
    "week": 13,
    "stem": "JavaScript WebSocket 연결이 정상적으로 수립될 때 발생하는 이벤트는?",
    "options": [
      "onopen",
      "onclose",
      "onerror",
      "onmessage"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-13-03",
    "week": 13,
    "stem": "수립된 WebSocket 연결로 클라이언트 메시지를 전송하는 메서드는?",
    "options": [
      "onmessage",
      "onclose",
      "send()",
      "onopen"
    ],
    "correct_index": 2
  },
  {
    "id": "WEB-R2-13-04",
    "week": 13,
    "stem": "ChatHandler에서 사용자가 퇴장할 때 실행되는 연결 종료 처리 메서드는?",
    "options": [
      "handleTextMessage",
      "afterConnectionClosed",
      "afterConnectionEstablished",
      "send()"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-13-05",
    "week": 13,
    "stem": "스프링 WebSocket 설정에서 WebSocket 기능 활성화에 사용하는 어노테이션은?",
    "options": [
      "@ComponentScan",
      "@EnableWebSocket",
      "@EnableCaching",
      "@EnableScheduling"
    ],
    "correct_index": 1
  },
  {
    "id": "WEB-R2-15-01",
    "week": 15,
    "stem": "Spring Cache에서 저장된 캐시 항목을 제거하거나 무효화하는 어노테이션은?",
    "options": [
      "@CachePut",
      "@Cacheable",
      "@CacheConfig",
      "@CacheEvict"
    ],
    "correct_index": 3
  },
  {
    "id": "WEB-R2-15-02",
    "week": 15,
    "stem": "생성 이후 10분이 경과하면 접근 여부와 관계없이 만료되는 캐시 정책은?",
    "options": [
      "TTL",
      "sync",
      "TTI",
      "CacheManager"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-15-03",
    "week": 15,
    "stem": "한 메서드에 여러 캐시 어노테이션을 묶어서 지정할 때 사용하는 것은?",
    "options": [
      "@Caching",
      "@EnableCaching",
      "@Cacheable",
      "@CacheConfig"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-15-04",
    "week": 15,
    "stem": "Ehcache에서 heap, off-heap, disk 저장 계층을 구성하는 기능의 명칭은?",
    "options": [
      "Resource Pools",
      "TTL",
      "Expiry",
      "CacheManager"
    ],
    "correct_index": 0
  },
  {
    "id": "WEB-R2-15-05",
    "week": 15,
    "stem": "Java 객체를 저장하거나 전송할 수 있는 바이트 형태로 변환하는 과정은?",
    "options": [
      "키 생성",
      "역직렬화",
      "캐시 무효화",
      "직렬화"
    ],
    "correct_index": 3
  }
];
