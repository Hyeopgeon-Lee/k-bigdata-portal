// 2026-12-03: graduating student interview pool. Existing IDs/codes are never reassigned.
// Retired practice items remain available as supplementary questions and via historical links.
const reviewedRows = [
  {
    "id": "JAVA-001",
    "code": "JAVA-001",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "객체지향의 네 가지 특징을 실제 코드 설계와 연결해 설명해 보세요.",
    "shortAnswer": "캡슐화는 내부 상태를 보호하고, 추상화는 필요한 기능만 드러냅니다. 상속은 공통 기능을 재사용하고 다형성은 같은 인터페이스로 다른 구현을 호출하게 합니다. 실무에서는 상속보다 조합이 유연한 경우도 많습니다.",
    "answerSeconds": 30,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "JAVA-002",
    "code": "JAVA-002",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "Java의 static 변수는 인스턴스 변수와 어떻게 다른가요?",
    "shortAnswer": "인스턴스 변수는 객체마다 별도로 존재하고, static 변수는 클래스에 속해 여러 인스턴스가 공유합니다. 공통 상수에는 static final을 많이 사용하며, 변경 가능한 static 값은 동시성에 주의해야 합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "JAVA-003",
    "code": "JAVA-003",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "오버로딩과 오버라이딩의 차이를 설명해 보세요.",
    "shortAnswer": "오버로딩은 메서드 이름은 같지만 매개변수 목록이 다른 메서드를 정의하는 것이고, 오버라이딩은 상속받은 메서드의 구현을 바꾸는 것입니다. 오버로딩은 컴파일 시 호출 메서드가 결정되고, 오버라이딩은 실행 시 실제 객체 타입에 따라 호출됩니다.",
    "answerSeconds": 34,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "q4",
    "code": "JAVA-004",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기본",
    "question": "인터페이스와 추상 클래스는 무엇이 다르며, Spring Boot에서는 어떻게 활용하나요?",
    "shortAnswer": "인터페이스는 구현 클래스가 지켜야 할 기능의 계약이고, 추상 클래스는 공통 상태와 구현을 함께 제공할 수 있습니다. Spring에서는 서비스 인터페이스와 구현체를 분리해 교체나 테스트를 쉽게 할 때 인터페이스를 활용합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "q3",
    "code": "JAVA-005",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "Java의 ==와 equals()는 어떻게 다른가요?",
    "shortAnswer": "==는 기본형의 값이나 참조형의 객체 동일성을 비교합니다. Object의 기본 equals()도 동일성을 비교하지만, String처럼 논리적으로 같은 값을 비교하도록 재정의할 수 있습니다. equals()가 같다면 hashCode()도 같아야 합니다.",
    "answerSeconds": 34,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [
      "문자열을 new String으로 각각 생성했을 때 ==와 equals()의 결과는 어떻게 달라지나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "JAVA-006",
    "code": "JAVA-006",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기본",
    "question": "객체지향에서 상속을 사용하는 이유와 주의할 점을 설명해 보세요.",
    "shortAnswer": "상속은 공통 기능을 재사용하고 다형성을 구현하기 위해 사용합니다. 하지만 하위 클래스가 상위 클래스에 강하게 의존하므로, 단순한 코드 재사용만이 목적이라면 객체를 조합하는 방식도 고려합니다.",
    "answerSeconds": 28,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "JAVA-007",
    "code": "JAVA-007",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "String, StringBuilder, StringBuffer를 어떻게 선택하나요?",
    "shortAnswer": "String은 불변 객체이므로 문자열을 반복해서 수정하면 객체가 많이 만들어질 수 있습니다. 한 스레드에서 문자열을 자주 변경할 때는 StringBuilder를, 메서드가 동기화된 가변 문자열이 필요하면 StringBuffer를 검토합니다.",
    "answerSeconds": 35,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "JAVA-008",
    "code": "JAVA-008",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "Java의 List와 Set은 데이터 저장 방식과 중복 처리에서 어떻게 다른가요?",
    "shortAnswer": "List는 순서가 있고 중복을 허용합니다. Set은 중복 원소를 허용하지 않습니다. 주문 항목처럼 순서와 중복이 필요한 데이터는 List를, 고유한 태그 목록에는 Set을 선택할 수 있습니다.",
    "answerSeconds": 28,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "JAVA-009",
    "code": "JAVA-009",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기본",
    "question": "Java의 ArrayList와 LinkedList는 어떤 차이가 있나요?",
    "shortAnswer": "ArrayList는 배열 기반이라 인덱스로 접근하기 빠르고, 중간 삽입·삭제 시 원소를 옮길 수 있습니다. LinkedList는 노드 연결 방식이라 위치를 이미 알고 있을 때 연결 변경이 쉽지만, 원하는 위치를 찾는 데 시간이 듭니다.",
    "answerSeconds": 33,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "JAVA-010",
    "code": "JAVA-010",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기본",
    "question": "Java의 Map은 어떤 자료구조이며, 실제 서비스에서 어떻게 활용하나요?",
    "shortAnswer": "Map은 키와 값을 쌍으로 저장하는 인터페이스입니다. 키는 중복될 수 없고, 키로 값을 조회하거나 갱신할 수 있습니다. 회원 ID로 회원 정보를 찾는 임시 조회 구조에 활용할 수 있습니다.",
    "answerSeconds": 26,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "JAVA-012",
    "code": "JAVA-012",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "JDK, JRE, JVM의 차이와 Java 프로그램 실행 과정을 설명해 보세요.",
    "shortAnswer": "JDK는 컴파일러 등 개발 도구를 포함하고, JRE는 실행에 필요한 환경을 뜻합니다. JVM은 컴파일된 바이트코드를 실행합니다. Java 소스를 javac로 바이트코드로 만든 뒤 JVM이 해석하거나 JIT 컴파일해 실행합니다.",
    "answerSeconds": 33,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "JAVA-013",
    "code": "JAVA-013",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기본",
    "question": "GC가 있는데도 Java에서 메모리 누수가 생길 수 있나요?",
    "shortAnswer": "GC는 일반적으로 GC Root에서 도달할 수 없는 객체를 회수 대상으로 판단합니다. 더 이상 사용하지 않는 객체가 static 컬렉션이나 캐시에서 계속 강하게 참조되면 회수되지 않아 메모리 누수가 발생할 수 있습니다.",
    "answerSeconds": 29,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "gc",
      "jvm"
    ],
    "aliases": [],
    "followUps": [
      "서로 참조하는 두 객체가 GC Root에서 도달할 수 없다면 회수 대상이 될 수 있나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "JAVA-014",
    "code": "JAVA-014",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기본",
    "question": "JVM의 스택 메모리와 힙 메모리의 차이를 설명해 보세요.",
    "shortAnswer": "스택에는 보통 메서드 호출마다 필요한 지역 변수와 호출 정보가 쌓이고, 힙에는 객체와 배열이 저장됩니다. 스택은 스레드별로 관리되고 힙은 여러 스레드가 공유합니다.",
    "answerSeconds": 24,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "JAVA-015",
    "code": "JAVA-015",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기본",
    "question": "여러 스레드가 공유 값을 바꿀 때 synchronized는 무엇을 보장하나요?",
    "shortAnswer": "synchronized는 같은 모니터를 사용하는 스레드들이 임계 구역에 동시에 들어가지 못하게 합니다. 잠금 획득·해제에 따른 메모리 가시성도 보장하지만, 서로 다른 잠금을 사용하면 같은 데이터를 안전하게 보호하지 못할 수 있습니다.",
    "answerSeconds": 33,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "JAVA-016",
    "code": "JAVA-016",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기본",
    "question": "제네릭을 사용하면 어떤 문제를 줄일 수 있나요?",
    "shortAnswer": "제네릭은 컬렉션 등에 저장할 타입을 컴파일 시점에 검사하게 해 줍니다. List<String>을 사용하면 문자열이 아닌 값을 넣는 실수를 막고, 꺼낼 때 불필요한 형변환을 줄일 수 있습니다.",
    "answerSeconds": 27,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "JAVA-018",
    "code": "JAVA-018",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "Java의 모든 클래스가 상속받는 최상위 클래스는 무엇이며, 어떤 기능을 제공하나요?",
    "shortAnswer": "Java 클래스 계층의 최상위에는 java.lang.Object가 있습니다. Object 자체를 제외한 클래스는 직접 또는 간접적으로 Object를 상속하며 equals(), hashCode(), toString() 등을 사용할 수 있습니다.",
    "answerSeconds": 28,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [
      "toString()을 재정의하면 어떤 이점이 있나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "IV-JAVA-019",
    "code": "JAVA-019",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "Java에서 try, catch, finally는 각각 어떤 역할을 하나요?",
    "shortAnswer": "try는 예외가 발생할 수 있는 코드를 실행하고, catch는 해당 예외를 처리합니다. finally는 일반적인 정상 종료나 예외 발생과 관계없이 실행되어 자원 정리에 쓰입니다. JVM이 강제 종료되면 실행되지 않을 수 있습니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "exceptions"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "파일이나 DB 연결을 자동으로 닫으려면 어떤 문법을 사용할 수 있나요?"
    ]
  },
  {
    "id": "IV-JAVA-020",
    "code": "JAVA-020",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기본",
    "question": "Checked Exception과 Unchecked Exception의 차이는 무엇인가요?",
    "shortAnswer": "Checked Exception은 컴파일러가 catch 또는 throws 선언 여부를 검사하는 예외입니다. Unchecked Exception은 RuntimeException과 Error 계열로 이런 의무가 없습니다. IOException은 전자, NullPointerException은 후자의 예입니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "exceptions"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "IOException을 호출한 메서드에서 처리하지 않으려면 어떻게 해야 하나요?"
    ]
  },
  {
    "id": "IV-JAVA-021",
    "code": "JAVA-021",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "Java의 final과 finally는 무엇이 다른가요?",
    "shortAnswer": "final은 변수의 재할당, 메서드의 재정의, 클래스의 상속 등을 제한하는 키워드입니다. finally는 예외 처리에서 정리 코드를 넣는 블록입니다. final 참조 변수가 가리키는 객체의 내부 상태까지 항상 불변인 것은 아닙니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "jls",
      "exceptions"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "final List에 원소를 추가할 수 있는 경우는 언제인가요?"
    ]
  },
  {
    "id": "IV-JAVA-022",
    "code": "JAVA-022",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "생성자, Getter, Setter의 역할을 설명해 보세요.",
    "shortAnswer": "생성자는 객체를 생성할 때 초기 상태를 설정합니다. Getter는 필요한 값을 읽고 Setter는 허용된 상태를 변경하는 메서드입니다. 모든 필드에 Setter를 제공하기보다 객체가 지켜야 할 조건을 검증하도록 설계하는 것이 좋습니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "jls"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "잔액 같은 필드를 public으로 직접 변경하게 하면 어떤 문제가 발생할 수 있나요?"
    ]
  },
  {
    "id": "IV-JAVA-023",
    "code": "JAVA-023",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기본",
    "question": "equals()를 재정의할 때 hashCode()도 재정의하는 이유는 무엇인가요?",
    "shortAnswer": "equals()로 같다고 판단한 객체는 같은 해시코드를 반환해야 합니다. 이를 지키지 않으면 HashMap이나 HashSet에서 동일한 값을 가진 객체의 검색과 중복 판단이 잘못될 수 있습니다. 서로 다른 객체의 해시코드가 같을 수는 있습니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "object"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "두 객체의 hashCode()가 같다면 equals()도 반드시 true인가요?"
    ]
  },
  {
    "id": "JAVA-017",
    "code": "JAVA-017",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "심화",
    "question": "Java의 record는 무엇이며, 일반 클래스와 어떤 차이가 있나요?",
    "shortAnswer": "record는 데이터를 담는 클래스를 짧게 선언하는 Java 문법입니다. 생성자, 접근자, equals(), hashCode(), toString() 등을 자동으로 제공하고 상속을 위한 클래스 확장은 할 수 없습니다. 필드 참조는 고정되지만 내부 객체까지 불변인 것은 아닙니다.",
    "answerSeconds": 40,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "심화"
  },
  {
    "id": "DS-001",
    "code": "DS-001",
    "group": "자료구조·알고리즘",
    "category": "자료구조 / 알고리즘",
    "subCategory": "자료구조·알고리즘",
    "difficulty": "기초",
    "question": "Java에서 배열과 List는 어떤 차이가 있으며, 각각 언제 사용하나요?",
    "shortAnswer": "배열은 한 번 만들면 길이가 고정됩니다. List는 구현체에 따라 다르지만, ArrayList처럼 원소를 추가·삭제하며 크기를 조절할 수 있습니다. 원소 수가 고정되면 배열, 바뀌면 가변 List를 주로 선택합니다.",
    "answerSeconds": 31,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [
      "컬렉션",
      "Collection"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "q13",
    "code": "DS-002",
    "group": "자료구조·알고리즘",
    "category": "자료구조 / 알고리즘",
    "subCategory": "자료구조·알고리즘",
    "difficulty": "기초",
    "question": "스택과 큐의 차이와 서비스에서의 사용 예를 설명해 보세요.",
    "shortAnswer": "스택은 나중에 넣은 데이터를 먼저 꺼내는 LIFO, 큐는 먼저 넣은 데이터를 먼저 꺼내는 FIFO 구조입니다. 실행 취소에는 스택을, 순서대로 처리할 작업에는 큐를 활용합니다.",
    "answerSeconds": 26,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [
      "컬렉션",
      "Collection"
    ],
    "followUps": [
      "후입선출 방식으로 브라우저 방문 기록을 구현한다면 어떤 자료구조를 선택하나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "DS-004",
    "code": "DS-004",
    "group": "자료구조·알고리즘",
    "category": "자료구조 / 알고리즘",
    "subCategory": "자료구조·알고리즘",
    "difficulty": "기본",
    "question": "단일 연결 리스트와 이중 연결 리스트의 차이를 설명해 보세요.",
    "shortAnswer": "단일 연결 리스트는 각 노드가 다음 노드를 가리키고, 이중 연결 리스트는 이전 노드와 다음 노드를 모두 가리킵니다. 이중 연결 리스트는 양방향 탐색이 편하지만 참조를 하나 더 저장합니다.",
    "answerSeconds": 26,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [
      "컬렉션",
      "Collection"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DS-008",
    "code": "DS-008",
    "group": "자료구조·알고리즘",
    "category": "자료구조 / 알고리즘",
    "subCategory": "자료구조·알고리즘",
    "difficulty": "기초",
    "question": "HashMap과 TreeMap의 차이와 사용 사례를 설명해 보세요.",
    "shortAnswer": "HashMap은 키를 이용한 조회가 평균적으로 빠르고 순서를 보장하지 않습니다. TreeMap은 키가 정렬된 상태로 유지되므로 범위 조회나 정렬된 순회가 필요할 때 선택합니다.",
    "answerSeconds": 26,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [
      "컬렉션",
      "Collection"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DS-010",
    "code": "DS-010",
    "group": "자료구조·알고리즘",
    "category": "자료구조 / 알고리즘",
    "subCategory": "자료구조·알고리즘",
    "difficulty": "기본",
    "question": "우선순위 큐와 일반 큐를 어떻게 구분하나요?",
    "shortAnswer": "일반 큐는 들어온 순서대로 처리하지만, 우선순위 큐는 우선순위가 높은 원소를 먼저 꺼냅니다. Java의 PriorityQueue는 기본적으로 원소의 정렬 기준에 따라 순서를 결정하며, 같은 우선순위의 입력 순서까지 보장하지는 않습니다.",
    "answerSeconds": 34,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [
      "컬렉션",
      "Collection"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DS-011",
    "code": "DS-011",
    "group": "자료구조·알고리즘",
    "category": "자료구조 / 알고리즘",
    "subCategory": "자료구조·알고리즘",
    "difficulty": "기본",
    "question": "재귀 함수를 작성할 때 종료 조건 외에 무엇을 고려하나요?",
    "shortAnswer": "재귀 함수에는 종료 조건뿐 아니라 매 호출이 종료 조건에 가까워지는 과정이 필요합니다. 호출이 깊어지면 스택 메모리가 부족할 수 있으므로 입력 규모가 크면 반복문으로 바꿀지도 검토합니다.",
    "answerSeconds": 27,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [
      "컬렉션",
      "Collection"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DS-012",
    "code": "DS-012",
    "group": "자료구조·알고리즘",
    "category": "자료구조 / 알고리즘",
    "subCategory": "자료구조·알고리즘",
    "difficulty": "기본",
    "question": "퀵 정렬의 동작 원리와 장단점을 설명해 보세요.",
    "shortAnswer": "퀵 정렬은 기준값을 정해 작은 값과 큰 값을 나누고 각 부분을 재귀적으로 정렬합니다. 평균 시간복잡도는 O(n log n)이지만 분할이 치우치면 O(n²)이 될 수 있습니다.",
    "answerSeconds": 25,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [
      "컬렉션",
      "Collection"
    ],
    "followUps": [
      "이미 정렬된 입력에서 첫 원소만 피벗으로 선택하면 어떤 문제가 발생할 수 있나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "DS-015",
    "code": "DS-015",
    "group": "자료구조·알고리즘",
    "category": "자료구조 / 알고리즘",
    "subCategory": "자료구조·알고리즘",
    "difficulty": "기본",
    "question": "검색·추가가 많은 서비스에서 자료구조를 어떻게 선택하겠습니까?",
    "shortAnswer": "키로 빠르게 찾는 일이 많으면 HashMap, 중복 제거가 중요하면 HashSet을 검토하겠습니다. 인덱스로 접근하거나 순서대로 순회하는 경우에는 ArrayList가 적합합니다. 실제 조회·삽입 패턴을 기준으로 선택합니다.",
    "answerSeconds": 33,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [
      "컬렉션",
      "Collection"
    ],
    "followUps": [
      "검색은 빠르지만 키 순서까지 유지해야 한다면 어떤 자료구조를 검토하겠습니까?"
    ],
    "priority": "필수"
  },
  {
    "id": "IV-DS-016",
    "code": "DS-016",
    "group": "자료구조·알고리즘",
    "category": "자료구조 / 알고리즘",
    "subCategory": "자료구조·알고리즘",
    "difficulty": "기초",
    "question": "시간복잡도 Big-O는 무엇을 의미하며 O(n)과 O(log n)은 어떻게 다른가요?",
    "shortAnswer": "Big-O는 입력 크기가 커질 때 연산량 증가의 상한을 표현합니다. O(n)은 입력 크기에 비례하고 O(log n)은 매 단계에서 탐색 범위를 일정 비율로 줄이는 경우처럼 완만하게 증가합니다. 실제 속도는 구현과 환경에도 영향을 받습니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "nist"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "배열의 모든 원소를 한 번씩 확인하는 경우 시간복잡도는 무엇인가요?"
    ]
  },
  {
    "id": "IV-DS-017",
    "code": "DS-017",
    "group": "자료구조·알고리즘",
    "category": "자료구조 / 알고리즘",
    "subCategory": "자료구조·알고리즘",
    "difficulty": "기초",
    "question": "이진 탐색은 어떤 조건에서 사용할 수 있으며 순차 탐색과 어떻게 다른가요?",
    "shortAnswer": "이진 탐색은 정렬된 데이터에서 중간값을 비교해 탐색 범위를 절반씩 줄입니다. 인덱스 접근이 빠른 배열에서는 O(log n)에 찾을 수 있습니다. 순차 탐색은 앞에서부터 비교하므로 정렬 없이도 동작하지만 최악에는 O(n)입니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "nist"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "정렬되지 않은 배열에 이진 탐색을 바로 적용하면 왜 안 되나요?"
    ]
  },
  {
    "id": "DB-001",
    "code": "DB-001",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기초",
    "question": "DBMS와 RDBMS의 역할을 설명해 보세요.",
    "shortAnswer": "DBMS는 데이터를 저장하고 조회·수정하며 권한과 트랜잭션을 관리하는 소프트웨어입니다. RDBMS는 그중 데이터를 테이블과 관계로 표현하고 SQL을 사용하는 관계형 DBMS입니다.",
    "answerSeconds": 28,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DB-002",
    "code": "DB-002",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기초",
    "question": "Primary Key, Foreign Key, Unique Key의 차이는 무엇인가요?",
    "shortAnswer": "Primary Key는 각 행을 식별하며 NULL을 허용하지 않습니다. Foreign Key는 같은 테이블 또는 다른 테이블의 참조 가능한 키를 가리켜 관계를 유지합니다. Unique 제약은 값의 중복을 제한하며 NULL 허용 방식은 DBMS마다 다릅니다.",
    "answerSeconds": 36,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DB-003",
    "code": "DB-003",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기본",
    "question": "데이터베이스 정규화는 무엇이며, 왜 필요한가요?",
    "shortAnswer": "정규화는 데이터의 함수 종속 관계를 고려해 테이블을 나누고, 불필요한 중복과 삽입·수정·삭제 이상을 줄이는 과정입니다. 데이터의 일관성을 유지하고 구조를 관리하기 쉽게 만드는 것이 목적입니다.",
    "answerSeconds": 28,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DB-004",
    "code": "DB-004",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기초",
    "question": "트랜잭션의 ACID 속성 네 가지를 설명해 보세요.",
    "shortAnswer": "ACID는 원자성, 일관성, 격리성, 지속성입니다. 트랜잭션은 전부 성공하거나 실패해야 하고, 제약 조건을 지키며, 동시 실행을 적절히 격리하고, 완료된 결과를 장애 이후에도 유지해야 합니다.",
    "answerSeconds": 28,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "q8",
    "code": "DB-005",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기본",
    "question": "인덱스가 있는데도 쿼리가 느린 이유를 어떻게 찾나요?",
    "shortAnswer": "먼저 실행 계획에서 인덱스 사용 여부와 실제 처리 행 수를 확인하겠습니다. 조건절 선택도가 낮거나 함수·형변환이 인덱스 활용을 막을 수 있고, 정렬·JOIN이나 오래된 통계 정보도 느린 원인이 됩니다.",
    "answerSeconds": 28,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DB-006",
    "code": "DB-006",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기본",
    "question": "B-Tree 계열 인덱스가 범위 검색에 적합한 이유는 무엇인가요?",
    "shortAnswer": "B-Tree 계열 인덱스는 키가 정렬되어 있어 특정 값뿐 아니라 시작값부터 끝값까지 연속해서 찾기 좋습니다. 그래서 BETWEEN이나 범위 비교에 자주 활용됩니다.",
    "answerSeconds": 24,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DB-009",
    "code": "DB-009",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기초",
    "question": "논리적 데이터 모델링과 물리적 데이터 모델링을 구분하는 이유는 무엇인가요?",
    "shortAnswer": "논리적 모델링은 업무에 필요한 데이터, 관계, 제약을 DBMS와 무관하게 정리합니다. 물리적 모델링은 이를 실제 DBMS의 테이블, 자료형, 인덱스 같은 구조로 구현합니다.",
    "answerSeconds": 26,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DB-012",
    "code": "DB-012",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기본",
    "question": "SQL DB와 NoSQL DB는 어떤 요구에 따라 선택하나요?",
    "shortAnswer": "SQL 관계형 DB는 정해진 관계와 JOIN, 트랜잭션이 중요한 업무에 적합합니다. NoSQL은 문서·키값·그래프 등 다양한 모델을 제공하며 데이터 구조와 확장 요구에 맞춰 선택합니다. NoSQL이 항상 더 빠른 것은 아닙니다.",
    "answerSeconds": 32,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "IV-DB-019",
    "code": "DB-019",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기초",
    "question": "INNER JOIN과 LEFT JOIN의 차이는 무엇인가요?",
    "shortAnswer": "INNER JOIN은 두 테이블에서 조인 조건을 만족하는 행만 반환합니다. LEFT JOIN은 왼쪽 테이블의 행을 모두 유지하고 오른쪽과 일치하지 않는 경우 오른쪽 컬럼을 NULL로 채웁니다. 주문이 없는 회원까지 조회할 때 LEFT JOIN을 사용합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "sqlselect"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "LEFT JOIN에서 오른쪽 테이블 조건을 WHERE에 넣으면 결과가 어떻게 달라질 수 있나요?"
    ]
  },
  {
    "id": "IV-DB-020",
    "code": "DB-020",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기초",
    "question": "SQL에서 WHERE와 HAVING은 어떤 차이가 있나요?",
    "shortAnswer": "WHERE는 그룹화 전에 개별 행을 조건으로 걸러냅니다. HAVING은 GROUP BY 등으로 만들어진 그룹을 조건으로 걸러냅니다. 예를 들어 주문 상태는 WHERE에서, 회원별 주문 건수가 5건 이상인 조건은 HAVING에서 처리합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "sqlselect"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "부서별 평균 급여가 특정 값 이상인 부서만 보고 싶다면 어떤 절을 사용하나요?"
    ]
  },
  {
    "id": "IV-DB-021",
    "code": "DB-021",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기초",
    "question": "DELETE, TRUNCATE, DROP의 차이를 설명해 보세요.",
    "shortAnswer": "DELETE는 조건에 맞는 행을 삭제할 수 있고 TRUNCATE는 테이블의 모든 행을 제거합니다. DROP TABLE은 테이블 자체를 삭제합니다. TRUNCATE의 롤백 가능 여부와 제약 등은 DBMS에 따라 달라 확인해야 합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "truncate",
      "postgresddl"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "특정 회원의 데이터만 삭제하려면 무엇을 사용하나요?"
    ]
  },
  {
    "id": "IV-DB-022",
    "code": "DB-022",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기본",
    "question": "서브쿼리와 JOIN은 어떤 차이가 있으며 언제 사용하나요?",
    "shortAnswer": "서브쿼리는 SQL 내부에 또 다른 쿼리를 작성하여 조건이나 계산 등에 활용합니다. JOIN은 여러 테이블의 행을 관계에 따라 결합합니다. 존재 여부 확인에는 EXISTS가 읽기 쉬울 수 있으며 성능은 실제 실행 계획을 비교해야 합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "sqlselect"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "주문이 한 번이라도 있는 회원을 중복 없이 선택하려면 어떤 방식을 고려할 수 있나요?"
    ]
  },
  {
    "id": "IV-DB-023",
    "code": "DB-023",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기본",
    "question": "데이터베이스 인덱스의 장점과 단점은 무엇인가요?",
    "shortAnswer": "인덱스는 조건에 맞는 행을 찾거나 정렬하는 비용을 줄일 수 있습니다. 대신 저장 공간이 필요하고 INSERT, UPDATE, DELETE 시 인덱스도 갱신해야 합니다. 조회 패턴을 보고 필요한 컬럼에 인덱스를 선택합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "indexes"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "쓰기 작업이 많은 테이블에 인덱스를 무조건 많이 만들면 어떤 문제가 생기나요?"
    ]
  },
  {
    "id": "IV-DB-024",
    "code": "DB-024",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기본",
    "question": "SQL Injection은 무엇이며 어떻게 예방하나요?",
    "shortAnswer": "SQL Injection은 사용자 입력이 SQL 명령의 일부로 해석되어 의도하지 않은 질의가 실행되는 취약점입니다. PreparedStatement나 파라미터 바인딩을 사용해 코드와 데이터를 분리하고, 동적 식별자는 허용 목록으로 제한합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "sqlinjection",
      "mybatis"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "입력값이 숫자라고 예상하는 경우 파라미터 바인딩도 필요한 이유는 무엇인가요?"
    ]
  },
  {
    "id": "IV-DB-025",
    "code": "DB-025",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기초",
    "question": "SQL의 NULL은 무엇이며 = NULL과 IS NULL은 왜 다른가요?",
    "shortAnswer": "NULL은 값이 없거나 알려지지 않은 상태를 나타냅니다. 일반적인 비교 연산자로 NULL을 비교하면 참이나 거짓이 아닌 UNKNOWN이 될 수 있으므로 NULL인지 확인할 때 IS NULL을 사용합니다. NULL은 0이나 빈 문자열과 다릅니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "postgresnull"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "NULL이 포함된 컬럼에서 COUNT(컬럼)은 무엇을 세나요?"
    ]
  },
  {
    "id": "IV-DB-026",
    "code": "DB-026",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기초",
    "question": "GROUP BY와 COUNT, SUM, AVG는 어떤 상황에서 사용하나요?",
    "shortAnswer": "GROUP BY는 같은 값을 가진 행들을 그룹으로 묶습니다. COUNT는 행 또는 값의 개수, SUM은 합계, AVG는 평균을 계산합니다. 상품별 매출 합계나 회원별 주문 횟수를 구할 때 그룹화와 집계 함수를 함께 사용합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "sqlselect"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "COUNT(*)와 COUNT(컬럼)의 결과가 다를 수 있는 상황은 무엇인가요?"
    ]
  },
  {
    "id": "IV-DB-027",
    "code": "DB-027",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기초",
    "question": "COMMIT과 ROLLBACK은 트랜잭션에서 무엇을 하나요?",
    "shortAnswer": "COMMIT은 트랜잭션에서 수행한 변경을 확정하고, ROLLBACK은 아직 확정되지 않은 변경을 취소합니다. 계좌 이체처럼 여러 변경이 함께 성공해야 하는 기능은 하나의 트랜잭션으로 처리합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "postgrestrans"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "자동 커밋이 활성화된 상태에서 이미 확정된 변경을 ROLLBACK할 수 있나요?"
    ]
  },
  {
    "id": "IV-DB-028",
    "code": "DB-028",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "기초",
    "question": "SELECT, INSERT, UPDATE, DELETE의 역할과 UPDATE 시 주의점은 무엇인가요?",
    "shortAnswer": "SELECT는 데이터를 조회하고 INSERT는 추가, UPDATE는 수정, DELETE는 삭제합니다. UPDATE와 DELETE에서 WHERE 조건이 없으면 의도와 달리 전체 행에 영향을 줄 수 있으므로 실행 전 대상 조건과 건수를 확인합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "postgressql"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "UPDATE 전에 같은 WHERE 조건으로 SELECT를 실행해 보는 이유는 무엇인가요?"
    ]
  },
  {
    "id": "DB-007",
    "code": "DB-007",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "심화",
    "question": "제1·제2·제3정규형(1NF·2NF·3NF)의 차이를 설명해 보세요.",
    "shortAnswer": "1NF는 속성값을 정의된 도메인에 대해 원자적으로 관리하고, 2NF는 후보키 일부에만 종속되는 비주요 속성을 제거합니다. 3NF는 일반적으로 비주요 속성의 이행 종속을 제거해 데이터 중복과 갱신 이상을 줄입니다.",
    "answerSeconds": 27,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [
      "주문 테이블에 고객 주소가 반복 저장되면 어떤 갱신 이상이 생길 수 있나요?"
    ],
    "priority": "심화"
  },
  {
    "id": "q7",
    "code": "DB-008",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "심화",
    "question": "BCNF(보이스-코드 정규형)는 무엇이며, 3NF와 어떻게 다른가요?",
    "shortAnswer": "BCNF는 모든 비자명한 함수 종속의 결정자가 슈퍼키여야 하는 정규형입니다. 3NF는 결정자가 슈퍼키가 아니어도 종속되는 속성이 후보키의 일부라면 허용할 수 있어 BCNF보다 조건이 완화됩니다.",
    "answerSeconds": 29,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "심화"
  },
  {
    "id": "DB-013",
    "code": "DB-013",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "심화",
    "question": "동시 예약에서 DB 잠금과 교착상태에 어떻게 대응하나요?",
    "shortAnswer": "동시 예약에서는 먼저 중복을 막는 DB 제약과 트랜잭션을 설계합니다. 시간대가 겹치는 예약은 별도의 충돌 검사와 적절한 잠금이 필요할 수 있습니다. 교착상태는 잠금 순서를 통일하고 트랜잭션을 짧게 유지하며 재시도로 대응합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "심화"
  },
  {
    "id": "DB-014",
    "code": "DB-014",
    "group": "데이터베이스·SQL",
    "category": "데이터베이스 / SQL",
    "subCategory": "데이터베이스·SQL",
    "difficulty": "심화",
    "question": "트랜잭션 격리 수준을 높이면 모든 문제가 해결되나요?",
    "shortAnswer": "아닙니다. 격리 수준을 높이면 동시 실행 이상을 줄일 수 있지만 잠금 대기와 처리량 감소가 발생할 수 있습니다. 업무에서 막아야 할 이상 현상을 정하고 필요한 수준을 선택해야 합니다.",
    "answerSeconds": 26,
    "jobTags": [
      "공통",
      "백엔드",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "db"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "심화"
  },
  {
    "id": "DS-006",
    "code": "DS-006",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "Spring Boot에서 프로파일(Profile)은 왜 사용하며, 환경별 설정을 어떻게 구분하나요?",
    "shortAnswer": "Spring Boot 프로파일은 개발·운영 환경마다 다른 설정을 적용하는 기능입니다. 같은 코드를 사용하면서도 DB 주소나 로그 설정은 application-dev.yml, application-prod.yml처럼 구분해 관리할 수 있습니다. 비밀번호는 설정 파일에 직접 넣지 않고 별도로 관리합니다.",
    "answerSeconds": 44,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DB-011",
    "code": "DB-011",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기본",
    "question": "AOP는 무엇이며, Spring Boot에서는 어떤 기능에 적용하나요?",
    "shortAnswer": "AOP는 여러 기능에 반복되는 공통 처리를 핵심 업무 코드와 분리하는 방법입니다. Spring에서는 트랜잭션, 로깅, 권한 검사 같은 횡단 관심사에 적용합니다.",
    "answerSeconds": 24,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DB-016",
    "code": "DB-016",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기본",
    "question": "Spring Boot 4.x에서 동기·비동기 HTTP 호출에 사용하는 클라이언트를 비교해 보세요.",
    "shortAnswer": "RestClient는 동기식 HTTP 호출에, WebClient는 논블로킹 리액티브 호출이나 스트리밍에 적합합니다. WebClient도 block()을 사용하면 호출 흐름을 기다리게 됩니다. Spring Framework 7 계열에서는 기존 RestTemplate 대신 RestClient가 권장됩니다.",
    "answerSeconds": 41,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "httpclients"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [
      "WebClient에서 block()을 사용하면 호출 흐름에 어떤 영향이 있나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "SPR-001",
    "code": "SPR-001",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "Spring Framework와 Spring Boot의 차이를 설명해 보세요.",
    "shortAnswer": "Spring Framework는 IoC, DI, 웹, 데이터 접근 같은 기능을 제공하는 기반 프레임워크입니다. Spring Boot는 자동 설정과 Starter 의존성, 내장 서버 등을 통해 Spring 애플리케이션을 빠르게 시작하고 운영하기 쉽게 만듭니다.",
    "answerSeconds": 37,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "q5",
    "code": "SPR-002",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "IoC와 DI를 사용하는 이유를 테스트 예시로 설명해 보세요.",
    "shortAnswer": "IoC는 객체 생성과 연결의 제어를 컨테이너에 맡기는 개념이고, DI는 필요한 의존 객체를 외부에서 주입받는 방식입니다. 결제 서비스를 인터페이스로 주입받으면 테스트에서 실제 PG 대신 가짜 구현체를 넣을 수 있습니다.",
    "answerSeconds": 31,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [
      "생성자 주입을 사용하면 단위 테스트에서 어떤 장점이 있나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "SPR-003",
    "code": "SPR-003",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "Maven과 Gradle 같은 빌드 도구가 필요한 이유와 역할을 설명해 보세요.",
    "shortAnswer": "Maven과 Gradle은 의존성 관리, 빌드, 테스트, 패키징을 자동화합니다. Maven은 주로 pom.xml을, Gradle은 build.gradle 또는 build.gradle.kts를 사용해 빌드 작업을 정의합니다.",
    "answerSeconds": 34,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "SPR-004",
    "code": "SPR-004",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "Component Scan이 하는 일과 Bean을 찾지 못할 때 확인할 것은 무엇인가요?",
    "shortAnswer": "Component Scan은 지정한 패키지에서 @Component 계열 클래스를 찾아 Spring Bean으로 등록합니다. Bean이 안 잡히면 스캔 범위, 애너테이션, 조건부 등록 설정부터 확인하겠습니다.",
    "answerSeconds": 31,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [
      "메인 클래스와 다른 패키지에 있는 Service가 Bean으로 등록되지 않으면 무엇을 확인하나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "SPR-005",
    "code": "SPR-005",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "Controller, Service, Repository를 나누는 이유는 무엇인가요?",
    "shortAnswer": "Controller는 HTTP 요청과 응답을 처리하고, Service는 업무 규칙을, Repository는 데이터 접근을 담당합니다. 책임을 나누면 테스트와 수정 범위가 명확해집니다.",
    "answerSeconds": 28,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [
      "Controller가 데이터베이스에 직접 접근하도록 만들면 어떤 유지보수 문제가 생길 수 있나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "SPR-006",
    "code": "SPR-006",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기본",
    "question": "Spring MVC에서 요청이 Controller까지 가는 흐름을 설명해 보세요.",
    "shortAnswer": "요청이 들어오면 DispatcherServlet이 적절한 Handler를 찾고, 필요한 인자를 변환해 Controller 메서드를 호출합니다. 반환값은 메시지 컨버터나 View Resolver를 거쳐 HTTP 응답으로 만들어집니다.",
    "answerSeconds": 35,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "SPR-007",
    "code": "SPR-007",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기본",
    "question": "Filter와 Interceptor는 어디에서 동작하고 무엇이 다른가요?",
    "shortAnswer": "Filter는 서블릿 체인에서 동작해 Spring MVC 앞뒤의 요청을 처리하고, Interceptor는 DispatcherServlet 내부에서 핸들러 실행 전후에 동작합니다. 공통 로깅은 둘 다 가능하지만 인증은 보통 Spring Security 필터 체인을 활용합니다.",
    "answerSeconds": 40,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "SPR-010",
    "code": "SPR-010",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "JPA, Hibernate, Spring Data JPA의 관계는 무엇인가요?",
    "shortAnswer": "JPA는 ORM 표준 명세이고, Hibernate는 JPA를 구현한 ORM 프레임워크입니다. Spring Data JPA는 JPA를 쉽게 사용하는 Repository 추상화와 쿼리 메서드 등을 제공합니다.",
    "answerSeconds": 31,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "SPR-011",
    "code": "SPR-011",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기본",
    "question": "Entity와 영속성 Context의 역할을 설명해 보세요.",
    "shortAnswer": "Entity는 DB의 데이터를 객체로 표현하고, 영속성 컨텍스트는 엔티티의 상태와 변경을 관리합니다. 관리 중인 엔티티를 수정하면 변경 감지를 통해 SQL이 실행될 수 있습니다.",
    "answerSeconds": 26,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "SPR-013",
    "code": "SPR-013",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기본",
    "question": "JPA 목록 API의 N+1을 찾고 해결하는 과정을 설명해 보세요.",
    "shortAnswer": "N+1은 목록을 한 번 조회한 뒤 각 항목의 연관 데이터를 추가로 조회해 쿼리가 늘어나는 문제입니다. SQL 로그에서 반복 조회를 확인하고 fetch join, EntityGraph 또는 DTO 조회로 필요한 데이터를 묶어 가져오겠습니다.",
    "answerSeconds": 34,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [
      "목록 조회에서 fetch join을 사용할 때 페이지네이션과 데이터 건수를 왜 확인해야 하나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "SPR-014",
    "code": "SPR-014",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "API에서 DTO와 Entity를 구분하는 이유는 무엇인가요?",
    "shortAnswer": "Entity는 영속성과 업무 모델을 표현하고, DTO는 API에서 주고받을 데이터를 정의합니다. Entity를 그대로 반환하면 내부 필드 노출과 연관관계 직렬화 문제가 생길 수 있어 DTO로 응답 범위를 제어합니다.",
    "answerSeconds": 31,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "SPR-015",
    "code": "SPR-015",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "REST Controller의 입력 검증과 업무 검증은 어떻게 나누나요?",
    "shortAnswer": "입력 검증은 필수값, 길이, 형식 같은 규칙을 @Valid 등으로 검사합니다. 업무 검증은 이미 가입된 이메일인지, 예약 가능한 상태인지처럼 DB와 업무 조건을 확인하는 것입니다.",
    "answerSeconds": 26,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "SPR-016",
    "code": "SPR-016",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기본",
    "question": "백엔드 API의 예외 응답을 일관되게 관리하려면 어떻게 하나요?",
    "shortAnswer": "@RestControllerAdvice와 @ExceptionHandler로 예외를 한곳에서 처리하겠습니다. 오류 코드, 메시지, 시간, 요청 식별자 등 응답 형식을 통일하고, 내부 예외 내용은 외부에 그대로 노출하지 않겠습니다.",
    "answerSeconds": 34,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "SPR-017",
    "code": "SPR-017",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기본",
    "question": "Spring Security에서 인증과 인가를 어떻게 구분하나요?",
    "shortAnswer": "인증은 사용자가 누구인지 확인하는 것이고, 인가는 그 사용자가 해당 기능에 접근할 권한이 있는지 확인하는 것입니다. 로그인에 성공했어도 관리자 API 접근은 별도의 권한 검사가 필요합니다.",
    "answerSeconds": 27,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "IV-SPR-019",
    "code": "SPR-019",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "@Controller와 @RestController의 차이는 무엇인가요?",
    "shortAnswer": "@Controller는 Spring MVC에서 요청을 처리하고 일반적으로 View 이름을 반환합니다. @RestController는 @Controller와 @ResponseBody를 결합해 반환값을 HTTP 응답 본문으로 처리합니다. JSON 응답을 제공하는 API에 주로 사용합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "springmvc"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "@Controller의 메서드 하나에서 JSON 응답을 반환하려면 어떤 어노테이션을 추가할 수 있나요?"
    ]
  },
  {
    "id": "IV-SPR-020",
    "code": "SPR-020",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "@RequestParam, @PathVariable, @RequestBody는 어떤 입력을 받나요?",
    "shortAnswer": "@RequestParam은 쿼리 파라미터나 폼 파라미터를, @PathVariable은 URI 경로의 변수를 받습니다. @RequestBody는 요청 본문을 지정한 타입으로 변환합니다. 회원 ID는 경로, 검색어는 쿼리, 가입 JSON은 본문으로 받는 경우가 많습니다.",
    "answerSeconds": 30,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "springmvc"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "GET /members/12에서 12를 받으려면 어떤 어노테이션을 사용하나요?"
    ]
  },
  {
    "id": "IV-SPR-021",
    "code": "SPR-021",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "@Component, @Service, @Repository의 역할은 어떻게 다른가요?",
    "shortAnswer": "세 어노테이션은 스캔 대상 컴포넌트를 표시합니다. @Component는 일반적인 구성 요소에, @Service는 업무 로직 계층에, @Repository는 데이터 접근 계층에 사용합니다. @Repository는 설정된 환경에서 영속성 예외 변환에도 활용됩니다.",
    "answerSeconds": 30,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "springbeans"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "@Service가 붙은 클래스가 스캔 범위 밖에 있다면 자동으로 Bean이 등록되나요?"
    ]
  },
  {
    "id": "IV-SPR-022",
    "code": "SPR-022",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기본",
    "question": "MyBatis와 JPA는 데이터베이스 접근 방식에서 무엇이 다른가요?",
    "shortAnswer": "MyBatis는 개발자가 작성한 SQL과 Java 객체 사이의 매핑을 지원합니다. JPA는 엔티티와 관계를 표준 방식으로 매핑하고 영속성 컨텍스트를 통해 상태를 관리합니다. SQL 제어가 중요하면 MyBatis, 객체 중심 모델이 중요하면 JPA를 검토할 수 있습니다.",
    "answerSeconds": 30,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "mybatis",
      "persistence"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "복잡한 통계 SQL을 직접 작성하고 결과를 DTO에 매핑하려면 어떤 기술이 편리할까요?"
    ]
  },
  {
    "id": "IV-SPR-023",
    "code": "SPR-023",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "MyBatis에서 @Mapper의 역할은 무엇인가요?",
    "shortAnswer": "@Mapper는 MyBatis 매퍼 인터페이스를 표시합니다. MyBatis-Spring의 스캔과 설정을 통해 해당 인터페이스의 프록시가 Bean으로 등록되며, 메서드 호출 시 연결된 SQL과 결과 매핑을 처리할 수 있습니다.",
    "answerSeconds": 30,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "mybatisspring"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "매퍼 인터페이스의 메서드와 XML의 SQL 문을 어떻게 연결하나요?"
    ]
  },
  {
    "id": "IV-SPR-024",
    "code": "SPR-024",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "MyBatis에서 #{value}와 ${value}의 차이를 설명해 보세요.",
    "shortAnswer": "#{value}는 SQL의 입력값을 파라미터로 바인딩하고, ${value}는 값을 SQL 문자열에 직접 치환합니다. 사용자 입력값을 다룰 때 파라미터 바인딩을 사용하면 SQL Injection 위험을 줄일 수 있습니다. 동적 컬럼명 등은 별도 허용 목록이 필요합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "mybatis"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "입력받은 정렬 컬럼명을 동적으로 지정할 때 어떤 검증을 해야 하나요?"
    ]
  },
  {
    "id": "q6",
    "code": "SPR-009",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "심화",
    "question": "Spring Boot에서 @Transactional을 사용하는 이유와 적용 시 주의사항을 설명해 보세요.",
    "shortAnswer": "@Transactional은 여러 DB 작업을 하나의 트랜잭션으로 묶습니다. 기본 롤백 규칙에서는 RuntimeException과 Error가 롤백 대상이고 체크 예외는 설정으로 추가할 수 있습니다. 기본 프록시 방식에서는 같은 객체 내부의 직접 호출에 주의해야 합니다.",
    "answerSeconds": 40,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [
      "회원 주문 저장에 실패했을 때 재고 변경도 취소되어야 한다면 어떻게 설계하나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "SPR-008",
    "code": "SPR-008",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기본",
    "question": "Spring Cloud OpenFeign은 무엇이며, 언제 사용하나요?",
    "shortAnswer": "OpenFeign은 Java 인터페이스로 외부 HTTP API 호출을 선언하는 Spring Cloud 도구입니다. 기존 시스템에서 활용할 수 있지만 공식 문서는 신규 개발에서 Spring HTTP Service Clients로의 전환을 권장합니다. 호출 제한 시간과 오류 처리도 필요합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "openfeign",
      "httpclients"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [
      "선언형 HTTP 클라이언트로 API를 호출할 때 예외와 타임아웃을 왜 설정해야 하나요?"
    ],
    "priority": "직무별"
  },
  {
    "id": "DB-015",
    "code": "DB-015",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기본",
    "question": "동기 통신과 비동기 통신의 차이를 서비스 호출 예시로 설명해 보세요.",
    "shortAnswer": "동기 호출은 응답을 받을 때까지 해당 작업 흐름이 기다리고, 비동기 호출은 요청 후 다른 일을 하다가 결과를 나중에 처리할 수 있습니다. 다만 비동기라고 해서 전체 처리 시간이 반드시 짧아지는 것은 아닙니다.",
    "answerSeconds": 28,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "NET-001",
    "code": "NET-001",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기초",
    "question": "OSI 7계층과 TCP/IP 모델은 문제 해결에 어떻게 도움이 되나요?",
    "shortAnswer": "OSI 7계층은 네트워크 문제를 역할별로 나누어 이해하는 모델이고, TCP/IP 모델은 실제 인터넷 프로토콜 구조를 설명합니다. 통신 장애가 나면 물리 연결, IP 연결, TCP 연결, HTTP 응답 순서로 원인을 좁힐 수 있습니다.",
    "answerSeconds": 32,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "q11",
    "code": "NET-002",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기초",
    "question": "TCP와 UDP의 차이와 적합한 사용 예를 설명해 보세요.",
    "shortAnswer": "TCP는 연결을 맺고 전송 순서와 신뢰성을 관리합니다. UDP는 연결 설정과 전달 보장이 없어 가볍지만, 필요한 신뢰성은 상위 계층에서 처리해야 합니다. HTTP/1.1·HTTP/2는 TCP를, HTTP/3는 UDP 기반 QUIC을 사용합니다.",
    "answerSeconds": 35,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "NET-003",
    "code": "NET-003",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기초",
    "question": "TCP 연결의 3-Way Handshake를 설명해 보세요.",
    "shortAnswer": "TCP 연결 설정은 SYN, SYN-ACK, ACK 세 단계로 진행됩니다. 양쪽이 통신에 필요한 초기 순서 번호를 교환하고 연결 상태를 확인하는 과정입니다.",
    "answerSeconds": 23,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "q12",
    "code": "NET-005",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기초",
    "question": "HTTPS가 보호하는 범위와 보호하지 못하는 것은 무엇인가요?",
    "shortAnswer": "HTTPS는 TLS로 통신 내용을 암호화하고 전송 중 변조를 탐지하며 서버 인증을 지원합니다. 하지만 서버 자체가 침해되거나 사용자가 피싱 사이트에 정보를 입력하는 문제까지 해결하지는 못합니다.",
    "answerSeconds": 28,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [
      "HTTPS를 적용한 웹서비스라도 SQL Injection이 발생할 수 있는 이유는 무엇인가요?"
    ],
    "priority": "필수"
  },
  {
    "id": "NET-006",
    "code": "NET-006",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기초",
    "question": "DNS는 무엇을 하며 도메인을 바꿨는데 이전 주소로 접속되는 이유는 무엇인가요?",
    "shortAnswer": "DNS는 도메인 이름을 IP 주소 같은 레코드로 조회하는 시스템입니다. 주소를 변경해도 예전 서버로 연결된다면 DNS 캐시에 남은 값과 TTL을 확인하겠습니다.",
    "answerSeconds": 24,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "NET-008",
    "code": "NET-008",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기초",
    "question": "HTTP 요청과 응답에는 어떤 정보가 들어가나요?",
    "shortAnswer": "HTTP 요청에는 메서드, URL, 헤더와 필요하면 본문이 들어갑니다. 응답에는 상태 코드, 헤더와 본문이 포함됩니다. API 오류를 분석할 때 이 정보부터 확인합니다.",
    "answerSeconds": 25,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "NET-009",
    "code": "NET-009",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기초",
    "question": "GET, POST, PUT, PATCH, DELETE를 API 설계에서 어떻게 구분하나요?",
    "shortAnswer": "GET은 조회, POST는 데이터를 전달해 지정된 처리를 요청합니다. PUT은 대상 리소스를 생성하거나 전체 상태를 교체하고, PATCH는 부분 변경, DELETE는 삭제를 요청합니다. 구체적인 사용 방식은 API 계약으로 정합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "httpsemantics"
    ],
    "aliases": [],
    "followUps": [
      "동일한 수정 요청을 여러 번 보내도 결과가 같아야 한다면 PUT과 POST 중 무엇을 검토하나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "NET-010",
    "code": "NET-010",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기본",
    "question": "HTTP 메서드의 멱등성은 응답이 항상 같다는 뜻인가요?",
    "shortAnswer": "멱등성은 같은 요청을 여러 번 보내도 서버에 의도된 최종 효과가 한 번 보냈을 때와 같다는 뜻입니다. 응답 내용까지 같을 필요는 없습니다. GET·PUT·DELETE는 HTTP에서 멱등한 메서드로 정의됩니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "NET-011",
    "code": "NET-011",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기초",
    "question": "API에서 자주 쓰는 성공·클라이언트 오류·서버 오류 상태 코드를 설명해 보세요.",
    "shortAnswer": "200은 정상 처리, 201은 생성 성공, 204는 본문 없는 성공입니다. 400은 요청 오류, 401은 유효한 인증 정보 부족, 403은 요청을 이해했지만 처리 거부, 404는 리소스를 찾을 수 없음, 500은 서버 내부 오류입니다.",
    "answerSeconds": 28,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "httpsemantics"
    ],
    "aliases": [],
    "followUps": [
      "로그인에는 성공했지만 관리자 메뉴를 요청한 일반 사용자에게는 어떤 상태 코드가 적절한가요?"
    ],
    "priority": "필수"
  },
  {
    "id": "NET-012",
    "code": "NET-012",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기초",
    "question": "쿠키와 세션은 어디에 저장되고 어떻게 로그인 상태를 유지하나요?",
    "shortAnswer": "쿠키는 브라우저에 저장되고 요청할 때 서버로 전송될 수 있습니다. 서버 세션 방식에서는 브라우저가 세션 ID를 쿠키로 보내고, 서버가 해당 세션 데이터를 조회해 로그인 상태를 확인합니다.",
    "answerSeconds": 27,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [
      "세션 ID 쿠키가 탈취되었을 때 생길 수 있는 문제는 무엇인가요?"
    ],
    "priority": "필수"
  },
  {
    "id": "NET-013",
    "code": "NET-013",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기본",
    "question": "클라우드 네이티브 서비스에서 JWT를 사용하는 이유와 주의사항을 설명해 보세요.",
    "shortAnswer": "JWT는 클레임을 전달하는 토큰 형식입니다. 서명된 JWT는 여러 서버가 서명과 클레임을 검증할 수 있지만 내용은 일반적으로 읽을 수 있습니다. 민감정보를 넣지 않고 서명·만료·발급자·대상자를 확인하며 폐기 정책도 설계해야 합니다.",
    "answerSeconds": 35,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [
      "서명이 유효하더라도 만료 시간이 지난 토큰을 받아들이면 어떤 위험이 있나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "NET-014",
    "code": "NET-014",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기본",
    "question": "CORS 오류는 왜 생기며 서버 간 통신에도 같은 방식으로 적용되나요?",
    "shortAnswer": "CORS는 브라우저가 다른 출처로 요청할 때 서버의 허용 정책을 확인하는 보안 메커니즘입니다. 서버 간 HTTP 통신에는 브라우저의 CORS 제한이 적용되지 않습니다.",
    "answerSeconds": 25,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [
      "브라우저 개발자 도구에서 CORS 오류가 발생해도 서버가 요청을 처리했을 가능성이 있나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "NET-015",
    "code": "NET-015",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기본",
    "question": "REST API를 단순히 URL에 명사를 쓰는 것 이상으로 설명해 보세요.",
    "shortAnswer": "REST는 리소스를 URI로 식별하고, 일관된 인터페이스와 무상태성 같은 제약을 따르는 아키텍처 스타일입니다. HTTP API에서는 메서드와 상태 코드를 의미에 맞게 사용하지만, URL에 명사를 쓰는 것만으로 REST가 되는 것은 아닙니다.",
    "answerSeconds": 35,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "IV-NET-018",
    "code": "NET-018",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기본",
    "question": "XSS와 CSRF의 차이와 예방 방법을 설명해 보세요.",
    "shortAnswer": "XSS는 웹페이지에 삽입한 스크립트가 사용자 브라우저에서 실행되는 공격입니다. CSRF는 로그인한 사용자의 인증 정보를 이용해 원치 않는 요청을 보내게 하는 공격입니다. XSS는 출력 인코딩 등을, CSRF는 토큰과 SameSite 설정 등을 적용합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드"
    ],
    "sourceIds": [
      "xss",
      "csrf"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "입력값을 검증하는 것만으로 XSS를 완전히 막을 수 있을까요?"
    ]
  },
  {
    "id": "IV-NET-019",
    "code": "NET-019",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기초",
    "question": "암호화와 해싱은 무엇이 다른가요?",
    "shortAnswer": "암호화는 키를 사용해 원문을 보호하고 적절한 키로 복호화할 수 있습니다. 해싱은 입력을 일정 규칙으로 변환하며 원문 복원을 목적으로 하지 않습니다. 비밀번호는 역변환 가능한 암호화가 아니라 적절한 비밀번호 해싱으로 저장해야 합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드"
    ],
    "sourceIds": [
      "passwords"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "해시값이 같으면 원본이 반드시 같은 값이라고 할 수 있나요?"
    ]
  },
  {
    "id": "IV-NET-020",
    "code": "NET-020",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기본",
    "question": "사용자 비밀번호를 서버에 어떤 방식으로 저장해야 하나요?",
    "shortAnswer": "비밀번호는 평문이나 단순 SHA 해시로 저장하지 않습니다. 각 비밀번호에 다른 솔트를 적용하고 Argon2id 같은 전용 비밀번호 해싱 알고리즘(레거시 시스템에서는 bcrypt 등)을 사용하며 검증 시 입력을 같은 방식으로 비교합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드"
    ],
    "sourceIds": [
      "passwords"
    ],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "서로 같은 비밀번호를 사용하는 두 사용자의 저장된 값이 다르게 되도록 하는 요소는 무엇인가요?"
    ]
  },
  {
    "id": "q9",
    "code": "OS-001",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기초",
    "question": "프로세스와 스레드의 자원 공유 방식은 어떻게 다른가요?",
    "shortAnswer": "프로세스는 독립된 주소 공간과 자원을 갖고, 한 프로세스의 스레드들은 코드·힙 등 자원을 공유합니다. 스레드는 데이터 공유가 쉽지만 동시에 값을 변경하면 동기화가 필요합니다.",
    "answerSeconds": 26,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "OS-002",
    "code": "OS-002",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기초",
    "question": "Context Switching이 많으면 왜 성능에 영향을 주나요?",
    "shortAnswer": "Context Switching은 CPU가 실행 대상을 바꾸면서 레지스터와 실행 상태를 저장·복원하는 과정입니다. 전환이 잦으면 이 작업에 시간이 들고 캐시 효율이 낮아져 실제 업무 처리에 쓸 CPU 시간이 줄 수 있습니다.",
    "answerSeconds": 32,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "OS-003",
    "code": "OS-003",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기초",
    "question": "CPU 스케줄링은 무엇을 기준으로 실행 순서를 정하나요?",
    "shortAnswer": "CPU 스케줄링은 어떤 작업에 CPU를 먼저 배정할지 결정하는 것입니다. 처리량, 응답 시간, 대기 시간, 공정성을 고려하며, 운영체제는 우선순위와 작업 특성에 따라 실행 순서를 조절합니다.",
    "answerSeconds": 28,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "OS-004",
    "code": "OS-004",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기본",
    "question": "경쟁 상태와 임계 구역을 예로 설명해 보세요.",
    "shortAnswer": "경쟁 상태는 여러 스레드의 실행 순서에 따라 결과가 달라지는 문제입니다. 잔액 100에서 두 스레드가 각각 10을 빼는데 둘 다 옛 값을 읽으면 90만 남을 수 있습니다. 이런 공유 값 갱신 부분이 임계 구역입니다.",
    "answerSeconds": 29,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "OS-005",
    "code": "OS-005",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기본",
    "question": "Mutex와 Semaphore는 어떤 상황에서 사용하나요?",
    "shortAnswer": "Mutex는 한 번에 하나의 실행 흐름만 임계 구역에 진입하도록 잠급니다. Semaphore는 허용 개수를 관리해 동시에 접근할 수 있는 작업 수를 제한합니다. DB 연결 풀처럼 동시 이용 수가 정해진 자원에 세마포어를 활용할 수 있습니다.",
    "answerSeconds": 33,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "q10",
    "code": "OS-006",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기본",
    "question": "교착상태의 네 조건과 예방 방법을 설명해 보세요.",
    "shortAnswer": "교착상태의 네 조건은 상호 배제, 점유와 대기, 비선점, 순환 대기입니다. 예방하려면 자원 획득 순서를 통일하거나 잠금을 한꺼번에 획득하는 등 네 조건 중 하나가 성립하지 않도록 설계합니다.",
    "answerSeconds": 27,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "OS-007",
    "code": "OS-007",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기초",
    "question": "가상 메모리와 페이징은 어떤 문제를 해결하나요?",
    "shortAnswer": "가상 메모리는 프로세스마다 독립된 가상 주소 공간을 제공하고 이를 물리 메모리에 매핑합니다. 페이징은 메모리를 일정한 크기의 페이지로 나눠 필요한 부분을 적재하고 관리해 메모리를 효율적으로 사용합니다.",
    "answerSeconds": 29,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "q2",
    "code": "OS-012",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기본",
    "question": "SSH 개인키 파일의 권한을 600으로 설정하는 이유는 무엇인가요?",
    "shortAnswer": "chmod 600은 파일 소유자만 읽고 쓸 수 있도록 하고 그룹과 다른 사용자 접근을 막습니다. SSH 개인키는 다른 사용자가 읽을 수 없어야 하므로 이렇게 제한합니다.",
    "answerSeconds": 24,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "q15",
    "code": "OS-013",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기초",
    "question": "Linux 파일 권한 755의 의미와 디렉터리 권한을 설명해 보세요.",
    "shortAnswer": "755는 소유자에게 읽기·쓰기·실행, 그룹과 다른 사용자에게 읽기·실행 권한을 부여합니다. 디렉터리에서 실행 권한은 그 디렉터리 안의 경로로 접근할 수 있는 권한과 관련됩니다.",
    "answerSeconds": 26,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "q16",
    "code": "OS-014",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기본",
    "question": "Linux 서비스 프로세스는 있는데 응답하지 않으면 무엇부터 확인하나요?",
    "shortAnswer": "먼저 프로세스가 실제 요청 포트를 듣고 있는지 ss로 확인하고, 애플리케이션 로그와 오류를 보겠습니다. 이어서 localhost 요청, 방화벽, 프록시, DB 연결 상태를 순서대로 점검하겠습니다.",
    "answerSeconds": 29,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "DS-005",
    "code": "DS-005",
    "group": "Git·SW공학·테스트",
    "category": "Git·GitHub",
    "subCategory": "Git·SW공학·테스트",
    "difficulty": "기초",
    "question": "스크럼(Scrum)은 어떤 방식으로 개발하며, 스프린트에서는 무엇을 하나요?",
    "shortAnswer": "스크럼은 애자일 원칙을 구현하는 프레임워크로, 일정한 길이의 스프린트마다 사용 가능한 제품 증분을 만들고 피드백을 반영합니다. 스프린트 계획, 데일리 스크럼, 리뷰, 회고를 통해 작업과 개선점을 점검합니다.",
    "answerSeconds": 27,
    "jobTags": [
      "공통",
      "백엔드",
      "DevOps"
    ],
    "sourceIds": [
      "scrum"
    ],
    "aliases": [],
    "followUps": [
      "스프린트 리뷰와 회고는 무엇이 다른가요?"
    ],
    "priority": "필수"
  },
  {
    "id": "DS-013",
    "code": "DS-013",
    "group": "Git·SW공학·테스트",
    "category": "Git·GitHub",
    "subCategory": "Git·SW공학·테스트",
    "difficulty": "기본",
    "question": "단위 테스트, 통합 테스트, E2E 테스트는 무엇이 다른가요?",
    "shortAnswer": "단위 테스트는 메서드나 작은 기능을, 통합 테스트는 여러 구성 요소의 연결을, E2E 테스트는 사용자 관점의 전체 흐름을 확인합니다. 로그인 기능이라면 비밀번호 검증, DB 연동, 실제 로그인 흐름을 각각 검사할 수 있습니다.",
    "answerSeconds": 31,
    "jobTags": [
      "공통",
      "백엔드",
      "DevOps"
    ],
    "sourceIds": [
      "testing"
    ],
    "aliases": [],
    "followUps": [
      "회원가입 API를 테스트한다면 단위 테스트와 통합 테스트에서 각각 무엇을 확인하나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "GIT-001",
    "code": "GIT-001",
    "group": "Git·SW공학·테스트",
    "category": "Git·GitHub",
    "subCategory": "Git·SW공학·테스트",
    "difficulty": "기초",
    "question": "Git과 GitHub는 어떻게 다르며 commit은 무엇을 남기나요?",
    "shortAnswer": "Git은 변경 이력을 관리하는 분산 버전 관리 도구이고, GitHub는 Git 저장소를 공유하고 협업하는 서비스입니다. commit은 특정 시점의 파일 변경 상태와 작성 정보를 기록합니다.",
    "answerSeconds": 28,
    "jobTags": [
      "공통",
      "백엔드",
      "DevOps"
    ],
    "sourceIds": [
      "git"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "GIT-002",
    "code": "GIT-002",
    "group": "Git·SW공학·테스트",
    "category": "Git·GitHub",
    "subCategory": "Git·SW공학·테스트",
    "difficulty": "기초",
    "question": "branch를 사용하는 이유와 생성 비용을 설명해 보세요.",
    "shortAnswer": "브랜치는 기능 개발이나 버그 수정을 기존 코드와 분리해 진행하기 위해 사용합니다. Git 브랜치는 주로 커밋을 가리키는 참조이므로 생성 비용이 작습니다.",
    "answerSeconds": 23,
    "jobTags": [
      "공통",
      "백엔드",
      "DevOps"
    ],
    "sourceIds": [
      "git"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "GIT-003",
    "code": "GIT-003",
    "group": "Git·SW공학·테스트",
    "category": "Git·GitHub",
    "subCategory": "Git·SW공학·테스트",
    "difficulty": "기본",
    "question": "merge와 rebase를 어떤 기준으로 선택하나요?",
    "shortAnswer": "merge는 두 브랜치의 이력을 합치고, rebase는 커밋을 다른 기준 커밋 위에 다시 적용해 이력을 정리합니다. 공유 중인 브랜치를 함부로 rebase하면 다른 사람의 작업 이력과 충돌할 수 있습니다.",
    "answerSeconds": 29,
    "jobTags": [
      "공통",
      "백엔드",
      "DevOps"
    ],
    "sourceIds": [
      "git"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "GIT-004",
    "code": "GIT-004",
    "group": "Git·SW공학·테스트",
    "category": "Git·GitHub",
    "subCategory": "Git·SW공학·테스트",
    "difficulty": "기초",
    "question": "git fetch와 git pull, git push는 어떻게 다른가요?",
    "shortAnswer": "fetch는 원격 변경 이력을 가져오지만 현재 브랜치는 합치지 않습니다. pull은 가져온 뒤 merge 또는 rebase를 수행하고, push는 로컬 커밋을 원격 저장소에 올립니다.",
    "answerSeconds": 27,
    "jobTags": [
      "공통",
      "백엔드",
      "DevOps"
    ],
    "sourceIds": [
      "git"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "GIT-005",
    "code": "GIT-005",
    "group": "Git·SW공학·테스트",
    "category": "Git·GitHub",
    "subCategory": "Git·SW공학·테스트",
    "difficulty": "기본",
    "question": "Git 충돌이 나면 어떤 순서로 해결하나요?",
    "shortAnswer": "먼저 충돌한 파일을 확인하고 양쪽 변경 의도를 비교합니다. 필요한 코드를 남긴 뒤 충돌 표시를 제거하고 테스트해 보겠습니다. 그다음 파일을 stage에 올려 merge나 rebase를 마무리합니다.",
    "answerSeconds": 29,
    "jobTags": [
      "공통",
      "백엔드",
      "DevOps"
    ],
    "sourceIds": [
      "git"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "GIT-006",
    "code": "GIT-006",
    "group": "Git·SW공학·테스트",
    "category": "Git·GitHub",
    "subCategory": "Git·SW공학·테스트",
    "difficulty": "기본",
    "question": "Pull Request를 잘 작성하려면 어떤 정보를 제공하나요?",
    "shortAnswer": "PR에는 왜 바꿨는지, 주요 변경 사항, 테스트 결과, 리뷰어가 확인할 부분을 적겠습니다. UI 변경이면 화면 자료를, API 변경이면 요청·응답 변경 내용을 함께 제공하겠습니다.",
    "answerSeconds": 26,
    "jobTags": [
      "공통",
      "백엔드",
      "DevOps"
    ],
    "sourceIds": [
      "git"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "필수"
  },
  {
    "id": "GIT-007",
    "code": "GIT-007",
    "group": "Git·SW공학·테스트",
    "category": "Git·GitHub",
    "subCategory": "Git·SW공학·테스트",
    "difficulty": "기본",
    "question": ".gitignore에 비밀 파일을 추가하면 이미 올라간 비밀도 사라지나요?",
    "shortAnswer": "아닙니다. .gitignore는 앞으로 추적하지 않을 파일을 정하는 데 도움이 되지만 이미 커밋된 비밀정보를 지우지는 못합니다. 노출된 비밀키는 즉시 폐기·재발급하고 Git 이력과 배포 상태도 확인해야 합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "백엔드",
      "DevOps"
    ],
    "sourceIds": [
      "git"
    ],
    "aliases": [],
    "followUps": [
      "이미 Git 이력에 API 키가 노출되었다면 왜 파일 삭제만으로는 부족한가요?"
    ],
    "priority": "필수"
  },
  {
    "id": "q18",
    "code": "CN-014",
    "group": "Git·SW공학·테스트",
    "category": "Git·GitHub",
    "subCategory": "Git·SW공학·테스트",
    "difficulty": "기본",
    "question": "SOLID 설계 원칙 다섯 가지를 간단히 설명해 보세요.",
    "shortAnswer": "SRP는 한 클래스에 한 가지 변경 책임을 두는 원칙, OCP는 확장에는 열고 수정에는 닫는 원칙입니다. LSP는 하위 타입의 대체 가능성, ISP는 필요한 인터페이스만 의존하기, DIP는 구체 구현보다 추상화에 의존하기를 뜻합니다.",
    "answerSeconds": 33,
    "jobTags": [
      "공통",
      "백엔드",
      "DevOps"
    ],
    "sourceIds": [
      "solid"
    ],
    "aliases": [],
    "followUps": [
      "기능별 클래스로 책임을 나누면 수정에 어떤 도움이 되나요?"
    ],
    "priority": "필수"
  },
  {
    "id": "GIT-008",
    "code": "GIT-008",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "Docker와 Docker Compose는 어떤 차이가 있으며, 각각 언제 사용하나요?",
    "shortAnswer": "Docker는 컨테이너 이미지를 만들고 실행하는 플랫폼이고, Docker Compose는 여러 컨테이너의 실행 설정을 한 파일로 관리하는 도구입니다. 웹 서버와 DB를 로컬에서 함께 띄울 때 Compose가 편리합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "q19",
    "code": "DK-001",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기초",
    "question": "컨테이너는 무엇이며, 가상머신(VM)과 어떤 차이가 있나요?",
    "shortAnswer": "컨테이너는 호스트 OS 커널을 공유하면서 프로세스를 격리해 실행합니다. VM은 별도의 게스트 OS를 포함하므로 일반적으로 자원 사용이 더 크지만 커널 수준에서도 독립됩니다.",
    "answerSeconds": 26,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "q20",
    "code": "DK-003",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "Kubernetes의 Pod와 Service는 무엇이며, 서로 어떤 관계가 있나요?",
    "shortAnswer": "Pod는 하나 이상의 컨테이너를 함께 실행하는 Kubernetes의 최소 배포 단위입니다. Service는 조건에 맞는 Pod 집합에 안정적인 접근 경로를 제공하므로, Pod가 재생성돼 IP가 바뀌어도 클라이언트는 같은 서비스 주소를 이용할 수 있습니다.",
    "answerSeconds": 36,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "DK-004",
    "code": "DK-004",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기초",
    "question": "Docker와 Kubernetes의 관계를 설명해 보세요.",
    "shortAnswer": "Docker는 애플리케이션을 컨테이너로 묶어 실행하게 해 주고, Kubernetes는 여러 노드에서 컨테이너화된 애플리케이션의 배포, 복구, 확장을 관리합니다. Kubernetes가 Docker 자체를 반드시 필요로 하지는 않습니다.",
    "answerSeconds": 35,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "DK-005",
    "code": "DK-005",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "Docker 포트 매핑과 컨테이너 네트워크를 설명해 보세요.",
    "shortAnswer": "포트 매핑은 호스트 포트로 들어온 요청을 컨테이너 포트로 전달합니다. 사용자 정의 브리지 네트워크나 Docker Compose의 기본 네트워크에서는 이름으로 컨테이너를 찾을 수 있습니다. 외부 공개가 필요 없는 DB 포트는 매핑하지 않아도 됩니다.",
    "answerSeconds": 29,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [
      "Compose의 API 컨테이너에서 DB에 연결할 때 localhost 대신 어떤 주소를 사용해야 하나요?"
    ],
    "priority": "직무별"
  },
  {
    "id": "DK-006",
    "code": "DK-006",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "Docker Volume과 Bind Mount의 차이를 설명해 보세요.",
    "shortAnswer": "Volume은 Docker가 저장 위치와 수명 주기를 관리하고, Bind Mount는 호스트의 특정 파일이나 폴더를 컨테이너에 연결합니다. DB 데이터 보존에는 Volume이, 로컬 소스코드를 바로 반영할 때는 Bind Mount가 편리합니다.",
    "answerSeconds": 35,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "q21",
    "code": "DK-008",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기초",
    "question": "Pod, ReplicaSet, Deployment의 관계를 설명해 보세요.",
    "shortAnswer": "Pod는 컨테이너가 실제 실행되는 단위입니다. ReplicaSet은 원하는 Pod 수를 유지하고, Deployment는 ReplicaSet을 관리하면서 버전 변경과 롤링 업데이트를 수행합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "K8S-003",
    "code": "DK-009",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기초",
    "question": "Kubernetes Service의 ClusterIP, NodePort, LoadBalancer는 어떻게 다른가요?",
    "shortAnswer": "ClusterIP는 클러스터 내부에서 서비스를 노출합니다. NodePort는 각 노드의 특정 포트를 통해 접근하게 하고, LoadBalancer는 지원되는 환경에서 외부 로드밸런서를 연결합니다. 외부 공개 필요 여부에 따라 선택합니다.",
    "answerSeconds": 35,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "K8S-004",
    "code": "DK-010",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "ConfigMap과 Secret을 구분하고 Secret의 보안 한계를 설명해 보세요.",
    "shortAnswer": "ConfigMap은 일반 설정을, Secret은 비밀번호나 토큰처럼 민감한 값을 담습니다. Secret 값이 Base64로 표현된다고 암호화되는 것은 아닙니다. RBAC로 접근을 제한하고 저장 시 암호화도 설정해야 합니다.",
    "answerSeconds": 33,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "q22",
    "code": "DK-014",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "readiness, liveness, startup probe는 어떤 차이가 있나요?",
    "shortAnswer": "readiness probe는 요청을 받아도 되는 상태인지, liveness probe는 재시작이 필요한 상태인지 확인합니다. startup probe는 초기 구동이 끝날 때까지 다른 두 probe의 검사를 미뤄 시작이 느린 앱이 불필요하게 재시작되는 일을 줄입니다.",
    "answerSeconds": 38,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "DEV-001",
    "code": "CN-001",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기초",
    "question": "DevOps를 단순한 서버 관리와 구분해 설명해 보세요.",
    "shortAnswer": "DevOps는 개발과 운영이 협력해 소프트웨어를 빠르고 안정적으로 배포·운영하도록 만드는 문화와 실천 방법입니다. CI/CD, 자동화, 모니터링을 통해 변경 작업의 품질과 속도를 높입니다.",
    "answerSeconds": 28,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "cncf"
    ],
    "aliases": [
      "클라우드 네이티브",
      "MSA"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "q25",
    "code": "CN-002",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기초",
    "question": "CI와 CD, Continuous Delivery와 Deployment의 차이는 무엇인가요?",
    "shortAnswer": "CI는 변경 코드를 자주 통합하고 자동 빌드·테스트하는 것입니다. Continuous Delivery는 배포 가능한 상태를 유지하되 운영 배포에 승인이 들어갈 수 있고, Continuous Deployment는 검증을 통과하면 운영까지 자동 배포합니다.",
    "answerSeconds": 37,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "cncf"
    ],
    "aliases": [
      "클라우드 네이티브",
      "MSA"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "q23",
    "code": "CN-007",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기초",
    "question": "모놀리식과 MSA의 장단점과 선택 기준을 설명해 보세요.",
    "shortAnswer": "모놀리식은 개발과 배포가 단순하고 트랜잭션 관리가 쉬운 편입니다. MSA는 서비스별 배포와 확장이 가능하지만 통신 장애와 운영 복잡도가 늘어납니다. 팀 규모와 서비스 경계를 보고 선택해야 합니다.",
    "answerSeconds": 28,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "cncf"
    ],
    "aliases": [
      "클라우드 네이티브",
      "MSA"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "q17",
    "code": "CN-010",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기초",
    "question": "Scale Up, Scale Out과 Stateless 설계의 관계를 설명해 보세요.",
    "shortAnswer": "Scale Up은 서버 한 대의 CPU·메모리 같은 자원을 늘리고, Scale Out은 서버 인스턴스를 추가하는 방식입니다. Stateless하게 설계하면 사용자 상태를 특정 서버에 묶지 않아 여러 인스턴스로 요청을 분산하기 쉽습니다.",
    "answerSeconds": 34,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "cncf"
    ],
    "aliases": [
      "클라우드 네이티브",
      "MSA"
    ],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "DS-009",
    "code": "DS-009",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "AI 에이전트와 일반 챗봇은 무엇이 다른가요?",
    "shortAnswer": "일반적인 질의응답 챗봇은 사용자의 질문에 답하는 데 집중합니다. AI 에이전트는 목표를 위해 도구를 호출하고 결과를 확인하며 다음 작업을 결정할 수 있습니다. 다만 챗봇도 도구를 사용할 수 있어 구분이 절대적인 것은 아닙니다.",
    "answerSeconds": 31,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "agentdocs"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "DB-017",
    "code": "DB-017",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "MCP(Model Context Protocol)는 무엇이고, AI 에이전트에서 어떤 역할을 하나요?",
    "shortAnswer": "MCP는 AI 애플리케이션이 외부 도구와 데이터에 표준 방식으로 연결하도록 하는 프로토콜입니다. MCP 서버는 도구·리소스·프롬프트를 제공하고, 클라이언트가 이를 조회하고 사용할 수 있습니다. 도구 호출 권한은 별도로 통제해야 합니다.",
    "answerSeconds": 34,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "mcp"
    ],
    "aliases": [],
    "followUps": [
      "MCP의 도구 호출 권한을 왜 애플리케이션에서 별도로 통제해야 하나요?"
    ],
    "priority": "직무별"
  },
  {
    "id": "CN-001",
    "code": "CN-006",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기초",
    "question": "벡터 데이터베이스는 무엇이며, RAG 서비스에서 어떤 역할을 하나요?",
    "shortAnswer": "벡터 데이터베이스는 텍스트나 이미지의 임베딩을 저장하고 유사한 벡터를 검색합니다. RAG에서는 질문과 관련성이 높은 문서를 찾아 LLM에 전달하는 데 활용합니다. 검색된 문서가 사실이라는 보장은 별도로 확인해야 합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "rag"
    ],
    "aliases": [],
    "followUps": [
      "문서의 임베딩이 비슷하다는 사실이 그 문서 내용이 참임을 보장하나요?"
    ],
    "priority": "직무별"
  },
  {
    "id": "AI-001",
    "code": "AI-001",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기초",
    "question": "AI, Machine Learning, Deep Learning의 관계를 설명해 보세요.",
    "shortAnswer": "AI는 사람의 지능적 작업을 수행하는 기술 전반을 말합니다. 머신러닝은 데이터에서 패턴을 학습하는 AI의 한 분야이고, 딥러닝은 여러 층의 신경망을 이용하는 머신러닝 기법입니다.",
    "answerSeconds": 26,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "ml"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "AI-002",
    "code": "AI-002",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기초",
    "question": "학습과 추론은 서비스에서 어떤 차이가 있나요?",
    "shortAnswer": "학습은 데이터로 모델의 파라미터나 구조를 결정해 예측 규칙을 만드는 과정입니다. 예를 들어 신경망은 가중치를, 결정 트리는 분할 조건을 학습합니다. 추론은 학습한 모델에 새 데이터를 넣어 결과를 얻는 과정입니다.",
    "answerSeconds": 26,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "ml",
      "trees"
    ],
    "aliases": [],
    "followUps": [
      "이미 학습된 모델이 새 입력을 분류한다면 학습과 추론 중 무엇에 해당하나요?"
    ],
    "priority": "직무별"
  },
  {
    "id": "AI-003",
    "code": "AI-003",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기초",
    "question": "과적합을 어떻게 확인하고 줄이나요?",
    "shortAnswer": "과적합은 학습 데이터에는 잘 맞지만 새로운 데이터에는 성능이 떨어지는 현상입니다. 학습·검증 성능 차이를 보고 데이터 추가, 정규화, 모델 단순화, 조기 종료 등을 검토합니다.",
    "answerSeconds": 26,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "ml"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "q27",
    "code": "AI-004",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기초",
    "question": "Training, Validation, Test 데이터를 나누는 이유는 무엇인가요?",
    "shortAnswer": "Training 데이터는 모델을 학습시키고, Validation 데이터는 모델과 설정을 선택하는 데 사용합니다. Test 데이터는 선택이 끝난 모델을 마지막으로 평가하는 데 사용해 성능을 과대평가하지 않도록 합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "ml"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "AI-005",
    "code": "AI-005",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기초",
    "question": "분류와 회귀의 차이와 평가 기준을 설명해 보세요.",
    "shortAnswer": "분류는 스팸 여부처럼 범주를 예측하고, 회귀는 집값처럼 연속된 값을 예측합니다. 분류는 정밀도·재현율·F1 등을, 회귀는 MAE·RMSE 등을 사용해 평가합니다.",
    "answerSeconds": 25,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "ml"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "직무별"
  },
  {
    "id": "q28",
    "code": "AI-006",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "분류 모델의 정확도만으로 성능을 평가해도 되나요?",
    "shortAnswer": "정확도만으로는 성능을 충분히 판단하기 어렵습니다. 불량률이 1%이면 모두 정상이라고 예측해도 정확도는 99%입니다. 정밀도는 양성 예측의 적중률, 재현율은 실제 양성의 검출 비율이며 F1도 함께 확인합니다.",
    "answerSeconds": 28,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "ml"
    ],
    "aliases": [],
    "followUps": [
      "불량 제품을 놓치는 비용이 매우 크다면 어떤 지표를 특히 고려하나요?"
    ],
    "priority": "직무별"
  },
  {
    "id": "AI-010",
    "code": "AI-010",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "RAG의 기본 흐름과 답변 검증에서 주의할 점은 무엇인가요?",
    "shortAnswer": "RAG는 질문과 관련된 문서를 먼저 검색하고 그 내용을 LLM 입력에 넣어 답변을 생성하는 방식입니다. 검색된 자료가 부정확하면 답도 틀릴 수 있으므로 출처 표시와 답변의 근거 확인이 필요합니다.",
    "answerSeconds": 28,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "rag"
    ],
    "aliases": [],
    "followUps": [
      "검색한 문서가 잘못되거나 오래된 정보일 때 RAG 결과를 어떻게 검증할 수 있나요?"
    ],
    "priority": "직무별"
  },
  {
    "id": "IV-AI-011",
    "code": "AI-011",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기초",
    "question": "Python의 list, tuple, dict, set을 어떻게 구분하나요?",
    "shortAnswer": "list는 순서가 있고 수정 가능한 시퀀스이며 tuple은 순서가 있고 원소를 추가·삭제하거나 교체할 수 없는 시퀀스(내부 가변 객체는 변경 가능)입니다. dict는 키와 값의 매핑이고 set은 중복 없는 원소 집합입니다. 데이터의 순서, 변경 여부, 중복 조건에 맞게 선택합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "python"
    ],
    "aliases": [],
    "priority": "직무별",
    "followUps": [
      "중복된 학생 ID를 제거해 고유값만 저장하려면 무엇을 선택하나요?"
    ]
  },
  {
    "id": "IV-AI-012",
    "code": "AI-012",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기초",
    "question": "Pandas DataFrame은 무엇이며 어떤 작업에 활용하나요?",
    "shortAnswer": "DataFrame은 행과 열을 가진 2차원 표 형태의 자료구조입니다. 서로 다른 자료형의 컬럼을 다룰 수 있으며 데이터 선택, 필터링, 그룹 집계, 결측치 처리 등에 사용합니다. CSV 데이터를 분석할 때 활용하기 좋습니다.",
    "answerSeconds": 30,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "pandas"
    ],
    "aliases": [],
    "priority": "직무별",
    "followUps": [
      "특정 조건에 맞는 행만 골라 컬럼별 평균을 계산하려면 어떤 작업을 수행하나요?"
    ]
  },
  {
    "id": "IV-AI-013",
    "code": "AI-013",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "결측치와 이상치는 각각 무엇이며 어떻게 처리하나요?",
    "shortAnswer": "결측치는 필요한 값이 없는 상태이고 이상치는 평소 분포나 업무 범위를 벗어난 값입니다. 결측치는 삭제하거나 적절한 값으로 대체하고, 이상치는 측정 오류인지 중요한 실제 사례인지 먼저 확인합니다. 무조건 제거하면 중요한 데이터를 잃을 수 있습니다.",
    "answerSeconds": 30,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "pandasmissing",
      "ml"
    ],
    "aliases": [],
    "priority": "직무별",
    "followUps": [
      "이상치가 실제 불량품을 나타낸다면 제거해야 할까요?"
    ]
  },
  {
    "id": "IV-AI-014",
    "code": "AI-014",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기초",
    "question": "ETL과 ELT의 차이는 무엇인가요?",
    "shortAnswer": "ETL은 데이터를 추출한 뒤 변환하고 대상 저장소에 적재합니다. ELT는 먼저 추출한 데이터를 적재하고 저장소 안에서 변환합니다. 원천 데이터 보존, 저장소 처리 능력, 보안과 비용을 고려해 방식과 작업 순서를 선택합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "etl"
    ],
    "aliases": [],
    "priority": "직무별",
    "followUps": [
      "원본 데이터를 데이터 웨어하우스에 먼저 적재한 뒤 SQL로 정제하는 것은 어떤 방식인가요?"
    ]
  },
  {
    "id": "IV-AI-015",
    "code": "AI-015",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "Apache Spark는 빅데이터를 어떻게 처리하나요?",
    "shortAnswer": "Spark는 대규모 데이터를 여러 파티션으로 나누어 병렬 처리할 수 있는 분산 데이터 처리 엔진입니다. 클러스터에서는 드라이버가 작업을 계획하고 실행기들이 작업을 수행합니다. 데이터 규모와 통신·셔플 비용을 고려해야 합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "spark"
    ],
    "aliases": [],
    "priority": "직무별",
    "followUps": [
      "데이터를 여러 파티션으로 나눠 처리하는 이유는 무엇인가요?"
    ]
  },
  {
    "id": "IV-PROJ-001",
    "code": "PROJ-001",
    "group": "졸업작품·실무 경험",
    "category": "졸업작품·실무 경험",
    "subCategory": "졸업작품·실무 경험",
    "difficulty": "기초",
    "question": "졸업작품의 목적과 본인이 담당한 기능을 설명해 보세요.",
    "shortAnswer": "해결하려던 문제와 주요 사용자를 설명한 뒤 전체 시스템에서 맡았던 기능을 구체적으로 말하세요. 사용 기술, 실제 작성한 기능, 팀원과 분담한 부분을 구분하고 결과를 확인한 방법을 설명하세요. 자신이 하지 않은 작업은 담당했다고 말하지 않습니다.",
    "answerSeconds": 45,
    "jobTags": [
      "공통"
    ],
    "sourceIds": [],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "본인이 구현한 기능에서 가장 어려웠던 점과 해결 과정은 무엇이었나요?"
    ],
    "answerLabel": "답변 구성"
  },
  {
    "id": "IV-PROJ-002",
    "code": "PROJ-002",
    "group": "졸업작품·실무 경험",
    "category": "졸업작품·실무 경험",
    "subCategory": "졸업작품·실무 경험",
    "difficulty": "기본",
    "question": "졸업작품에서 발생한 기술적인 문제와 해결 과정을 설명해 보세요.",
    "shortAnswer": "발생 상황과 증상을 설명하고 로그, 테스트, 실행 결과 등으로 원인을 좁힌 과정을 말하세요. 선택한 개선 방법과 그 이유를 구체화하고 재현·재검사한 결과를 설명하세요. 실제 경험에서 확인하지 않은 수치나 결과는 사용하지 않습니다.",
    "answerSeconds": 45,
    "jobTags": [
      "공통"
    ],
    "sourceIds": [],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "같은 문제가 다시 발생하지 않게 하려면 어떤 검사를 추가하겠습니까?"
    ],
    "answerLabel": "답변 구성"
  },
  {
    "id": "IV-PROJ-003",
    "code": "PROJ-003",
    "group": "졸업작품·실무 경험",
    "category": "졸업작품·실무 경험",
    "subCategory": "졸업작품·실무 경험",
    "difficulty": "기본",
    "question": "졸업작품에서 사용한 기술을 선택한 이유와 대안을 설명해 보세요.",
    "shortAnswer": "프로젝트 요구와 제약부터 설명하고 선택한 언어, 프레임워크 또는 데이터베이스가 왜 적합했는지 말하세요. 검토한 대안과 장단점을 비교하고 선택 후 확인한 결과 및 향후 개선점을 자신의 경험으로 설명하세요.",
    "answerSeconds": 45,
    "jobTags": [
      "공통"
    ],
    "sourceIds": [],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "팀 규모가 커지거나 트래픽이 늘어난다면 기술 선택이 달라질 수 있을까요?"
    ],
    "answerLabel": "답변 구성"
  },
  {
    "id": "IV-PROJ-004",
    "code": "PROJ-004",
    "group": "졸업작품·실무 경험",
    "category": "졸업작품·실무 경험",
    "subCategory": "졸업작품·실무 경험",
    "difficulty": "기본",
    "question": "졸업작품의 기능이 정상적으로 동작하는지 어떻게 검증했나요?",
    "shortAnswer": "검증한 기능과 예상 동작을 구체적으로 말하세요. 정상 입력, 오류 입력, 경계 조건을 어떤 방법으로 테스트했는지 설명하고 발견한 문제를 어떻게 수정하고 다시 확인했는지 실제 기록을 근거로 말하세요.",
    "answerSeconds": 45,
    "jobTags": [
      "공통"
    ],
    "sourceIds": [],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "정상 회원가입 외에 어떤 오류·경계 사례를 테스트했나요?"
    ],
    "answerLabel": "답변 구성"
  },
  {
    "id": "IV-PROJ-005",
    "code": "PROJ-005",
    "group": "졸업작품·실무 경험",
    "category": "졸업작품·실무 경험",
    "subCategory": "졸업작품·실무 경험",
    "difficulty": "기본",
    "question": "팀 프로젝트에서 코드 변경과 의견 충돌을 어떻게 관리했나요?",
    "shortAnswer": "팀에서 정한 역할과 Git 브랜치·커밋·리뷰 방식을 설명하세요. 의견 차이가 있었던 실제 사례를 제시하고 요구사항, 테스트 결과 또는 대안을 기준으로 합의한 과정과 결과를 말하세요. 경험이 없다면 어떤 방식으로 협업할지 설명하세요.",
    "answerSeconds": 45,
    "jobTags": [
      "공통"
    ],
    "sourceIds": [],
    "aliases": [],
    "priority": "필수",
    "followUps": [
      "두 팀원이 같은 파일을 수정해 충돌하면 무엇부터 확인하겠습니까?"
    ],
    "answerLabel": "답변 구성"
  }
];

const supplementaryRows = [
  {
    "id": "q14",
    "code": "DS-003",
    "group": "자료구조·알고리즘",
    "category": "자료구조 / 알고리즘",
    "subCategory": "자료구조·알고리즘",
    "difficulty": "기본",
    "question": "Queue와 Deque의 차이는 무엇이며, Java에서 어떻게 활용하나요?",
    "shortAnswer": "Queue는 보통 먼저 들어온 원소를 먼저 꺼내는 데 사용하고, Deque는 양쪽 끝에서 삽입과 삭제가 가능합니다. Java의 ArrayDeque는 큐와 스택 용도로 모두 사용할 수 있습니다.",
    "answerSeconds": 28,
    "jobTags": [
      "공통",
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [
      "컬렉션",
      "Collection"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "DS-007",
    "code": "DS-007",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기초",
    "question": "Spring Boot의 @Value와 @ConfigurationProperties는 어떤 차이가 있나요?",
    "shortAnswer": "@Value는 설정값 한두 개를 주입할 때 간편합니다. @ConfigurationProperties는 관련 설정을 객체로 묶어 타입에 맞게 바인딩하고 검증할 때 적합합니다. 여러 항목이 있는 외부 API 설정에는 후자가 관리하기 쉽습니다.",
    "answerSeconds": 35,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "DS-014",
    "code": "DS-014",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "AI 에이전트가 외부 도구를 실행할 때 어떤 보안·권한 통제가 필요한가요?",
    "shortAnswer": "AI 에이전트가 외부 도구를 호출할 때는 필요한 권한만 부여하고, 삭제·결제 같은 작업은 사용자 승인을 받도록 설계하겠습니다. 입력과 도구 결과를 그대로 신뢰하지 않고 실행 기록을 남기는 것도 중요합니다.",
    "answerSeconds": 29,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "agentdocs"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "JAVA-011",
    "code": "JAVA-011",
    "group": "Java·객체지향",
    "category": "Java",
    "subCategory": "Java·객체지향",
    "difficulty": "기초",
    "question": "Java Collections Framework는 무엇이며, 어떤 컬렉션을 선택해야 하나요?",
    "shortAnswer": "Java Collections Framework는 List, Set, Queue, Map 같은 인터페이스와 구현체를 제공하는 표준 라이브러리입니다. 중복 허용 여부, 순서, 검색 속도, 동시성 요구에 맞춰 구현체를 선택합니다.",
    "answerSeconds": 33,
    "jobTags": [
      "Java",
      "백엔드"
    ],
    "sourceIds": [
      "java"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "DB-010",
    "code": "DB-010",
    "group": "Git·SW공학·테스트",
    "category": "Git·GitHub",
    "subCategory": "Git·SW공학·테스트",
    "difficulty": "기본",
    "question": "애자일(Agile) 개발 방법론은 무엇이며, 기존 순차 개발 방식과 어떻게 다른가요?",
    "shortAnswer": "애자일은 짧은 주기로 동작하는 소프트웨어를 만들고 고객 피드백을 반영하는 접근법입니다. 처음 계획을 고정하기보다 변화에 대응한다는 점이 특징이며, 계획과 문서가 필요 없다는 뜻은 아닙니다.",
    "answerSeconds": 28,
    "jobTags": [
      "공통",
      "백엔드",
      "DevOps"
    ],
    "sourceIds": [
      "scrum"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "DB-018",
    "code": "DB-018",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "멀티에이전트 시스템은 무엇이며, 어떤 상황에서 효과적인가요?",
    "shortAnswer": "멀티에이전트 시스템은 여러 에이전트가 역할을 나누거나 협력해 하나의 작업을 수행하는 구조입니다. 조사와 검증처럼 분리가 뚜렷한 작업에서 유리할 수 있지만, 조정 비용과 결과 불일치가 늘 수 있어 무조건 효과적인 것은 아닙니다.",
    "answerSeconds": 32,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "agentdocs"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "OS-008",
    "code": "OS-008",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "심화",
    "question": "Page Fault와 Thrashing을 구분해 설명해 보세요.",
    "shortAnswer": "Page Fault는 접근한 페이지가 현재 메모리에 없거나 접근 조건을 만족하지 않아 발생하는 예외입니다. Thrashing은 페이지 교체가 지나치게 잦아 실제 실행보다 메모리 교체에 시간을 많이 쓰는 상태입니다.",
    "answerSeconds": 31,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "OS-009",
    "code": "OS-009",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기초",
    "question": "일반적인 프로그램의 스택과 힙을 어떻게 구분하나요?",
    "shortAnswer": "프로그램의 스택은 함수 호출에 필요한 지역 데이터와 복귀 정보를 관리하고, 힙은 실행 중 동적으로 할당한 메모리를 관리합니다. 할당 방식과 수명은 언어 및 실행 환경에 따라 달라집니다.",
    "answerSeconds": 26,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "OS-010",
    "code": "OS-010",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기본",
    "question": "블로킹 I/O와 CPU 사용률을 어떻게 연결해서 설명하나요?",
    "shortAnswer": "블로킹 I/O에서는 작업이 입출력 결과를 기다리는 동안 해당 스레드가 실행을 이어 가지 못합니다. 이때 CPU 사용률이 낮아도 응답이 느릴 수 있으므로 CPU뿐 아니라 I/O 대기와 스레드 상태를 함께 확인합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "q1",
    "code": "OS-011",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기초",
    "question": "컴파일과 인터프리트는 어떻게 다르며 Java는 어떻게 실행되나요?",
    "shortAnswer": "컴파일은 코드를 미리 다른 형태의 코드로 변환하는 과정이고, 인터프리트는 실행하면서 명령을 처리하는 방식입니다. Java 소스는 바이트코드로 컴파일되고 JVM이 이를 해석하거나 JIT으로 기계어로 변환해 실행합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "NET-004",
    "code": "NET-004",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기본",
    "question": "TCP 종료를 4-Way Handshake로 설명하는 이유와 예외는 무엇인가요?",
    "shortAnswer": "TCP 종료는 양쪽 방향의 전송 종료를 각각 알리므로 보통 FIN과 ACK를 주고받는 네 단계로 설명합니다. 다만 ACK와 FIN이 함께 전송되거나 RST로 연결을 끊는 경우도 있어 항상 네 패킷은 아닙니다.",
    "answerSeconds": 29,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "NET-007",
    "code": "NET-007",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기본",
    "question": "SSH는 어떤 프로토콜이며, 서버 접속과 인증은 어떻게 이루어지나요?",
    "shortAnswer": "SSH는 원격 시스템에 암호화된 연결을 제공하는 프로토콜입니다. 서버 호스트키로 접속 대상을 확인하고 비밀번호나 공개키 방식 등으로 사용자를 인증해 원격 명령을 실행할 수 있습니다.",
    "answerSeconds": 26,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "NET-016",
    "code": "NET-016",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "기본",
    "question": "WebSocket은 일반 HTTP 요청이나 폴링과 어떻게 다른가요?",
    "shortAnswer": "WebSocket은 초기 HTTP 핸드셰이크 후 하나의 연결을 유지하며 양쪽에서 메시지를 보낼 수 있습니다. 채팅이나 실시간 알림처럼 서버가 먼저 데이터를 보내야 할 때 폴링보다 효율적일 수 있습니다.",
    "answerSeconds": 29,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "NET-017",
    "code": "NET-017",
    "group": "네트워크·HTTP·웹 보안",
    "category": "네트워크",
    "subCategory": "네트워크·HTTP·웹 보안",
    "difficulty": "심화",
    "question": "프록시 뒤 API의 캐시·타임아웃 문제를 어떻게 분석하나요?",
    "shortAnswer": "먼저 요청이 브라우저, 프록시, 애플리케이션 중 어디에서 지연되는지 구분하겠습니다. 캐시 헤더와 프록시 캐시 설정, 연결·응답 타임아웃, 서버 로그를 같은 요청 ID 기준으로 확인합니다.",
    "answerSeconds": 27,
    "jobTags": [
      "공통",
      "백엔드",
      "클라우드"
    ],
    "sourceIds": [
      "http"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "SPR-012",
    "code": "SPR-012",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "기본",
    "question": "Lazy Loading과 Eager Loading을 어떻게 선택하나요?",
    "shortAnswer": "지연 로딩은 연관 데이터를 실제로 사용할 때 조회하고, 즉시 로딩은 연관 데이터를 바로 불러오도록 설정합니다. 즉시 로딩도 별도 SQL이 실행될 수 있으므로 목록 API에서는 실제 쿼리를 확인하고 fetch join이나 DTO 조회를 선택하겠습니다.",
    "answerSeconds": 35,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "SPR-018",
    "code": "SPR-018",
    "group": "Spring Boot·MyBatis·JPA",
    "category": "Spring Boot",
    "subCategory": "Spring Boot·MyBatis·JPA",
    "difficulty": "심화",
    "question": "Spring API에 JWT 인증을 붙일 때 토큰 읽기 외에 무엇을 구현해야 하나요?",
    "shortAnswer": "Bearer 토큰을 추출하고 서명, 만료, 발급자, 대상자 등 필요한 클레임을 검증해야 합니다. 검증한 인증 정보로 권한을 판단하고 실패 응답을 처리합니다. HTTPS와 짧은 유효 기간, 갱신·폐기 정책도 함께 고려합니다.",
    "answerSeconds": 30,
    "jobTags": [
      "백엔드",
      "Java"
    ],
    "sourceIds": [
      "springboot",
      "spring"
    ],
    "aliases": [
      "스프링부트",
      "SpringBoot"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "DK-002",
    "code": "DK-002",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기초",
    "question": "Docker와 Podman은 무엇이 다르며, 운영 시 어떤 점을 고려하나요?",
    "shortAnswer": "둘 다 컨테이너를 빌드하고 실행할 수 있습니다. Podman은 상주 데몬 없이 실행할 수 있다는 특징이 있고, Docker도 rootless 실행을 지원합니다. 선택할 때는 운영 환경과 도구 호환성을 확인하겠습니다.",
    "answerSeconds": 31,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "K8S-001",
    "code": "DK-007",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기초",
    "question": "Kubernetes를 사용하는 이유와 작은 프로젝트에서의 비용을 설명해 보세요.",
    "shortAnswer": "Kubernetes는 장애 복구, 서비스 확장, 롤링 배포를 자동화하는 데 유용합니다. 다만 클러스터 관리와 설정 복잡도가 있으므로 소규모 서비스는 Docker Compose나 관리형 플랫폼이 더 적합할 수 있습니다.",
    "answerSeconds": 31,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "K8S-005",
    "code": "DK-011",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기초",
    "question": "Namespace는 무엇을 분리하며 무엇을 추가로 설정해야 하나요?",
    "shortAnswer": "Namespace는 한 클러스터에서 리소스 이름과 관리 범위를 논리적으로 분리합니다. 하지만 네트워크 격리나 권한 분리가 자동으로 완성되는 것은 아니어서 RBAC와 NetworkPolicy 등을 별도로 설정해야 합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "K8S-006",
    "code": "DK-012",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "Helm은 무엇이며, Kubernetes 배포에서 왜 사용하나요?",
    "shortAnswer": "Helm은 Kubernetes 리소스 설정을 템플릿으로 묶어 배포하는 패키지 관리자입니다. 환경별 값을 분리하고 애플리케이션 설치, 업그레이드, 롤백을 관리할 때 사용합니다.",
    "answerSeconds": 26,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "K8S-007",
    "code": "DK-013",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "PersistentVolume과 PersistentVolumeClaim의 차이는 무엇인가요?",
    "shortAnswer": "PV는 클러스터에서 사용할 스토리지를 나타내고, PVC는 애플리케이션이 필요한 저장공간을 요청하는 객체입니다. Pod는 PVC를 통해 스토리지를 연결합니다.",
    "answerSeconds": 24,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "K8S-009",
    "code": "DK-015",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "Kubernetes Rolling Update 중 요청 실패를 줄이려면 무엇이 필요한가요?",
    "shortAnswer": "새 Pod가 준비됐을 때만 트래픽을 받도록 readiness probe를 설정하고, 종료 중인 Pod는 기존 요청을 처리할 시간을 주겠습니다. Deployment의 업데이트 설정과 충분한 복제본 수도 함께 조정합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "K8S-010",
    "code": "DK-016",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "Horizontal Pod Autoscaler가 무엇을 늘리고 어떤 전제가 필요한가요?",
    "shortAnswer": "HPA는 CPU나 사용자 정의 지표에 따라 Deployment 등의 Pod 복제본 수를 조절합니다. 지표 수집 구성이 필요하고, CPU 사용률을 기준으로 확장하려면 컨테이너의 CPU requests를 적절히 설정해야 합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "K8S-011",
    "code": "DK-017",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "심화",
    "question": "Kubernetes requests와 limits를 잘못 설정하면 어떤 문제가 생기나요?",
    "shortAnswer": "requests는 스케줄링에서 필요한 자원의 기준이고, limits는 사용 상한입니다. CPU 제한은 스로틀링을 일으킬 수 있고 메모리 상한을 넘으면 OOM으로 컨테이너가 종료될 수 있습니다.",
    "answerSeconds": 28,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "K8S-012",
    "code": "DK-018",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "심화",
    "question": "Pod가 반복 재시작하거나 Service가 응답하지 않으면 어떻게 원인을 좁히나요?",
    "shortAnswer": "먼저 kubectl get pods로 상태를 확인하고 describe와 logs에서 종료 이유와 이벤트를 보겠습니다. Service가 응답하지 않으면 selector·EndpointSlice·readiness 상태, 컨테이너 포트와 NetworkPolicy를 순서대로 확인합니다.",
    "answerSeconds": 43,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "docker",
      "k8s"
    ],
    "aliases": [
      "쿠버네티스",
      "K8s"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "DEV-003",
    "code": "CN-003",
    "group": "운영체제·Linux",
    "category": "운영체제",
    "subCategory": "운영체제·Linux",
    "difficulty": "기본",
    "question": "Linux 커널은 무엇이며, 어떤 역할을 하나요?",
    "shortAnswer": "Linux 커널은 하드웨어와 사용자 프로그램 사이에서 CPU 스케줄링, 메모리, 파일 시스템, 네트워크, 장치 접근을 관리하는 운영체제 핵심 부분입니다.",
    "answerSeconds": 23,
    "jobTags": [
      "공통",
      "클라우드",
      "DevOps"
    ],
    "sourceIds": [
      "linux"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "DEV-004",
    "code": "CN-004",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "Spring AI와 Python LangChain은 무엇이 다르며, 어느 경우에 사용하나요?",
    "shortAnswer": "Spring AI는 Java·Spring Boot 애플리케이션에서 AI 모델과 도구, 벡터 저장소를 연동하는 데 초점을 둡니다. LangChain은 Python과 JavaScript 환경에서 LLM 기반 애플리케이션을 구성할 때 많이 사용합니다. 기존 서비스 기술 스택에 맞춰 선택하겠습니다.",
    "answerSeconds": 42,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "springai",
      "langchain"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "q26",
    "code": "CN-005",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "Spring Cloud의 주요 프로젝트와 각각의 역할을 설명해 보세요.",
    "shortAnswer": "Spring Cloud는 분산 서비스 구축에 필요한 도구 모음입니다. Gateway는 API 진입점을 제공하고, Config는 외부 설정을 관리하며, OpenFeign은 HTTP 서비스 호출을 선언식으로 구현하도록 돕습니다. 필요한 기능만 선택해 사용합니다.",
    "answerSeconds": 38,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "springcloud"
    ],
    "aliases": [
      "클라우드 네이티브",
      "MSA"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "CN-003",
    "code": "CN-008",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "API Gateway와 Service Discovery는 어떤 문제를 해결하나요?",
    "shortAnswer": "API Gateway는 외부 요청의 공통 진입점으로 라우팅이나 인증 같은 기능을 담당합니다. Service Discovery는 서비스 인스턴스의 위치를 찾아주는 기능으로, 인스턴스가 늘거나 바뀌는 환경에서 유용합니다.",
    "answerSeconds": 32,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "cncf"
    ],
    "aliases": [
      "클라우드 네이티브",
      "MSA"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "CN-004",
    "code": "CN-009",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "MSA의 환경별 설정과 Secret을 어떻게 관리하나요?",
    "shortAnswer": "환경별 일반 설정은 ConfigMap이나 외부 설정 서비스에서 관리하고, 비밀번호와 토큰은 Secret 또는 전용 비밀 관리 시스템에 보관하겠습니다. 소스 저장소에 비밀값을 직접 커밋하지 않겠습니다.",
    "answerSeconds": 29,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "cncf"
    ],
    "aliases": [
      "클라우드 네이티브",
      "MSA"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "q24",
    "code": "CN-011",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "분산 서비스의 타임아웃·재시도에 어떤 위험이 있나요?",
    "shortAnswer": "분산 서비스에서 타임아웃이 없으면 장애가 다른 서비스로 퍼질 수 있습니다. 무작정 재시도하면 요청이 몰리거나 결제 같은 작업이 중복 실행될 수 있어 재시도 횟수, 백오프, 멱등성을 함께 설계해야 합니다.",
    "answerSeconds": 28,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "cncf"
    ],
    "aliases": [
      "클라우드 네이티브",
      "MSA"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "CN-007",
    "code": "CN-012",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "심화",
    "question": "Circuit Breaker와 장애 격리는 무엇을 막기 위한 설계인가요?",
    "shortAnswer": "Circuit Breaker는 실패가 반복되는 외부 호출을 잠시 차단해 장애 확산을 막는 패턴입니다. 서비스별 시간 제한과 격리 정책을 함께 적용하면 한 서비스의 지연이 전체 서비스로 번지는 것을 줄일 수 있습니다.",
    "answerSeconds": 30,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "cncf"
    ],
    "aliases": [
      "클라우드 네이티브",
      "MSA"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "CN-008",
    "code": "CN-013",
    "group": "Docker·클라우드·DevOps",
    "category": "Docker",
    "subCategory": "Docker·클라우드·DevOps",
    "difficulty": "기본",
    "question": "Logging, Monitoring, Observability를 어떻게 구분하나요?",
    "shortAnswer": "Logging은 개별 사건의 기록이고, Monitoring은 지표로 시스템 상태를 추적하는 것입니다. Observability는 로그·지표·트레이스 등을 이용해 내부에서 무엇이 발생했는지 원인을 파악할 수 있는 능력을 말합니다.",
    "answerSeconds": 34,
    "jobTags": [
      "클라우드",
      "DevOps",
      "백엔드"
    ],
    "sourceIds": [
      "observability"
    ],
    "aliases": [
      "클라우드 네이티브",
      "MSA"
    ],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "AI-007",
    "code": "AI-007",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "LLM과 Token을 설명하고 서비스 적용 시 제한을 말해 보세요.",
    "shortAnswer": "LLM은 많은 데이터에서 언어 패턴을 학습하고 문맥에 따라 다음 토큰을 예측하며 답변을 생성합니다. 토큰은 모델이 처리하는 텍스트 단위이며, 입력·출력 토큰 수는 문맥 제한과 처리 시간, 비용에 영향을 줍니다.",
    "answerSeconds": 30,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "ml"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "AI-008",
    "code": "AI-008",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "Embedding은 무엇이고 키워드 검색과 어떻게 다른가요?",
    "shortAnswer": "임베딩은 문장이나 이미지를 의미가 반영된 숫자 벡터로 바꾸는 것입니다. 키워드 검색은 일치하는 단어를 주로 찾고, 임베딩 검색은 표현이 달라도 의미가 비슷한 자료를 찾는 데 유리합니다.",
    "answerSeconds": 26,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "ml"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  },
  {
    "id": "AI-009",
    "code": "AI-009",
    "group": "Python·AI·빅데이터",
    "category": "AI / 빅데이터",
    "subCategory": "Python·AI·빅데이터",
    "difficulty": "기본",
    "question": "Transformer를 수식 없이 기본 개념 중심으로 설명해 보세요.",
    "shortAnswer": "Transformer는 Attention을 이용해 입력의 각 부분이 서로 어떤 관련이 있는지 학습하는 신경망 구조입니다. 문장 안에서 멀리 떨어진 단어의 관계도 다룰 수 있어 현대 LLM의 기반으로 널리 사용됩니다.",
    "answerSeconds": 31,
    "jobTags": [
      "AI개발",
      "데이터엔지니어"
    ],
    "sourceIds": [
      "ml"
    ],
    "aliases": [],
    "followUps": [],
    "priority": "보충문항"
  }
];

const normalize = row => ({
  ...row,
  answer: row.shortAnswer,
  detailedAnswer: "", extra: "", learningExample: null, workedCode: null,
  keywords: [], followUps: row.followUps || []
});

// Display numbering follows the new topic grouping; stored IDs and prior codes are never reassigned.
const groupPrefixes = {
  "Java·객체지향":"JAVA", "자료구조·알고리즘":"DS", "데이터베이스·SQL":"DB",
  "Spring Boot·MyBatis·JPA":"SPR", "네트워크·HTTP·웹 보안":"NET", "운영체제·Linux":"OS",
  "Git·SW공학·테스트":"SW", "Docker·클라우드·DevOps":"CLOUD", "Python·AI·빅데이터":"DATA", "졸업작품·실무 경험":"PROJ"
};
const groupCounters = new Map();
export const questions = reviewedRows.map(row => {
  const n=(groupCounters.get(row.group)||0)+1;
  groupCounters.set(row.group,n);
  return normalize({...row,displayCode:"INT-"+groupPrefixes[row.group]+"-"+String(n).padStart(3,"0")});
});
export const supplementaryQuestions = supplementaryRows.map(row => normalize({...row,displayCode:row.code}));
export const allInterviewQuestions = [...questions, ...supplementaryQuestions];
