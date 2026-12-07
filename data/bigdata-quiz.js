export const bigdataQuestions = [
  {
    "id": "BIGDATA-001",
    "stem": "HDFS에서 파일 위치 및 디렉터리 등의 메타데이터를 관리하는 구성요소는?",
    "options": [
      "DataNode",
      "NameNode",
      "NodeManager",
      "ResourceManager"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-002",
    "stem": "HDFS에서 파일의 실제 데이터 블록을 저장하는 구성요소는?",
    "options": [
      "ResourceManager",
      "NodeManager",
      "DataNode",
      "NameNode"
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-003",
    "stem": "하둡 클러스터에서 실행 중인 Java 데몬을 확인하기 위해 사용하는 명령어는?",
    "options": [
      "jps",
      "hadoop version",
      "hadoop fs -ls",
      "hadoop fs -cat"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-004",
    "stem": "로컬 파일시스템에 저장된 파일을 HDFS에 업로드할 때 사용하는 명령어는?",
    "options": [
      "hadoop fs -get",
      "hadoop fs -ls",
      "hadoop fs -cat",
      "hadoop fs -put"
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-005",
    "stem": "HDFS에 저장된 파일을 로컬 파일시스템으로 다운로드하기 위한 명령어는?",
    "options": [
      "hadoop fs -cat",
      "hadoop fs -get",
      "hadoop fs -put",
      "hadoop fs -ls"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-006",
    "stem": "HDFS에 저장된 텍스트 파일의 내용을 터미널에 출력할 때 사용하는 명령어는?",
    "options": [
      "hadoop fs -cat",
      "hadoop fs -put",
      "hadoop fs -ls",
      "hadoop fs -get"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-007",
    "stem": "대용량 로그 파일의 마지막 5,000개 행을 추출할 때 사용하는 명령어는?",
    "options": [
      "head -n 5000",
      "nl",
      "tail -n 5000",
      "zcat"
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-008",
    "stem": "압축된 로그 파일을 로컬 디스크에 압축 해제된 별도 파일로 저장하지 않고 HDFS에 업로드하기 위한 방법은?",
    "options": [
      "압축 해제 결과를 head로 전달한다.",
      "압축 해제 결과를 nl로 전달한다.",
      "압축 해제 결과를 hadoop fs -ls로 전달한다.",
      "압축 해제 결과를 파이프로 hadoop fs -put에 전달한다."
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-009",
    "stem": "Apache Ozone의 데이터 관리 방식은?",
    "options": [
      "객체 단위의 분산 저장",
      "MapReduce 작업 단위의 실행",
      "YARN 컨테이너 단위의 자원 관리",
      "Spark 작업 단위의 스케줄링"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-010",
    "stem": "WebHDFS의 주요 목적은?",
    "options": [
      "Spark의 작업 실행 순서를 관리하는 것",
      "MapReduce의 중간 결과를 집계하는 것",
      "HTTP를 이용하여 HDFS의 파일과 디렉터리를 관리하는 것",
      "YARN의 클러스터 자원을 할당하는 것"
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-011",
    "stem": "WebHDFS의 2단계 리다이렉트 방식에서 파일 생성 요청 이후 실제 파일 데이터를 전송받는 구성요소는?",
    "options": [
      "NodeManager",
      "DataNode",
      "ResourceManager",
      "NameNode"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-012",
    "stem": "WebHDFS의 파일 생성 요청에서 NameNode가 HTTP 307 응답을 반환하는 이유는?",
    "options": [
      "파일 업로드가 모두 완료되었음을 알리기 위해",
      "파일 접근 권한이 없음을 알리기 위해",
      "업로드할 파일을 삭제하기 위해",
      "실제 데이터를 전송할 DataNode의 위치를 안내하기 위해"
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-013",
    "stem": "HDFS 파일의 접근 권한이 rw-r--r--일 때, 쓰기 권한을 부여받은 대상은?",
    "options": [
      "소유자",
      "그룹",
      "기타 사용자",
      "모든 사용자"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-014",
    "stem": "Spring에서 동기식 HTTP 호출을 위한 클라이언트인 RestClient의 동작 방식은?",
    "options": [
      "HTTP 요청 없이 HDFS에 직접 접근한다.",
      "Reactive 기반의 논블로킹 통신만 수행한다.",
      "동기 방식으로 HTTP 요청과 응답을 처리한다.",
      "MapReduce의 작업 실행을 제어한다."
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-015",
    "stem": "Spring에서 Reactive 및 논블로킹 방식의 HTTP 통신을 지원하는 클라이언트는?",
    "options": [
      "RestTemplate",
      "WebClient",
      "RestClient",
      "OpenFeign"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-016",
    "stem": "여러 REST API에 공통 응답 형식을 적용하는 주요 목적은?",
    "options": [
      "HTTP 요청을 사용하지 않기 위해",
      "모든 API의 비즈니스 데이터를 동일하게 만들기 위해",
      "모든 요청을 동시에 처리하기 위해",
      "응답 구조를 통일하여 클라이언트의 처리 로직을 단순화하기 위해"
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-017",
    "stem": "Spring MVC 컨트롤러에서 클라이언트가 전송한 요청 파라미터를 메서드의 매개변수로 전달받으려면 어떤 기능을 사용해야 하는가?",
    "options": [
      "@RequestParam을 이용한 파라미터 바인딩",
      "@DeleteMapping을 이용한 요청 매핑",
      "WebClient를 이용한 외부 API 호출",
      "공통 응답 객체를 이용한 응답 변환"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-018",
    "stem": "Spring MVC에서 @DeleteMapping의 역할은?",
    "options": [
      "요청 파라미터를 메서드 매개변수에 바인딩한다.",
      "외부 HTTP 요청을 논블로킹 방식으로 전송한다.",
      "HTTP DELETE 요청을 처리할 메서드를 매핑한다.",
      "여러 API의 응답 구조를 통일한다."
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-019",
    "stem": "MapReduce의 기본적인 처리 목적은?",
    "options": [
      "대규모 데이터의 분산 저장만 수행",
      "클러스터의 하드웨어 자원 관리",
      "외부 REST API의 응답 처리",
      "대규모 데이터의 분산 및 병렬 처리"
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-020",
    "stem": "하둡에서 클러스터 자원 관리와 작업 스케줄링을 담당하는 기술은?",
    "options": [
      "HDFS",
      "YARN",
      "MapReduce",
      "WebHDFS"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-021",
    "stem": "MapReduce에서 Data Locality를 활용하는 주요 목적은?",
    "options": [
      "데이터가 저장된 위치 가까이에서 연산하여 네트워크 전송을 줄인다.",
      "모든 데이터를 하나의 서버에 저장한다.",
      "모든 Map 작업을 순차적으로 실행한다.",
      "모든 중간 데이터를 여러 번 네트워크로 전송한다."
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-022",
    "stem": "MapReduce의 장애 허용 기능에 해당하는 것은?",
    "options": [
      "작업 실패 시 HDFS 전체 삭제",
      "작업 실패 시 모든 노드의 재부팅",
      "실패한 태스크의 자동 재시도",
      "실패한 태스크의 결과를 정상 결과로 처리"
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-023",
    "stem": "Java 기반 MapReduce 프로그램에서 작업 환경을 설정하고 작업 실행을 제어하는 역할은?",
    "options": [
      "Mapper",
      "Reducer",
      "Combiner",
      "Driver"
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-024",
    "stem": "MapReduce 프로그램에서 입력 레코드를 처리하여 중간 키와 값의 쌍을 생성하는 구성요소는?",
    "options": [
      "Driver",
      "Mapper",
      "Reducer",
      "NameNode"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-025",
    "stem": "MapReduce의 단어 빈도수 분석에서 동일한 단어에 대응하는 값들을 전달받아 최종 집계를 수행하는 구성요소는?",
    "options": [
      "Reducer",
      "Driver",
      "NameNode",
      "ResourceManager"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-026",
    "stem": "MapReduce에서 Mapper의 출력값을 키별로 그룹화하여 Reducer에 전달하는 과정은?",
    "options": [
      "직렬화 및 역직렬화",
      "작업 스케줄링",
      "Shuffle and Sort",
      "메타데이터 관리"
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-027",
    "stem": "하둡의 Writable 기반 데이터 타입이 분산 처리 환경에서 지원하는 주요 기능은?",
    "options": [
      "네트워크 자원 스케줄링",
      "HDFS 파일 접근 권한 관리",
      "데이터 블록 위치 관리",
      "데이터 직렬화 및 역직렬화"
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-028",
    "stem": "MapReduce의 FileInputFormat과 FileOutputFormat의 역할을 올바르게 연결한 것은?",
    "options": [
      "FileInputFormat: 결과 파일 저장 / FileOutputFormat: 입력 파일 지정",
      "FileInputFormat: 입력 파일 처리 / FileOutputFormat: 결과 파일 출력",
      "FileInputFormat: 자원 관리 / FileOutputFormat: 메타데이터 관리",
      "FileInputFormat: 중간 결과 집계 / FileOutputFormat: 작업 스케줄링"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-029",
    "stem": "하둡에서 ToolRunner를 사용하는 주요 목적은?",
    "options": [
      "명령행 인자 처리와 Configuration 전달을 편리하게 하기 위해",
      "HDFS 데이터 블록을 직접 저장하기 위해",
      "동일한 키를 갖는 값을 정렬하기 위해",
      "Reducer의 집계 결과를 저장하기 위해"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-030",
    "stem": "강의자료의 ToolRunner 적용 방식에서 Driver 클래스가 상속하는 클래스와 구현하는 인터페이스의 조합은?",
    "options": [
      "Tool 상속 / Configured 구현",
      "Mapper 상속 / Tool 구현",
      "Configured 상속 / Tool 구현",
      "Reducer 상속 / Configured 구현"
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-031",
    "stem": "MapReduce에서 Mapper 태스크의 입력 레코드 처리 전에 환경 설정과 변수 초기화를 수행하기 위한 메서드는?",
    "options": [
      "map()",
      "reduce()",
      "cleanup()",
      "setup()"
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-032",
    "stem": "Mapper 태스크에서 각 입력 레코드를 처리할 때 반복적으로 호출되는 메서드는?",
    "options": [
      "setup()",
      "map()",
      "cleanup()",
      "reduce()"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-033",
    "stem": "Mapper 태스크에서 모든 입력 레코드의 처리가 완료된 이후 자원 정리 등의 후처리를 수행하는 메서드는?",
    "options": [
      "cleanup()",
      "map()",
      "setup()",
      "reduce()"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-034",
    "stem": "Reducer의 reduce() 메서드에서 입력받는 데이터의 구조는?",
    "options": [
      "모든 키에 대응하는 하나의 값",
      "하나의 값에 대응하는 여러 개의 키",
      "하나의 키와 해당 키에 대응하는 값들의 집합",
      "키가 존재하지 않는 값들의 집합"
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-035",
    "stem": "MapReduce에서 Combiner를 사용하는 주요 목적은?",
    "options": [
      "Mapper의 입력 데이터 전체를 복제한다.",
      "NameNode의 메타데이터를 관리한다.",
      "클러스터의 자원을 스케줄링한다.",
      "중간 데이터를 사전 집계하여 네트워크 전송량을 줄인다."
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-036",
    "stem": "MapReduce에서 각 Mapper의 중간 결과를 Combiner에서 부분 집계할 때, 최종 합계를 유지할 수 있는 집계 방식은?",
    "options": [
      "부분 평균을 구한 후 다시 평균 계산",
      "부분 합계를 구한 후 다시 합계 계산",
      "부분 합계를 구한 후 다시 평균 계산",
      "부분 평균을 구한 후 다시 합계 계산"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-037",
    "stem": "Combiner를 적용했음에도 MapReduce의 전체 실행 시간이 증가할 수 있는 이유는?",
    "options": [
      "사전 집계에 필요한 추가적인 CPU 연산 비용 때문이다.",
      "HDFS를 사용할 수 없게 되기 때문이다.",
      "Reducer의 실행이 반드시 제거되기 때문이다.",
      "Mapper의 입력 데이터가 반드시 두 배로 증가하기 때문이다."
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-038",
    "stem": "Mapper에서 반복적으로 사용하는 필터링 기준 목록이나 지역 코드 테이블을 효율적으로 활용하는 방법은?",
    "options": [
      "분석이 끝난 뒤 해당 파일을 불러온다.",
      "레코드를 처리할 때마다 기준 파일을 새로 불러온다.",
      "기준 데이터를 미리 준비하여 메모리에서 재사용한다.",
      "기준 데이터를 NameNode의 메타데이터로 변환한다."
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-039",
    "stem": "필터링 기준 데이터를 Mapper에서 메모리에 적재하여 사용하는 방식에서 중요하게 고려해야 하는 조건은?",
    "options": [
      "파일명이 Mapper 클래스명과 동일해야 한다.",
      "모든 파일의 데이터 내용이 동일해야 한다.",
      "파일의 크기가 반드시 HDFS 블록 크기와 동일해야 한다.",
      "기준 데이터의 크기가 사용 가능한 메모리 용량에 적합해야 한다."
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-040",
    "stem": "반복적인 데이터 분석 작업에서 Spark의 인메모리 처리 방식이 제공하는 주요 장점은?",
    "options": [
      "모든 데이터를 매번 HDFS에 저장한다.",
      "반복적인 디스크 입출력을 줄일 수 있다.",
      "모든 작업을 단일 노드에서 수행한다.",
      "데이터를 분석할 때마다 메모리에서 제거한다."
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-041",
    "stem": "Spark에서 SQL 기반 데이터 분석에 사용되는 모듈은?",
    "options": [
      "Spark SQL",
      "GraphX",
      "MLlib",
      "Structured Streaming"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-042",
    "stem": "Apache Spark에서 머신러닝을 지원하는 라이브러리는?",
    "options": [
      "Spark SQL",
      "GraphX",
      "MLlib",
      "Structured Streaming"
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-043",
    "stem": "Spark에서 그래프 데이터를 분석하기 위한 구성요소는?",
    "options": [
      "Structured Streaming",
      "Spark SQL",
      "MLlib",
      "GraphX"
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-044",
    "stem": "Spark에서 애플리케이션의 실행을 제어하고 작업의 실행 계획을 생성하는 구성요소는?",
    "options": [
      "Executor",
      "Driver Program",
      "Cluster Manager",
      "Worker Node"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-045",
    "stem": "Spark 애플리케이션에서 할당받은 Task를 실제로 실행하는 프로세스는?",
    "options": [
      "Executor",
      "Driver",
      "Cluster Manager",
      "NameNode"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-046",
    "stem": "Spark에서 클러스터의 자원을 관리하고 애플리케이션에 필요한 자원 할당을 담당하는 구성요소는?",
    "options": [
      "Driver Program",
      "Executor",
      "Cluster Manager",
      "DataNode"
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-047",
    "stem": "Spark에서 하나의 RDD에 대한 Transformation 연산의 특징은?",
    "options": [
      "기존 RDD의 모든 요소를 직접 수정한다.",
      "연산 결과를 반드시 HDFS에 저장한다.",
      "연산 결과로 항상 하나의 숫자를 반환한다.",
      "기존 RDD를 기반으로 새로운 RDD를 정의한다."
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-048",
    "stem": "Spark의 RDD에서 count() Action 연산이 반환하는 값은?",
    "options": [
      "RDD의 모든 요소를 포함한 배열",
      "RDD에 포함된 전체 요소의 개수",
      "RDD의 처음 n개 요소",
      "새로운 RDD"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-049",
    "stem": "Scala 프로젝트에서 SBT의 주요 역할은?",
    "options": [
      "프로젝트의 빌드, 테스트, 실행 및 패키징 관리",
      "HDFS 파일의 블록 위치 관리",
      "Spark 작업의 클러스터 자원 할당",
      "MapReduce의 중간 데이터 집계"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-050",
    "stem": "Scala가 지원하는 프로그래밍 패러다임은?",
    "options": [
      "객체지향 프로그래밍만 지원",
      "함수형 프로그래밍만 지원",
      "객체지향 프로그래밍과 함수형 프로그래밍 모두 지원",
      "객체지향 프로그래밍과 함수형 프로그래밍 모두 지원하지 않음"
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-051",
    "stem": "Scala에서 Class와 Object의 차이에 대한 설명으로 올바른 것은?",
    "options": [
      "Class와 Object 모두 인스턴스를 생성할 수 없다.",
      "Object는 사용할 때마다 새로운 인스턴스를 생성해야 한다.",
      "Class는 항상 하나의 인스턴스만 존재한다.",
      "Class는 인스턴스를 생성할 수 있으며, Object는 싱글톤 객체를 정의한다."
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-052",
    "stem": "Scala에서 val과 var로 선언한 변수의 재할당 가능 여부를 올바르게 설명한 것은?",
    "options": [
      "val과 var 모두 재할당 가능",
      "val은 재할당 불가능, var는 재할당 가능",
      "val은 재할당 가능, var는 재할당 불가능",
      "val과 var 모두 재할당 불가능"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-053",
    "stem": "Scala에서 타입 추론(Type Inference)의 의미는?",
    "options": [
      "컴파일러가 선언된 값 등을 기반으로 타입을 추론한다.",
      "변수의 데이터 타입이 실행할 때마다 임의로 변경된다.",
      "모든 변수의 데이터 타입을 직접 명시해야 한다.",
      "변수에 데이터 타입을 지정할 수 없다."
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-054",
    "stem": "Scala의 if 구문에 대한 설명으로 올바른 것은?",
    "options": [
      "반복문으로만 사용할 수 있다.",
      "조건에 관계없이 항상 동일한 값을 반환한다.",
      "값을 반환하는 표현식으로 사용할 수 있다.",
      "조건식의 결과를 변수에 저장할 수 없다."
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-055",
    "stem": "Scala에서 for 구문에 yield를 적용하는 주요 목적은?",
    "options": [
      "반복 대상 컬렉션을 직접 수정한다.",
      "반복문 내에서 발생하는 모든 예외를 처리한다.",
      "반복문을 종료하고 프로그램을 종료한다.",
      "반복 과정에서 생성한 값들을 새로운 컬렉션으로 반환한다."
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-056",
    "stem": "Scala의 주요 컬렉션 중 키와 값의 쌍을 저장하고 키를 기준으로 값에 접근하는 구조는?",
    "options": [
      "List",
      "Map",
      "Array",
      "Seq"
    ],
    "correct_index": 1
  },
  {
    "id": "BIGDATA-057",
    "stem": "Scala에서 컬렉션의 각 요소에 함수를 적용하여 변환 결과로 구성된 컬렉션을 생성하는 고차 함수는?",
    "options": [
      "map()",
      "filter()",
      "reduce()",
      "foreach()"
    ],
    "correct_index": 0
  },
  {
    "id": "BIGDATA-058",
    "stem": "Scala 컬렉션에서 특정 조건을 만족하는 요소만 선택할 때 사용하는 고차 함수는?",
    "options": [
      "reduce()",
      "map()",
      "filter()",
      "foreach()"
    ],
    "correct_index": 2
  },
  {
    "id": "BIGDATA-059",
    "stem": "Scala 컬렉션에 포함된 요소들을 누적 연산하여 하나의 값으로 축소하는 고차 함수는?",
    "options": [
      "map()",
      "foreach()",
      "filter()",
      "reduce()"
    ],
    "correct_index": 3
  },
  {
    "id": "BIGDATA-060",
    "stem": "Scala의 Option에서 Some과 None의 의미를 올바르게 설명한 것은?",
    "options": [
      "Some은 값이 없는 상태이고, None은 값이 있는 상태이다.",
      "Some은 값이 있는 상태이고, None은 값이 없는 상태이다.",
      "Some과 None 모두 값이 없는 상태이다.",
      "Some과 None 모두 값이 있는 상태이다."
    ],
    "correct_index": 1
  }
];
