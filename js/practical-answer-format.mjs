/** Input shape only: never derive display examples from answer keys. */
const numbers = "①②③④⑤⑥⑦⑧⑨⑩";
const slots = n => Array.from({length:n},(_,i)=>"답"+(i+1));
const make = (placeholder, guide) => ({placeholder,guide});
export function practicalAnswerFormat(format) {
  const key = typeof format === "string" ? format : "";
  const match = /^(comma|numbered|lines|space|order)-([2-9]|10)$/.exec(key);
  if (match) {
    const [,kind,size]=match,n=Number(size),parts=slots(n);
    if (kind==="comma") return make(parts.join(", "),n+"개의 답을 문제 순서대로 쉼표(,)로 구분해 입력하세요.");
    if (kind==="numbered") return make(parts.map((p,i)=>numbers[i]+" "+p).join("\n"),n+"개의 답을 번호 순서대로 한 줄에 하나씩 입력하세요.");
    if (kind==="lines") return make(parts.map((_,i)=>(i+1)+"번째 줄의 출력").join("\n"),"출력 결과 "+n+"줄을 실제 출력 순서대로 줄바꿈하여 입력하세요.");
    if (kind==="space") return make(parts.join(" "),n+"개의 출력값을 실제 출력 순서대로 공백 한 칸으로 구분하세요.");
    if (kind==="order") return make(parts.join(" → "),n+"개의 보기 기호를 화살표(→)로 연결해 입력하세요.");
  }
  switch(key) {
    case "ddl-groups": return make("DDL: 답1, 답2, ...\nDML: 답1, 답2, ...\nDCL: 답1, 답2, ...","명령어를 DDL, DML, DCL 순서로 분류하고 각 그룹의 답은 쉼표로 구분하세요.");
    case "test-groups-2": return make("블랙박스: 답1, 답2\n화이트박스: 답1, 답2","블랙박스와 화이트박스 각각의 보기 기호를 그룹별로 입력하세요.");
    case "test-groups-2-full": return make("블랙박스 테스트: 답1, 답2\n화이트박스 테스트: 답1, 답2","두 테스트 그룹의 보기 기호를 한 줄씩 입력하세요.");
    case "test-groups-3": return make("블랙박스: 답1, 답2, 답3 / 화이트박스: 답1, 답2, 답3","두 테스트 그룹을 슬래시(/)로 구분해 입력하세요.");
    case "functional-groups-3": return make("기능적 테스트: 답1, 답2, 답3\n구조적 테스트: 답1, 답2, 답3","기능적 테스트와 구조적 테스트의 보기 기호를 각각 한 줄씩 입력하세요.");
    case "pairs-4": return make("계층1, 단위1, 계층2, 단위2, 계층3, 단위3, 계층4, 단위4","①~④ 각각 계층명과 데이터 단위를 한 쌍으로, 순서대로 쉼표로 구분하세요.");
    case "line-code": return make("줄 번호, 수정한 코드 전체","① 오류가 있는 줄 번호, ② 수정 코드 전체를 쉼표로 구분해 입력하세요.");
    case "sql": return make("SQL문 전체를 입력하세요.","요구사항에 맞는 SQL문 전체를 작성하세요.");
    case "code": return make("빈칸에 들어갈 코드","빈칸에 들어갈 코드나 계산식만 입력하세요.");
    case "formula": return make("수식을 입력하세요.","괄호와 연산 기호를 포함한 수식을 작성하세요.");
    case "output": return make("실행 결과를 그대로 입력하세요.","숫자·문자·공백·줄바꿈을 실제 출력 결과와 동일하게 입력하세요.");
    default: return make("정답을 입력하세요.","");
  }
}
