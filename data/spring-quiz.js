export const springQuestions = [
  {
    "id": "SPRING-001",
    "week": 3,
    "stem": "직접 객체를 생성하고 관리하던 애플리케이션에 스프링의 IoC를 적용할 때 달라지는 것은?",
    "options": [
      "객체의 데이터베이스 접근 방식",
      "객체 생성 및 생명주기의 관리 주체",
      "객체의 HTTP 응답 처리 방식",
      "객체의 공통 기능을 분리하는 방식"
    ],
    "correct_index": 1
  },
  {
    "id": "SPRING-002",
    "week": 3,
    "stem": "서비스 객체가 생성되는 시점에 필요한 의존 객체를 모두 전달받도록 구현하려면 어떤 방식을 사용해야 하는가?",
    "options": [
      "생성자 주입",
      "Setter 주입",
      "필드 주입",
      "서비스 내부에서 의존 객체 직접 생성"
    ],
    "correct_index": 0
  },
  {
    "id": "SPRING-003",
    "week": 3,
    "stem": "여러 서비스에서 동일한 로그 기록과 트랜잭션 처리 코드가 반복되는 경우, 핵심 업무 로직과 공통 기능을 분리하는 데 적합한 프로그래밍 방식은?",
    "options": [
      "MVC",
      "DI",
      "AOP",
      "MSA"
    ],
    "correct_index": 2
  },
  {
    "id": "SPRING-004",
    "week": 3,
    "stem": "스프링부트의 Starter와 Auto Configuration의 역할을 올바르게 설명한 것은?",
    "options": [
      "Starter는 빈을 등록하고, Auto Configuration은 라이브러리를 다운로드한다.",
      "Starter는 웹 서버를 직접 실행하고, Auto Configuration은 소스코드를 컴파일한다.",
      "Starter는 관련 의존성을 제공하고, Auto Configuration은 필요한 설정을 자동 구성한다.",
      "Starter는 환경 설정값을 저장하고, Auto Configuration은 프로젝트를 패키징한다."
    ],
    "correct_index": 2
  },
  {
    "id": "SPRING-005",
    "week": 3,
    "stem": "기본 컴포넌트 스캔 범위가 com.example.app 패키지와 그 하위 패키지일 때, 별도 빈 등록 없이 @Service 클래스가 스캔될 수 있는 위치는?",
    "options": [
      "com.example.service",
      "com.example",
      "com.example.web",
      "com.example.app.service"
    ],
    "correct_index": 3
  },
  {
    "id": "SPRING-006",
    "week": 4,
    "stem": "동일한 트랜잭션에 참여하는 두 데이터 변경 작업 중 두 번째 작업에서 롤백 대상 예외가 발생하여 호출자에게 전파되었다. @Transactional이 정상 적용되었다면 결과는?",
    "options": [
      "첫 번째 변경만 커밋된다.",
      "두 번째 변경만 롤백된다.",
      "두 변경 모두 롤백된다.",
      "두 변경 모두 커밋된다."
    ],
    "correct_index": 2
  },
  {
    "id": "SPRING-007",
    "week": 5,
    "stem": "메일 서버 계정을 자바 코드에 고정하지 않고 외부 설정 파일의 값으로 관리하려 한다. 설정값을 빈의 필드에 주입하는 데 적합한 어노테이션은?",
    "options": [
      "@ComponentScan",
      "@Configuration",
      "@RequiredArgsConstructor",
      "@Value"
    ],
    "correct_index": 3
  },
  {
    "id": "SPRING-008",
    "week": 13,
    "stem": "초기화되지 않은 final 필드가 하나 있는 서비스 클래스에 Lombok의 @RequiredArgsConstructor를 적용하면 해당 필드에 대해 어떤 코드가 생성되는가?",
    "options": [
      "해당 필드를 매개변수로 받는 생성자",
      "해당 필드의 값을 변경하는 Setter",
      "해당 필드의 값을 반환하는 Getter",
      "해당 필드를 초기화하는 매개변수 없는 생성자"
    ],
    "correct_index": 0
  },
  {
    "id": "SPRING-009",
    "week": 4,
    "stem": "MVC와 Service, Mapper 계층을 사용하는 게시글 목록 조회에서 Controller부터 DB 조회와 JSP 응답까지의 올바른 처리 흐름은?",
    "options": [
      "Controller → Mapper → Service → Mapper → Controller → JSP",
      "Controller → Service → Mapper → Controller → Service → JSP",
      "Controller → Service → Mapper → Service → Controller → JSP",
      "Controller → Mapper → Service → Controller → Mapper → JSP"
    ],
    "correct_index": 2
  },
  {
    "id": "SPRING-010",
    "week": 4,
    "stem": "MyBatis Mapper 인터페이스의 메서드명과 XML의 SQL 매핑 ID가 일치하지 않아 실행 오류가 발생하였다. 인터페이스 메서드명을 유지한다면 어떤 조치가 필요한가?",
    "options": [
      "XML의 resultType 변경",
      "XML의 SQL 매핑 ID 수정",
      "XML의 parameterType 변경",
      "DTO 필드명 수정"
    ],
    "correct_index": 1
  },
  {
    "id": "SPRING-011",
    "week": 4,
    "stem": "MyBatis에서 입력값을 SQL 문자열에 직접 치환하지 않고 파라미터로 바인딩하려고 한다. 두 표기법의 차이를 올바르게 설명한 것은?",
    "options": [
      "${id}는 파라미터 바인딩, #{id}는 문자열 치환이다.",
      "#{id}는 파라미터 바인딩, ${id}는 문자열 치환이다.",
      "두 표기 모두 파라미터 바인딩이다.",
      "두 표기 모두 문자열 치환이다."
    ],
    "correct_index": 1
  },
  {
    "id": "SPRING-012",
    "week": 4,
    "stem": "MyBatis의 XML 매핑에서 입력 객체의 타입과 조회 결과 객체의 타입을 각각 지정하는 속성의 조합은?",
    "options": [
      "resultType / parameterType",
      "parameterType / resultType",
      "parameterType / parameterType",
      "resultType / resultType"
    ],
    "correct_index": 1
  },
  {
    "id": "SPRING-013",
    "week": 6,
    "stem": "데이터베이스의 조회 결과 컬럼명과 Java DTO의 필드명이 다를 때, MyBatis에서 두 이름을 명시적으로 연결하는 방법의 조합은?",
    "options": [
      "SQL의 AS 별칭 또는 resultMap 사용",
      "parameterType 또는 resultType만 변경",
      "@Getter 또는 @Setter 적용",
      "#{...} 또는 ${...} 입력값 표기 변경"
    ],
    "correct_index": 0
  },
  {
    "id": "SPRING-014",
    "week": 4,
    "stem": "하나의 @Controller 클래스에서 대부분의 요청은 JSP 화면을 반환하지만 특정 메서드만 JSON 데이터를 반환하도록 하려 한다. JSON 변환기가 정상 구성되어 있을 때 적절한 방법은?",
    "options": [
      "클래스 전체를 @RestController로 변경한다.",
      "모든 메서드에 @ResponseBody를 적용한다.",
      "해당 메서드에만 @ResponseBody를 적용하고 DTO를 반환한다.",
      "해당 메서드에서 JSP 이름을 문자열로 반환한다."
    ],
    "correct_index": 2
  },
  {
    "id": "SPRING-015",
    "week": 7,
    "stem": "사용자별 로그인 정보를 여러 HTTP 요청에 걸쳐 유지하고, 다른 사용자의 로그인 정보와 분리하려 한다. 적절한 데이터 저장 범위는?",
    "options": [
      "Page",
      "Request",
      "Session",
      "Application"
    ],
    "correct_index": 2
  },
  {
    "id": "SPRING-016",
    "week": 7,
    "stem": "서버에서 요청 처리 중 생성한 데이터를 다음 JSP에 전달해야 한다. 브라우저에서 새로운 HTTP 요청이 발생하지 않고 기존 Request 객체를 유지하는 방법은?",
    "options": [
      "응답으로 sendRedirect()를 호출한다.",
      "브라우저에서 새로운 URL을 요청한다.",
      "서버에서 RequestDispatcher의 forward()를 호출한다.",
      "브라우저에서 현재 요청을 완료하고 다시 요청한다."
    ],
    "correct_index": 2
  },
  {
    "id": "SPRING-017",
    "week": 9,
    "stem": "스프링부트에서 빈의 일반 메서드에 @Scheduled를 적용했는데 스케줄러가 활성화되어 있지 않다. 해당 메서드를 자동으로 주기 실행하려면 어떻게 해야 하는가?",
    "options": [
      "@Scheduled를 메서드와 설정 클래스 양쪽에 중복 적용한다.",
      "설정 클래스에 @Configuration만 적용한다.",
      "메서드의 @Scheduled를 제거하고 @ComponentScan을 추가한다.",
      "설정 클래스에 @EnableScheduling을 적용하고 메서드의 @Scheduled를 유지한다."
    ],
    "correct_index": 3
  },
  {
    "id": "SPRING-018",
    "week": 9,
    "stem": "반복 실행하는 작업에 fixedDelay를 5초로 설정하였다. 첫 번째 작업이 시작된 후 3초 만에 종료되었다면, 다음 작업은 첫 번째 작업의 시작 시점으로부터 가장 빨리 몇 초 후에 시작되는가?",
    "options": [
      "5초",
      "8초",
      "3초",
      "10초"
    ],
    "correct_index": 1
  },
  {
    "id": "SPRING-019",
    "week": 9,
    "stem": "스프링 스케줄러를 이용하여 매시간 30분 0초에 작업을 실행하려 한다. 적절한 Cron 표현식은?",
    "options": [
      "30 0 * * * *",
      "0 30 0 * * *",
      "0 * * * * *",
      "0 30 * * * *"
    ],
    "correct_index": 3
  },
  {
    "id": "SPRING-020",
    "week": 11,
    "stem": "외부 날씨 API를 호출하여 받은 데이터를 가공하고 사용자에게 반환하는 스프링부트 서비스를 개발한다. 데이터베이스 저장 기능이 없는 경우 필요한 역할을 가장 적절하게 분리한 것은?",
    "options": [
      "Controller: 요청 처리 / Mapper: API 호출 및 가공",
      "Controller: 결과 가공 / Mapper: API 호출 및 요청 처리",
      "JSP: API 호출 및 가공 / Service: 화면 렌더링",
      "Controller: 요청 처리 / Service: API 호출 및 가공"
    ],
    "correct_index": 3
  },
  {
    "id": "SPRING-021",
    "week": 13,
    "stem": "실시간 채팅 서비스에서 연결을 유지하면서 서버와 클라이언트가 서로 독립적으로 메시지를 전송할 수 있어야 한다. 어떤 통신 방식이 요구사항에 부합하는가?",
    "options": [
      "Polling",
      "WebSocket",
      "Long Polling",
      "SSE"
    ],
    "correct_index": 1
  },
  {
    "id": "SPRING-022",
    "week": 13,
    "stem": "HTTP/1.1을 기반으로 WebSocket에 연결할 때 정상적인 연결 수립 순서는?",
    "options": [
      "HTTP 연결 전환 요청 → 서버의 101 응답 → WebSocket 프레임 송수신",
      "HTTP 연결 전환 요청 → WebSocket 프레임 송수신 → 서버의 101 응답",
      "서버의 101 응답 → HTTP 연결 전환 요청 → WebSocket 프레임 송수신",
      "WebSocket 프레임 송수신 → HTTP 연결 전환 요청 → 서버의 101 응답"
    ],
    "correct_index": 0
  },
  {
    "id": "SPRING-023",
    "week": 13,
    "stem": "채팅 서버에서 연결된 세션 목록을 관리하고 메시지를 전달한다. 연결 수립, 메시지 수신, 연결 종료 이벤트에 각각 배치할 처리의 조합으로 적절한 것은?",
    "options": [
      "세션 등록 / 메시지 전달 / 세션 제거",
      "메시지 전달 / 세션 등록 / 세션 제거",
      "세션 등록 / 세션 제거 / 메시지 전달",
      "세션 제거 / 메시지 전달 / 세션 등록"
    ],
    "correct_index": 0
  },
  {
    "id": "SPRING-024",
    "week": 13,
    "stem": "WebSocket 설정 클래스의 @Configuration과 @EnableWebSocket은 각각 어떤 역할을 담당하는가?",
    "options": [
      "컴포넌트 스캔 실행 / WebSocket 연결 종료 감지",
      "설정 클래스 지정 / WebSocket 구성 지원 활성화",
      "WebSocket 서버 설정 활성화 / 설정 클래스 지정",
      "메시지 송수신 처리 / WebSocket 세션 저장"
    ],
    "correct_index": 1
  },
  {
    "id": "SPRING-025",
    "week": 15,
    "stem": "@Cacheable이 정상 적용된 메서드를 호출하였다. 캐시 사용 조건을 충족하며 동일한 캐시 키에 유효한 결과가 이미 저장되어 있을 때 기본 동작은?",
    "options": [
      "메서드를 실행하고 새 결과로 캐시를 갱신한다.",
      "기존 캐시를 삭제하고 메서드를 실행한다.",
      "메서드를 실행하고 기존 캐시값을 반환한다.",
      "메서드를 실행하지 않고 기존 캐시값을 반환한다."
    ],
    "correct_index": 3
  },
  {
    "id": "SPRING-026",
    "week": 15,
    "stem": "동일한 키의 캐시값이 존재하는 상태에서 @CachePut이 정상 적용된 메서드를 호출하였다. 별도의 캐시 제외 조건 없이 메서드가 정상 종료된 경우 처리 결과는?",
    "options": [
      "메서드를 실행하고 반환값으로 캐시를 갱신한다.",
      "메서드를 실행하지 않고 기존 캐시값을 반환한다.",
      "메서드를 실행하고 기존 캐시값을 삭제한다.",
      "메서드를 실행하고 기존 캐시값을 유지한다."
    ],
    "correct_index": 0
  },
  {
    "id": "SPRING-027",
    "week": 15,
    "stem": "게시글 수정 후 기존 캐시를 제거하고, 다음 조회 요청에서 데이터베이스의 최신 데이터를 다시 가져오도록 구현하려 한다. 수정 메서드에 적용할 어노테이션은?",
    "options": [
      "@CacheEvict",
      "@CachePut",
      "@Cacheable",
      "@CacheConfig"
    ],
    "correct_index": 0
  },
  {
    "id": "SPRING-028",
    "week": 15,
    "stem": "스프링 캐시에서 A는 클래스에서 사용하는 캐시 이름을 공통으로 지정하고, B는 하나의 메서드에서 여러 캐시 어노테이션을 함께 적용하려 한다. 적절한 조합은?",
    "options": [
      "@Caching / @CacheConfig",
      "@Cacheable / @CachePut",
      "@CachePut / @CacheEvict",
      "@CacheConfig / @Caching"
    ],
    "correct_index": 3
  },
  {
    "id": "SPRING-029",
    "week": 15,
    "stem": "날씨 조회 결과가 지역, 날짜, 요청 언어에 따라 달라지는데 캐시 키를 지역과 날짜로만 구성했다. 먼저 저장한 결과가 다른 요청에 잘못 재사용될 수 있는 경우는?",
    "options": [
      "지역과 날짜는 같지만 요청 언어가 다른 경우",
      "지역이 다르고 날짜와 요청 언어가 같은 경우",
      "날짜가 다르고 지역과 요청 언어가 같은 경우",
      "지역과 날짜가 다르고 요청 언어가 같은 경우"
    ],
    "correct_index": 0
  },
  {
    "id": "SPRING-030",
    "week": 15,
    "stem": "캐시 정책 A는 데이터가 저장된 시점부터 10분이 지나면 만료되고, B는 마지막으로 데이터를 사용한 시점부터 10분이 지나면 만료된다. 각 정책에 해당하는 용어는?",
    "options": [
      "TTI / TTL",
      "TTL / TTI",
      "TTL / TTL",
      "TTI / TTI"
    ],
    "correct_index": 1
  },
  {
    "id": "SPRING-031",
    "week": 15,
    "stem": "캐시에 결과가 없는 동일한 키에 대해 여러 요청이 동시에 발생하였다. 이를 지원하는 캐시 구현체에서 @Cacheable(sync = true)를 적용하는 목적은?",
    "options": [
      "요청마다 별도의 캐시 저장 공간을 할당한다.",
      "요청마다 외부 API를 독립적으로 호출한다.",
      "동일한 키의 캐시 항목을 주기적으로 삭제한다.",
      "동일한 키의 중복 데이터 계산을 줄인다."
    ],
    "correct_index": 3
  },
  {
    "id": "SPRING-032",
    "week": 15,
    "stem": "여러 캐시 데이터가 동시에 만료되면서 데이터베이스에 요청이 집중되는 문제가 발생하였다. 캐시 만료 시간을 분산하는 Jitter 방식의 처리 원리는?",
    "options": [
      "모든 항목의 만료 시간을 같은 값만큼 연장한다.",
      "모든 항목의 만료 시간을 같은 값만큼 단축한다.",
      "항목마다 만료 시간에 작은 무작위 편차를 적용한다.",
      "항목마다 만료 기능을 제거한다."
    ],
    "correct_index": 2
  },
  {
    "id": "SPRING-034",
    "week": 6,
    "stem": "컴포넌트 스캔이 정상적으로 구성된 환경에서 일반 클래스에 @Service를 적용하는 목적은?",
    "options": [
      "비즈니스 로직 구현 클래스를 스프링 빈 등록 대상으로 지정한다.",
      "클래스의 모든 메서드에 트랜잭션을 자동 적용한다.",
      "인터페이스에 선언된 메서드의 업무 로직을 자동 구현한다.",
      "메서드의 반환값을 HTTP 응답 본문으로 변환한다."
    ],
    "correct_index": 0
  },
  {
    "id": "SPRING-035",
    "week": 6,
    "stem": "MyBatis의 매퍼 검색 및 XML SQL 매핑이 정상적으로 구성된 환경에서 인터페이스에 @Mapper를 선언하는 방식의 특징은?",
    "options": [
      "SQL을 실행하려면 인터페이스를 구현한 자바 클래스를 별도로 작성해야 한다.",
      "인터페이스를 SQL 매퍼로 인식하고 스프링 빈으로 등록하여 사용할 수 있다.",
      "XML에 작성된 SQL을 JDBC 코드가 포함된 자바 소스 파일로 생성한다.",
      "인터페이스의 각 메서드에 SQL 문을 어노테이션으로 직접 선언해야 한다."
    ],
    "correct_index": 1
  },
  {
    "id": "SPRING-036",
    "week": 6,
    "stem": "두 DTO 클래스 A와 B에는 final이 아닌 일반 private 인스턴스 필드가 존재한다. 직접 작성한 접근자 메서드 없이 A에는 Lombok의 @Getter만, B에는 @Setter만 적용하였다. 자동 생성되는 메서드의 기능을 올바르게 연결한 것은?",
    "options": [
      "A: 값 조회 / B: 값 조회",
      "A: 값 설정 / B: 값 조회",
      "A: 값 조회 / B: 값 설정",
      "A: 값 설정 / B: 값 설정"
    ],
    "correct_index": 2
  },
  {
    "id": "SPRING-037",
    "week": 4,
    "stem": "클래스에 @RequestMapping(\"/product\")가 선언되어 있고, 해당 클래스의 메서드에 @GetMapping(\"/detail\")이 선언되어 있다. 별도의 경로 설정이 없을 때 해당 메서드를 실행하기 위한 HTTP 요청은?",
    "options": [
      "GET /detail",
      "GET /product/detail",
      "GET /product",
      "GET /detail/product"
    ],
    "correct_index": 1
  },
  {
    "id": "SPRING-038",
    "week": 4,
    "stem": "동일한 URL에 대하여 메서드 A는 @GetMapping, 메서드 B는 @PostMapping으로 설정되어 있다. 별도의 매핑 조건이 없을 때 GET 요청과 POST 요청에 각각 실행되는 메서드는?",
    "options": [
      "GET: A / POST: A",
      "GET: B / POST: A",
      "GET: B / POST: B",
      "GET: A / POST: B"
    ],
    "correct_index": 3
  },
  {
    "id": "SPRING-039",
    "week": 11,
    "stem": "@RestController가 적용된 클래스에서 메서드 A는 문자열 OK를 반환하고, 메서드 B는 일반적인 DTO 객체를 반환한다. 기본 HTTP 메시지 변환기를 사용하며 별도의 응답 형식 제한이 없을 때 각각의 응답 본문은?",
    "options": [
      "A: 뷰 이름으로 처리 / B: JSON 데이터",
      "A: 따옴표를 포함한 JSON 문자열 / B: JSON 데이터",
      "A: 일반 문자열 / B: JSON 데이터",
      "A: 일반 문자열 / B: DTO의 toString() 결과"
    ],
    "correct_index": 2
  },
  {
    "id": "SPRING-040",
    "week": 3,
    "stem": "@SpringBootApplication에 포함된 세 가지 어노테이션을 올바르게 구성한 것은?",
    "options": [
      "@Configuration, @EnableAutoConfiguration, @ComponentScan",
      "@Configuration, @EnableScheduling, @ComponentScan",
      "@EnableCaching, @EnableAutoConfiguration, @ComponentScan",
      "@Configuration, @EnableAutoConfiguration, @EnableScheduling"
    ],
    "correct_index": 0
  },
  {
    "id": "SPRING-041",
    "week": 13,
    "stem": "일반적인 자바 클래스를 웹 요청 처리나 비즈니스 로직 등 특정 계층의 의미를 부여하지 않고 컴포넌트 스캔을 통한 빈 등록 대상으로 지정하는 범용 어노테이션은?",
    "options": [
      "@Service",
      "@Component",
      "@Controller",
      "@Configuration"
    ],
    "correct_index": 1
  },
  {
    "id": "SPRING-042",
    "week": 15,
    "stem": "캐시 사용에 필요한 의존성과 캐시 매니저가 정상적으로 구성된 환경에서 @EnableCaching을 적용하는 목적은?",
    "options": [
      "모든 메서드의 반환값을 자동으로 캐시에 저장한다.",
      "캐시 데이터의 만료 시간을 자동으로 결정한다.",
      "어노테이션 기반의 캐시 처리 기능을 활성화한다.",
      "애플리케이션 실행 시 기존 캐시 데이터를 모두 삭제한다."
    ],
    "correct_index": 2
  }
];
