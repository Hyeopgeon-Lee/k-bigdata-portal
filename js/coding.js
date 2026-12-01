import {renderSQLProblem} from './sql-grid-view.mjs?v=20261201-sql-grid-v1';
import {quizNavigation,quizHeading,quizFeedback,scrollToQuizAnswer,mountQuizDisclosure} from "./quiz-unified.js?v=20261112-answer-focus-1";
import {createQuestionBrowser} from "./question-browser.js?v=20261201-cleanup-2";
import {createLearningProgressStore} from "./learning-list-progress.mjs?v=20261201-cleanup-2";
import {bindReview,reviewControls,gradeLabels} from "./coding-review.js?v=20261201-cleanup-2";
import {mountCodingDashboard} from "./coding-dashboard.mjs?v=20261201-cleanup-2";
import {learningLocal as localStorage, learningSession as sessionStorage} from "./learning-storage.mjs";
import {debounceCloudDraft,fetchCloudDraft} from "./learning-activity.mjs?v=20261201-cleanup-2";
import {codingIndex as codingProblems} from "../data/coding-index.js?v=20261201-sql-v1";
import {getUbuntuRelatedOptions} from "../data/coding-ubuntu-command-reference.js?v=20261111-command-options-1";
import {learningReportUrl} from "./learning-report.js?v=20261201-cleanup-2";
import {mountPythonJudge,mountCJudge,mountJavaJudge,mountSQLJudge} from "./python-judge-ui.mjs?v=20261201-wasm-cache-v1";
import {fetchLatestSQLAnswer,sqlPracticeHelp} from "./sql-judge-record.mjs?v=20261201-cleanup-2";
import {fetchLatestJavaAnswer,javaPracticeHelp} from "./java-judge-record.mjs?v=20261201-cleanup-2";
import {fetchLatestCAnswer,cPracticeHelp} from "./c-judge-record.mjs?v=20261201-cleanup-2";
import {fetchLatestPythonAnswer,pythonPracticeHelp} from "./python-judge-record.mjs?v=20261201-cleanup-2";
const loadedLanguages=new Map();
let lsOptionRows=[];
async function loadLanguage(language){
 if(loadedLanguages.has(language))return loadedLanguages.get(language);
 const promise=(async()=>{
  const sample=language==="linux"?[]:(await import("../data/coding-samples.js?v=20261111-ubuntu-vim-only-2")).codingProblems.filter(p=>p.language===language);
  let full=[];
  if(language==="java")full=(await import("../data/coding-java-98.js?v=20261130-beginner-1")).javaProblems;
  if(language==="c"){const [f,a]=await Promise.all([import("../data/coding-c-foundations.js?v=20261130-beginner-1"),import("../data/coding-c-advanced.js?v=20261130-beginner-1")]);full=[...f.cFoundationProblems,...a.cAdvancedProblems];}
  if(language==="python"){const [f,a]=await Promise.all([import("../data/coding-python-foundations.js?v=20261130-beginner-1"),import("../data/coding-python-advanced.js?v=20261130-beginner-1")]);full=[...f.pythonFoundationProblems,...a.pythonAdvancedProblems];}
  if(language==="sql"){full=(await import("../data/coding-sql-foundations.js?v=20261201-sql-v1")).sqlProblems;}
  if(language==="linux"){full=(await import("../data/coding-ubuntu-ppt.js?v=20261111-vim-reference-1")).ubuntuPptProblems;lsOptionRows=full.find(p=>p.id==="LINUX-004")?.commandParts||[];}
  const byId=new Map([...sample,...full].map(q=>[q.id,q]));
  for(const q of codingProblems.filter(q=>q.language===language)){const detail=byId.get(q.id);if(!detail)throw Error("문제 상세 누락: "+q.id);Object.assign(q,detail);}
 })().catch(e=>{loadedLanguages.delete(language);throw e;});
 loadedLanguages.set(language,promise);return promise;
}

// PPT 3장에 실제 수록된 Vim 명령·키 조작만 안내합니다.
const vimReferenceRows = [
  [
    "실행",
    "vim 파일명",
    "터미널에서 파일을 열거나 새 파일 편집을 시작합니다. 예: vim memo.txt"
  ],
  [
    "입력 모드",
    "i / a",
    "i: 커서 위치부터 입력, a: 커서 다음 위치부터 입력"
  ],
  [
    "입력 모드",
    "o / O",
    "o: 현재 줄 아래에 새 줄, O: 현재 줄 위에 새 줄 생성 후 입력"
  ],
  [
    "모드 전환",
    "Esc",
    "입력 모드를 끝내고 일반 모드로 돌아갑니다."
  ],
  [
    "저장",
    ":w",
    "파일을 저장하고 Vim 편집 상태를 유지합니다. Enter로 실행"
  ],
  [
    "종료",
    ":q",
    "수정된 내용이 없을 때 Vim을 종료합니다. Enter로 실행"
  ],
  [
    "종료",
    ":q!",
    "변경 내용을 저장하지 않고 종료합니다. Enter로 실행"
  ],
  [
    "저장·종료",
    ":wq",
    "변경 내용을 저장한 뒤 Vim을 종료합니다. Enter로 실행"
  ],
  [
    "행 이동",
    "0 / $",
    "현재 줄의 맨 앞 / 맨 끝으로 이동합니다."
  ],
  [
    "행 이동",
    ":행번호",
    "지정한 줄로 이동합니다. 예: :2 입력 후 Enter"
  ],
  [
    "삭제",
    "x / dd",
    "x: 현재 글자 삭제, dd: 커서가 있는 줄 전체 삭제"
  ],
  [
    "실행 취소",
    "u",
    "직전에 수행한 편집 명령을 취소합니다."
  ],
  [
    "복사·붙여넣기",
    "yy / p / P",
    "yy: 현재 줄 복사, p: 아래에 붙여넣기, P: 위에 붙여넣기"
  ],
  [
    "검색",
    "/문자열 / n",
    "/문자열: 아래 방향 검색 후 Enter, n: 같은 방향 다음 검색"
  ],
  [
    "치환",
    ":%s/기존/새값/g",
    "문서 전체에서 일치하는 모든 문자열을 바꿉니다. 예: :%s/linux/Linux/g"
  ],
  [
    "행 번호",
    ":set nu / :set nonu",
    "줄 번호를 표시하거나 숨깁니다. Enter로 실행"
  ]
];

const $ = selector => document.querySelector(selector);
const labels = {java:"Java", c:"C언어", python:"Python", sql:"SQL", linux:"Ubuntu"};
const targets = {java:100, c:100, python:100, sql:100, linux:50};
const DONE_KEY = "kbigdata:coding:done:v1";
const DRAFT_PREFIX = "kbigdata:coding:draft:v1:";
const AUTOCOMPLETE_KEY = "kbigdata:coding:autocomplete:v1";
const LANGUAGE_KEY = "kbigdata:coding:last-language:v1";
// Language selection is a UI preference, not a learning record: it works without login.
function getPreferredLanguage() {
  try {
    const value = window.localStorage.getItem(LANGUAGE_KEY);
    return value === "all" || Object.prototype.hasOwnProperty.call(labels, value) ? value : null;
  } catch { return null; }
}
function savePreferredLanguage(value) {
  try { window.localStorage.setItem(LANGUAGE_KEY, value || "all"); } catch { /* Storage disabled */ }
}
const getSafe = (key, fallback = "") => {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
};
const setSafe = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* Private browsing or storage full */ }
};
const knownIds = new Set(codingProblems.map(p => p.id));
let doneIds = new Set();
let codingProgress;
const hasLocalDone=id=>!(/^(PY|C|JAVA|SQL)-/.test(String(id)))&&doneIds.has(id);
try {
  const saved = JSON.parse(getSafe(DONE_KEY, "[]"));
  if (Array.isArray(saved)) doneIds = new Set(saved.filter(id => knownIds.has(id)));
} catch { doneIds = new Set(); }

// The first visit is OFF. Subsequent visits restore this browser's opt-in.
let autocompleteEnabled = getSafe(AUTOCOMPLETE_KEY, "off") === "on";
const autocompleteToggle = $("#coding-autocomplete-toggle");
const autocompleteStatus = $("#coding-autocomplete-status");
autocompleteToggle.checked = autocompleteEnabled;
function refreshAutocompleteStatus() {
  autocompleteStatus.textContent = autocompleteEnabled ? "켜짐" : "꺼짐";
}
refreshAutocompleteStatus();
autocompleteToggle.addEventListener("change", () => {
  if (!codeEditor) {
    autocompleteToggle.checked = autocompleteEnabled;
    return;
  }
  autocompleteEnabled = autocompleteToggle.checked;
  codeEditor.setAutocompleteEnabled(autocompleteEnabled);
  setSafe(AUTOCOMPLETE_KEY, autocompleteEnabled ? "on" : "off");
  refreshAutocompleteStatus();
});

const requestedId = new URLSearchParams(location.search).get("id");
const preferredLanguage = getPreferredLanguage();
// Explicit problem links take precedence, without overwriting the last selected filter.
let current = codingProblems.find(q => q.id === requestedId) ||
  codingProblems.find(q => q.language === preferredLanguage) || codingProblems[0];
// A shared question link opens with the selected problem before the long list on phones.
document.body.classList.toggle("coding-direct-link", Boolean(requestedId && current.id === requestedId));
let codeEditor = null;
let language = current.language;
let query = "";
let topicFilter = "all";
let levelFilter = "all";
let listPage = 0;
const PAGE_SIZE = 10;
function refreshFilters() {
  const topics = [...new Set(codingProblems.filter(q=>q.language===language).map(q=>q.topic))];
  const topicControl=$("#coding-topic-filter");
  topicControl.replaceChildren();
  const all=new Option("단원 전체","all");
  topicControl.add(all);
  topics.forEach(t=>topicControl.add(new Option(t,t)));
  topicControl.value=topics.includes(topicFilter)?topicFilter:"all";
  topicFilter=topicControl.value;
  $("#coding-level-filter").value=levelFilter;
}

function matching() {
  return codingProblems.filter(q => q.language === language &&
    (topicFilter==="all" || q.topic===topicFilter) &&
    (levelFilter==="all" || q.level===levelFilter) &&
    (!query || (q.id+" "+q.title+" "+q.statement+" "+q.topic+" "+q.level).toLocaleLowerCase().includes(query))
  );
}
function updateSummary() {
  $("#coding-available").textContent = codingProblems.length + "문제";
  $("#coding-completed").textContent = (codingProgress
   ? codingProblems.filter(q=>["done","local"].includes(codingProgress.get(q.id).kind)).length
   : [...doneIds].filter(hasLocalDone).length) + "문제";
  document.querySelectorAll("#coding-language button").forEach(button => {
    const lang = button.dataset.lang;
    const number = codingProblems.filter(q => q.language === lang).length;
    button.setAttribute("aria-pressed", String(language === lang));
    button.querySelector("span").textContent = number + "문제";
  });
}
function listQuestions(syncPage=false) {
  const list = $("#coding-questions");
  list.replaceChildren();
  const items = matching();
  $(".coding-detail").hidden=!items.length;
  if(syncPage){
    const position=items.findIndex(q=>q.id===current.id);
    if(position>=0)listPage=Math.floor(position/PAGE_SIZE);
  }
  listPage=Math.min(Math.max(0,listPage),Math.max(0,Math.ceil(items.length/PAGE_SIZE)-1));
  const pageCount=Math.ceil(items.length/PAGE_SIZE);
  $("#coding-list-count").textContent = items.length + "개 공개";
  $("#coding-match-count").textContent = labels[language] + " · " + items.length + "개 결과";
  $("#coding-page-label").textContent = items.length ? (listPage+1)+" / "+pageCount+"페이지" : "검색 결과 없음";
  $("#coding-page-prev").disabled = listPage===0;
  $("#coding-page-next").disabled = listPage>=pageCount-1;
  if(!items.length) {
    const li=document.createElement("li");
    li.className="coding-empty";
    li.textContent="일치하는 공개 문제가 없습니다.";
    list.append(li);
    return;
  }
  items.slice(listPage*PAGE_SIZE,(listPage+1)*PAGE_SIZE).forEach(q=>{
    const li=document.createElement("li");
    const link=document.createElement("a");
    link.href=currentProblemLink(q);
    if(q.id===current.id)link.setAttribute("aria-current","page");
    const title=document.createElement("strong");
    title.textContent=q.title;
    const subtitle=document.createElement("small");
    const recorded=codingProgress?.get(q.id);
    subtitle.textContent=q.id+" · "+q.level+(recorded?" · "+recorded.text:(hasLocalDone(q.id)?" · 이 기기 완료 기록":""));
    if(recorded?.kind==="done"||hasLocalDone(q.id))subtitle.className="coding-done";
    link.append(title,subtitle);
    link.addEventListener("click",event=>{
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      document.body.dataset.codingView="question";
      showQuestion(q);
      if(matchMedia("(max-width:800px)").matches)$("#coding-title").focus();

    });
    li.append(link);
    list.append(li);
  });
}
function resetReveal(id, buttonId) {
  $(id).hidden = true;
  $(buttonId).setAttribute("aria-expanded","false");
}
function updateUbuntuGuide(q) {
  const isUbuntu = q.language === "linux", isSQL=q.language==="sql";
  const guide = isUbuntu ? q : null;
  document.body.classList.toggle("coding-ubuntu-mode",isUbuntu);
  document.body.classList.toggle("coding-ubuntu-terminal-demo",isUbuntu);
  $("#coding-work-heading").textContent = isUbuntu ? "명령어 직접 작성" : isSQL?"SQL 직접 작성":"직접 코딩하기";
  $("#coding-input-label").textContent = isUbuntu ? "초기 실행 환경" : isSQL?"초기 테이블":"입력 예제";
  $("#coding-output-label").textContent = isUbuntu ? "예상 실행 결과" : isSQL?(q.kind==="SELECT"?"예상 조회 결과":"변경 후 테이블"):"출력 예제";
  $("#coding-answer-button").textContent = isUbuntu ? "정답 명령어 및 해설" : "정답과 줄별 주석";
  $("#coding-answer-heading").textContent = isUbuntu ? "정답 명령어" : isSQL?"정답 SQL":"정답 코드와 한 줄 주석";
  $("#coding-overall-explanation h3").textContent = isUbuntu ? "Vim 조작 순서" : "전체 해설";
  $("#coding-copy").textContent = isUbuntu ? "명령어 복사" : isSQL?"SQL 복사":"주석 없는 코드 복사";
  $("#coding-copy-tip").textContent = ({
    c:"복사한 C 코드를 vim에 붙여 넣어 직접 주석을 작성하고, 터미널에서 gcc 또는 make로 컴파일해 확인하세요.",
    java:"Java 코드를 IntelliJ에서 실행하며 각 줄이 어떤 역할을 하는지 주석으로 설명해 보세요.",
    python:"Python 코드를 VS Code, PyCharm 또는 터미널에서 실행하며 각 줄에 직접 주석을 달아 보세요.",
    sql:"SQLite 기준으로 SQL을 실행해 조회 또는 변경 후 테이블을 확인하세요.",
    linux:Array.isArray(q.vimSteps) ? "터미널 명령어를 한 줄씩 실행하고, 아래 'Vim 조작 순서'의 키 입력을 따라 하세요." : "Ubuntu 터미널에서 명령어를 한 줄씩 실행하고 결과를 확인하세요."
  })[q.language];
  $("#coding-editor").placeholder = isUbuntu ? "Ubuntu 터미널에서 사용할 명령어를 직접 작성해 보세요." : isSQL?"SQL 문장 하나를 작성하세요.":"여기에 스스로 정답을 작성해 보세요.";
  $("#coding-answer-note").hidden = isUbuntu||isSQL;
  $("#coding-trace-button").hidden = isUbuntu||isSQL;
  // Ubuntu concepts have their own section; Vim keystrokes are shown only once.
  $("#coding-overall-explanation").hidden = isUbuntu ? !Array.isArray(q.vimSteps) || !q.vimSteps.length : !q.explanation;
  $("#coding-ubuntu-guide").hidden = !isUbuntu;
  if(!isUbuntu) return;
  $("#coding-code").textContent = guide.code;
  $("#coding-ubuntu-concept-text").textContent = guide.explanation || "";
  $("#coding-ubuntu-concept").hidden = !guide.explanation;
  $("#coding-ubuntu-verify").textContent = guide.verification || "";
  // If the answer already contains the checking command, do not print it twice.
  const enteredLines = new Set(String(guide.code || "").split(/[\n;]/).map(line=>line.trim()).filter(Boolean));
  const checkLines = String(guide.verification || "").split(/[\n;]/).map(line=>line.trim()).filter(Boolean);
  const checkAlreadyIncluded = checkLines.length > 0 && checkLines.every(line=>enteredLines.has(line));
  $("#coding-ubuntu-verification").hidden = !checkLines.length || checkAlreadyIncluded;
  // Avoid repeating the same Vim procedure below the verification command.
  $("#coding-ubuntu-verify-note").textContent = guide.verificationDetail || "";
  $("#coding-ubuntu-verify-note").hidden = !$("#coding-ubuntu-verify-note").textContent;
  $("#coding-ubuntu-mistake").textContent = guide.commonMistake;
  // Include the same ls reference table whenever ls appears in an answer or a verification command.
  // LINUX-004 already presents this complete table as its main command explanation.
  const usesLs = /\bls\b/.test([guide.code || "",guide.verification || ""].join("\n"));
  const showLsOptions = usesLs && guide.id !== "LINUX-004" && lsOptionRows.length > 0;
  $("#coding-ubuntu-ls-options").open = false;
  $("#coding-ubuntu-ls-options").hidden = !showLsOptions;
  const lsTbody = $("#coding-ubuntu-ls-option-rows");
  lsTbody.replaceChildren();
  if (showLsOptions) {
    for (const part of lsOptionRows) {
      const row = document.createElement("tr");
      for (const value of [part.token,part.meaning,part.example || "—"]) {
        const td = document.createElement("td");
        td.textContent = value;
        row.append(td);
      }
      lsTbody.append(row);
    }
  }
  const isVimTask = Array.isArray(guide.vimSteps) && guide.vimSteps.length > 0;
  // Vim operations belong to one common reference table, not the general option table.
  const vimKey = /^(?:vim(?:\s|$)|i$|a$|o$|Esc$|dd$|:(?:wq|w|q|[0-9]+|%s))/i;
  const parts = isVimTask ? guide.commandParts.filter(part => !vimKey.test(part.token)) : guide.commandParts;
  $("#coding-ubuntu-parts-heading").textContent = guide.optionGuideHeading || "정답 명령어 구성";
  $("#coding-ubuntu-parts-heading").hidden = parts.length === 0;
  $("#coding-ubuntu-parts-wrap").hidden = parts.length === 0;
  const tbody = $("#coding-ubuntu-parts");
  const showExamples = parts.some(part => Boolean(part.example));
  $("#coding-ubuntu-example-head").hidden = !showExamples;
  tbody.replaceChildren();
  for(const part of parts){
    const row=document.createElement("tr");
    const columns = showExamples ? [part.token,part.meaning,part.example || "—"] : [part.token,part.meaning];
    for(const val of columns){
      const td=document.createElement("td");
      td.textContent=val;
      row.append(td);
    }
    tbody.append(row);
  }
  // Compare only relevant alternative usage forms; never repeat the answer's own option.
  // The source catalogue contains commands/options already present in the PPT lessons.
  const currentOptions = new Set((guide.commandParts || []).map(part=>String(part.token).trim()));
  const exactAnswers = new Set(String(guide.code || "").split(/[\n;]/).map(line=>line.trim()).filter(Boolean));
  const relatedRows = getUbuntuRelatedOptions(guide).filter(part=>{
    if(exactAnswers.has(part.example) || exactAnswers.has(part.usage)) return false;
    if(part.command === "chmod"){
      const numeric = part.usage.match(/^chmod\s+(\d{3})\b/);
      if(numeric && currentOptions.has(numeric[1])) return false;
      if(/LINUX-02[67]$/.test(guide.id) && !/^(?:chmod 640|chmod u-w|chmod g\+wx)/.test(part.usage)) return false;
    }
    if(part.command === "echo"){
      if(/LINUX-03[23]$/.test(guide.id)) return /\s(?:>|>>)\s/.test(part.usage);
      if(guide.id === "LINUX-031") return part.usage === "echo 문자열";
      if(guide.id === "LINUX-029") return part.usage === "echo 문자열";
    }
    // A one-form reference repeats the primary command explanation without adding a comparison.
    const variants = getUbuntuRelatedOptions(guide).filter(other=>other.command===part.command);
    return variants.length > 1;
  });
  $("#coding-ubuntu-related-options").hidden = relatedRows.length === 0;
  const relatedBody = $("#coding-ubuntu-related-rows");
  relatedBody.replaceChildren();
  for (const part of relatedRows) {
    const row = document.createElement("tr");
    for (const value of [part.usage,part.meaning,part.example]) {
      const td = document.createElement("td");
      td.textContent = value;
      row.append(td);
    }
    relatedBody.append(row);
  }
  $("#coding-ubuntu-vim-reference").hidden = !isVimTask;
  $("#coding-ubuntu-vim-reference").open = false;
  const vimRows = $("#coding-ubuntu-vim-rows");
  vimRows.replaceChildren();
  if(isVimTask){
    for(const [group,key,meaning] of vimReferenceRows){
      const tr=document.createElement("tr");
      for(const value of [group,key,meaning]){
        const td=document.createElement("td");
        td.textContent=value;
        tr.append(td);
      }
      vimRows.append(tr);
    }
  }
}


function renderExtraExamples(q) {
  const section = $("#coding-extra-examples");
  const list = $("#coding-extra-examples-list");
  const examples = Array.isArray(q.examples) ? q.examples : [];
  list.replaceChildren();
  section.hidden = examples.length === 0;
  if (!examples.length) return;
  for (const [index, example] of examples.entries()) {
    const item = document.createElement("div");
    item.className = "coding-extra-example";
    const heading = document.createElement("h4");
    heading.textContent = "예제 " + (index + 2);
    const io = document.createElement("div");
    io.className = "coding-io";
    for (const [label, content] of [["입력", example.input], ["출력", example.output]]) {
      const cell = document.createElement("div");
      const caption = document.createElement("b");
      caption.textContent = label;
      const value = document.createElement("pre");
      value.textContent = content;
      cell.append(caption, value);
      io.append(cell);
    }
    const reason = document.createElement("p");
    reason.className = "coding-example-reason";
    reason.textContent = example.reason || "";
    item.append(heading, io, reason);
    list.append(item);
  }
}

// Keep executable answers behind the explicit answer-reveal button.
function visibleUbuntuConsole(q, transcript, expected=false) {
  if (q.language !== "linux") return String(transcript);
  const answerLines = new Set(q.code.split("\n").map(line => line.trim()));
  return String(transcript).split("\n").map(line => {
    const match = line.match(/^(student@ubuntu:[^\n$]*\$\s*)(.*)$/);
    if (!match) return line;
    const entered = match[2].trim();
    if (!entered || entered === "[명령어 입력]") return line;
    return (expected || answerLines.has(entered)) ? match[1] + "[명령어 입력]" : line;
  }).join("\n");
}

// A highlighted placeholder is rendered safely, without interpreting markup.
function renderConsoleText(pre, transcript, isUbuntu) {
  if (!isUbuntu) { pre.textContent = transcript; return; }
  const sections = transcript.split("[명령어 입력]");
  pre.replaceChildren();
  sections.forEach((section, index) => {
    pre.append(document.createTextNode(section));
    if (index < sections.length - 1) {
      const marker = document.createElement("span");
      marker.className = "ubuntu-command-placeholder";
      marker.textContent = "[명령어 입력]";
      pre.append(marker);
    }
  });
}

// One shared DOM structure for navigation, heading, classification and actions.
document.getElementById("coding-quiz-nav").innerHTML=quizNavigation({
  listId:"coding-show-list",counterId:"coding-position",jumpId:"coding-answer-jump",count:"1 / 450"
});
document.getElementById("coding-quiz-heading").innerHTML=quizHeading({
  title:"문제 불러오는 중",titleId:"coding-title",
  badges:[{id:"coding-id",label:"JAVA-001"},{id:"coding-level",label:"입문"},{id:"coding-topic",label:"출력"}],
  actions:[
    {id:"coding-share-button",tone:"share",label:"문제 공유",ariaLabel:"현재 문제 공유"},
    {id:"coding-link-button",tone:"copy",label:"링크 복사",ariaLabel:"현재 문제 링크 복사"},
    {id:"coding-report-button",tone:"report",label:"오류 신고",href:"help.html",ariaLabel:"현재 문제 오류 신고"}
  ]
});
mountQuizDisclosure(document.getElementById("coding-answer"),{title:"해설",open:true});
let codingAttemptId, codingStartedAt=Date.now(), codingHintUsed=false,codingSolutionUsed=false;
const pythonJudge=mountPythonJudge({getQuestion:()=>current,getCode:()=>$("#coding-editor").value,getContext:()=>({elapsedSeconds:(Date.now()-codingStartedAt)/1000,usedHint:codingHintUsed,usedSolution:codingSolutionUsed}),onSaved:()=>{void codingProgress?.refresh();}});
const cJudge=mountCJudge({getQuestion:()=>current,getCode:()=>$("#coding-editor").value,getContext:()=>({elapsedSeconds:(Date.now()-codingStartedAt)/1000,usedHint:codingHintUsed,usedSolution:codingSolutionUsed}),onSaved:()=>{void codingProgress?.refresh();}});
const javaJudge=mountJavaJudge({getQuestion:()=>current,getCode:()=>$("#coding-editor").value,getContext:()=>({elapsedSeconds:(Date.now()-codingStartedAt)/1000,usedHint:codingHintUsed,usedSolution:codingSolutionUsed}),onSaved:()=>{void codingProgress?.refresh();}});
const sqlJudge=mountSQLJudge({getQuestion:()=>current,getCode:()=>$("#coding-editor").value,getContext:()=>({elapsedSeconds:(Date.now()-codingStartedAt)/1000,usedHint:codingHintUsed,usedSolution:codingSolutionUsed}),onSaved:()=>{void codingProgress?.refresh();}});
const autoLanguage=q=>["python","c","java","sql"].includes(q?.language);
const activeJudge=()=>current?.language==="sql"?sqlJudge:current?.language==="java"?javaJudge:current?.language==="c"?cJudge:pythonJudge;
const helpStatus=()=>$(current?.language==="sql"?"#sql-help-status":current?.language==="java"?"#java-help-status":current?.language==="c"?"#c-help-status":"#python-help-status");
const practiceHelp=(q,kind=null)=>q.language==="sql"?sqlPracticeHelp(q.id,kind):q.language==="java"?javaPracticeHelp(q.id,kind):q.language==="c"?cPracticeHelp(q.id,kind):pythonPracticeHelp(q.id,kind);
let dashboard, reviewSession=false;
let answerHighlighterPromise;
let questionRequest=0,helpPending=false;
const pythonHelpButtons=()=>[$("#coding-hint-button"),$("#coding-answer-button"),$("#coding-trace-button")];
function showHelpState(){
 helpStatus().textContent=codingSolutionUsed?"이 문제의 정답 열람 이력이 있어 통과하면 정답 참고 해결로 기록됩니다.":codingHintUsed?"힌트·풀이 추적 열람 이력이 있어 통과하면 힌트 활용 해결로 기록됩니다.":"도움 없이 통과하면 자기 해결입니다. 정답만 열람해도 새 풀이 기록은 추가되지 않습니다.";
}
function mergeHelp(h){codingHintUsed ||= h.usedHint;codingSolutionUsed ||= h.usedSolution;showHelpState();}
async function permitPythonHelp(kind,selector){
 if(!autoLanguage(current)||!$(selector).hidden)return true;
 const q=current,request=questionRequest,identity=globalThis.portalVerifiedUserId;
 if(helpPending)return false;
 // Read-only accounts retain access to content, but cannot submit attempts.
 if(!globalThis.portalLearning?.write)return true;
 if((kind==="solution"?codingSolutionUsed:codingHintUsed))return true;
 helpPending=true;activeJudge().setHelpBusy(true);pythonHelpButtons().forEach(b=>b.disabled=true);
 helpStatus().textContent="열람 이력을 서버에 저장하는 중…";
 try{
  const h=await practiceHelp(q,kind);
  if(request!==questionRequest||current?.id!==q.id||identity!==globalThis.portalVerifiedUserId)return false;
  mergeHelp(h);return true;
 }catch{
  if(request===questionRequest)helpStatus().textContent="열람 이력을 저장하지 못했습니다. 연결을 확인하고 다시 눌러 주세요.";
  return false;
 }finally{
  if(request===questionRequest){helpPending=false;activeJudge().setHelpBusy(false);pythonHelpButtons().forEach(b=>b.disabled=false);}
 }
}
async function showQuestion(q) {
  if(!q)return;
  const request=++questionRequest;pythonJudge.reset();cJudge.reset();javaJudge.reset();sqlJudge.reset();helpPending=false;pythonHelpButtons().forEach(b=>b.disabled=false);
  if(document.body.dataset.codingView!=="question"){current=q;listQuestions();return;}
  browserEntry?.enterDetail(q.id,entrySet||matching(),reviewSession?"review":"bank");
  try{await loadLanguage(q.language);}
  catch{if(request===questionRequest)$("#coding-title").textContent="문제 데이터를 불러오지 못했습니다. 다시 선택하세요.";return;}
  if(request!==questionRequest||document.body.dataset.codingView!=="question")return;
  queueMicrotask(()=>ensureCodingEditor());
  codingStartedAt=Date.now();codingHintUsed=false;codingSolutionUsed=false;
  codingAttemptId=autoLanguage(q)?null:(reviewSession?"":getSafe("coding-attempt-"+q.id))||crypto.randomUUID();
  if(!autoLanguage(q)&&!reviewSession)setSafe("coding-attempt-"+q.id,codingAttemptId);
  if (!q) return;
  current = q;
  if(language!==q.language){language=q.language;refreshFilters();}
  language = q.language;
  const url = new URL(location.href);
  url.searchParams.set("id", q.id);
  history.replaceState(history.state, "", url);
  $("#coding-report-button").href = learningReportUrl("coding",q,labels[q.language] + " · " + q.title);
  $("#coding-id").textContent = q.id;
  $("#coding-level").textContent = q.level;
  $("#coding-topic").textContent = q.topic;
  $("#coding-title").textContent = q.title;
  $("#coding-statement").textContent = q.statement;
  renderConsoleText($("#coding-input"),q.language==="java" && q.inputDisplay ? q.inputDisplay : visibleUbuntuConsole(q,q.input),q.language==="linux");
  renderConsoleText($("#coding-output"),visibleUbuntuConsole(q,q.output,true),q.language==="linux");
  const sql=q.language==="sql",io=$(".coding-io"),sqlInput=$("#coding-sql-input"),sqlOutput=$("#coding-sql-output");
  io.classList.toggle("coding-io--sql",sql);
  $("#coding-input").hidden=sql;$("#coding-output").hidden=sql;
  sqlInput.hidden=!sql;sqlOutput.hidden=!sql;
  if(sql){
    io.classList.toggle("coding-io--sql-compact",q.kind==="SELECT"&&q.tables.length===1&&q.schema[q.tables[0]].columns.length<=6&&q.tests[0].expected.result.columns.length<=3);
    renderSQLProblem(q,sqlInput,sqlOutput);
  }else{
    io.classList.remove("coding-io--sql-compact");sqlInput.replaceChildren();sqlOutput.replaceChildren();
  }
  const ubuntuOutputNote = $("#coding-ubuntu-output-note");
  ubuntuOutputNote.textContent = q.language === "linux" ? (q.outputNote || "") : "";
  ubuntuOutputNote.hidden = !ubuntuOutputNote.textContent;
  renderExtraExamples(q);
  $("#coding-editor").value = autoLanguage(q)?"":getSafe(DRAFT_PREFIX + q.id);
  $(".coding-notice").textContent=autoLanguage(q)?"코드를 작성한 뒤 코드 실행 버튼을 누르면 즉시 자동 채점합니다. 제출 전 코드는 브라우저에 저장하지 않습니다.":"직접 작성한 답을 정답·해설과 비교한 뒤 내 풀이 결과를 선택하세요.";
  pythonJudge.reset(q.language==="python");cJudge.reset(q.language==="c");javaJudge.reset(q.language==="java");sqlJudge.reset(q.language==="sql");
  if(autoLanguage(q)){
    const identity=globalThis.portalVerifiedUserId;
    helpStatus().textContent="열람 이력을 확인하는 중…";
    // Prevent revealing help or running while the account's existing flags are being loaded.
    helpPending=true;activeJudge().setHelpBusy(true);pythonHelpButtons().forEach(b=>b.disabled=true);
    void practiceHelp(q).then(h=>{
      if(request===questionRequest&&identity===globalThis.portalVerifiedUserId&&helpPending)mergeHelp(h);
    }).catch(()=>{
      if(request===questionRequest)helpStatus().textContent="열람 이력을 확인하지 못했습니다. 제출 시 서버 기록을 다시 확인합니다.";
    }).finally(()=>{if(request===questionRequest){helpPending=false;activeJudge().setHelpBusy(false);pythonHelpButtons().forEach(b=>b.disabled=false);}});
  }else helpStatus().textContent="";
  if(!$("#coding-editor").value){
    const questionId=q.id;
    const restore=q.language==="sql"?fetchLatestSQLAnswer(questionId):q.language==="java"?fetchLatestJavaAnswer(questionId):q.language==="c"?fetchLatestCAnswer(questionId):q.language==="python"?fetchLatestPythonAnswer(questionId):fetchCloudDraft("coding",questionId);
    void restore.then(text=>{
      if(!text||request!==questionRequest||current.id!==questionId||$("#coding-editor").value)return;
      $("#coding-editor").value=text;
      if(codeEditor)codeEditor.setContent(text,current.language,current.language==="linux"?"Ubuntu 명령어 입력":"직접 코딩하기");
    }).catch(()=>{});
  }
  $("#coding-hint-text").textContent = q.hint;
  $("#coding-code").textContent = q.code;
  const answerFrame = $("#coding-code").closest(".coding-code");
  const answerFiles = {java:"Main.java",c:"main.c",python:"main.py",sql:"query.sql"};
  answerFrame.classList.toggle("coding-code--ide", Boolean(answerFiles[q.language]));
  if (answerFiles[q.language]) answerFrame.dataset.filename = answerFiles[q.language];
  else delete answerFrame.dataset.filename;
  const vimSteps = q.language === "linux" && Array.isArray(q.vimSteps) ? q.vimSteps : [];
  const vimList = $("#coding-vim-explanation-list");
  vimList.replaceChildren();
  for(const step of vimSteps){
    const item = document.createElement("li");
    item.textContent = step;
    vimList.append(item);
  }
  vimList.hidden = vimSteps.length === 0;
  $("#coding-explanation").textContent = q.explanation || "";
  $("#coding-explanation").hidden = q.language === "linux" || vimSteps.length > 0;
  $("#coding-explanation").style.whiteSpace = q.language === "linux" ? "pre-line" : "";
  updateUbuntuGuide(q);
  codeEditor?.setContent($("#coding-editor").value, q.language, $("#coding-editor").placeholder);
  const tbody = $("#coding-trace-rows");
  tbody.replaceChildren();
  (q.trace || []).forEach(row => {
    const tr = document.createElement("tr");
    row.forEach(cellValue => {
      const td = document.createElement("td");
      td.textContent = cellValue;
      tr.append(td);
    });
    tbody.append(tr);
  });
  resetReveal("#coding-hint","#coding-hint-button");
  resetReveal("#coding-answer","#coding-answer-button");
  resetReveal("#coding-trace","#coding-trace-button");
  // A trace button is useful only when this question contains real trace rows.
  $("#coding-trace-button").hidden = !Array.isArray(q.trace) || !q.trace.some(row=>Array.isArray(row)&&row.some(value=>String(value??"").trim()));
  $("#coding-feedback").textContent = "";
  $("#coding-share-status").textContent = "";
  const items=entrySet||matching(), index=items.findIndex(item=>item.id===q.id);
  $("#coding-answer-button").textContent="정답·해설 보기";
  $("#coding-prev-button").disabled=index<=0;
  $("#coding-position").textContent=(index+1)+" / "+items.length;
  $("#coding-next-button").textContent=index===items.length-1?"목록으로":"다음 문제";
  const reviewSlot=$("#coding-review-slot");
  reviewSlot.hidden=true;reviewSlot.replaceChildren();delete reviewSlot.dataset.questionId;
  updateSummary();
  listQuestions(true);
}
function reveal(blockId, buttonId) {
  const block = $(blockId), btn = $(buttonId);
  const open = block.hidden;
  block.hidden = !open;
  btn.setAttribute("aria-expanded",String(open));
}
function currentProblemLink(q=current) {
  if (!q) return "";
  const url = new URL("coding.html", location.origin + "/");
  url.searchParams.set("id", q.id);
  return url.href;
}
async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch { /* Try legacy copy for browsers without clipboard permission. */ }
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } finally { area.remove(); }
  if (!ok) throw new Error("클립보드 접근 실패");
}
function setShareStatus(message) {
  $("#coding-share-status").textContent = message;
}
async function shareCurrentProblem() {
  if (!current) return;
  const url = currentProblemLink();
  const title = labels[current.language] + " · " + current.title;
  const preview = String(current.statement || "").replace(/\s+/g," ").slice(0,160);
  const details = { title: title, text: preview, url };
  if (navigator.share && (!navigator.canShare || navigator.canShare(details))) {
    try {
      await navigator.share(details);
      setShareStatus("문제를 공유했습니다.");
      return;
    } catch (error) {
      if (error?.name === "AbortError") return;
    }
  }
  try {
    await copyText(title + "\n" + preview + "\n문제 풀기: " + url);
    setShareStatus("문제 내용과 링크를 복사했습니다.");
  } catch {
    setShareStatus("공유하지 못했습니다. 링크 복사를 다시 시도해 주세요.");
  }
}
async function copyCurrentProblemLink() {
  if (!current) return;
  try {
    await copyText(currentProblemLink());
    setShareStatus("문제 링크를 복사했습니다.");
  } catch {
    setShareStatus("복사할 수 없습니다. 브라우저의 클립보드 권한을 확인해 주세요.");
  }
}
$("#coding-share-button").addEventListener("click", () => { void shareCurrentProblem(); });
$("#coding-link-button").addEventListener("click", () => { void copyCurrentProblemLink(); });
$("#coding-hint-button").addEventListener("click", async () => {const q=current,request=questionRequest;if(!await permitPythonHelp("hint","#coding-hint")||request!==questionRequest||q!==current)return;if($("#coding-hint").hidden)codingHintUsed=true;reveal("#coding-hint","#coding-hint-button");if(autoLanguage(current))showHelpState();});
$("#coding-answer-button").addEventListener("click", async () => {
  const requested=current,request=questionRequest;if(!await permitPythonHelp("solution","#coding-answer")||request!==questionRequest||requested!==current)return;
  reveal("#coding-answer","#coding-answer-button");
  const slot=$("#coding-review-slot"),q=current;
  if (!$("#coding-answer").hidden && q.language !== "linux") {
    answerHighlighterPromise ||= import("./coding-answer-highlight.js?v=20261113-ide-1")
      .catch(error => {console.warn("정답 코드 강조 모듈을 불러오지 못했습니다.",error);return null;});
    void answerHighlighterPromise.then(highlighter => {
      if (highlighter && current?.id === q.id && !$("#coding-answer").hidden) {
        highlighter.renderHighlightedAnswer($("#coding-code"),q.code,q.language);
      }
    });
  }
  if(autoLanguage(q)){if(!$("#coding-answer").hidden)codingSolutionUsed=true;showHelpState();slot.hidden=true;return;}
  slot.hidden=$("#coding-answer").hidden;
  if(slot.hidden||slot.dataset.questionId===q.id)return;
  // Render assessment controls only once. Toggling the solution must not recreate
  // the assessment inputs, repeat bindReview(), or overwrite a selected grade.
  slot.dataset.questionId=q.id;
  slot.innerHTML=quizFeedback({label:"정답·해설 공개",details:"작성한 답안과 비교한 후 내 풀이 결과를 선택하세요."})+reviewControls();
  const key="coding-review-"+q.id;
  bindReview(slot,{bank:"coding",questionId:q.id,clientAttemptId:codingAttemptId,
    get answerText(){return $("#coding-editor").value;},get usedHint(){return codingHintUsed;},get elapsedSeconds(){return Math.max(0,Math.round((Date.now()-codingStartedAt)/1000));},metadata:{language:q.language,hint_tracking:true}},
    reviewSession?"":getSafe(key),(result,attemptId)=>{
      setSafe("coding-attempt-"+q.id,attemptId);
      setSafe(key,result);doneIds.add(q.id);setSafe(DONE_KEY,JSON.stringify([...doneIds]));
      if(current.id===q.id){updateSummary();listQuestions(true);browserEntry?.refresh();}
    });
  if(getSafe(key)&&!reviewSession){
    const retry=document.createElement("button");retry.textContent="다시 풀기";
    retry.onclick=()=>{reviewSession=true;showQuestion(q);};slot.append(retry);
  }
});
$("#coding-trace-button").addEventListener("click", async () => {const request=questionRequest;if(!await permitPythonHelp("hint","#coding-trace")||request!==questionRequest)return;if(autoLanguage(current)&&$("#coding-trace").hidden){codingHintUsed=true;showHelpState();}reveal("#coding-trace","#coding-trace-button");});
$("#coding-editor").addEventListener("input", event => {
  if(autoLanguage(current)){activeJudge().markEdited();return;}
  setSafe(DRAFT_PREFIX + current.id, event.target.value);
  debounceCloudDraft("coding",current.id,event.target.value);
});
function restoreCodingList(){
  questionRequest++;pythonJudge.reset();cJudge.reset();javaJudge.reset();sqlJudge.reset();dashboard?.showBank();reviewSession=false;entrySet=null;
  document.body.dataset.codingView="list";browserEntry.show();
}
function openCodingList(){browserEntry.returnToList();}
$("#coding-show-list").addEventListener("click",openCodingList);
$("#coding-answer-jump").addEventListener("click",()=>scrollToQuizAnswer(document.querySelector(".coding-detail"),{editor:codeEditor}));
function moveCoding(offset) {
  const items=entrySet||matching(),index=items.findIndex(item=>item.id===current.id);
  const next=items[index+offset];
  if (!next) {openCodingList();return;}
  showQuestion(next);
  $("#coding-title").scrollIntoView({block:"start"});
}
$("#coding-prev-button").addEventListener("click",()=>moveCoding(-1));
$("#coding-next-button").addEventListener("click",()=>moveCoding(1));
$("#coding-copy").addEventListener("click", async () => {
  const comment = current.language === "python" ? /\s+#.*$/ : /\s+\/\/.*$/;
  const plainCode = current.language === "linux" ? current.code : current.code.split("\n").map(line => line.replace(comment,"")).join("\n");
  try {
    await navigator.clipboard.writeText(plainCode);
    const includesVim = current.language === "linux" && /(^|\n)\s*vim\s+\S+/.test(plainCode);
    $("#coding-feedback").textContent = includesVim
      ? "Vim 실습 명령어를 복사했습니다. 터미널 명령은 한 줄씩 실행하고 Vim 안에서 안내된 키를 누른 뒤 :wq로 저장·종료하세요."
      : current.language === "linux" ? "정답 명령어를 복사했습니다." : "주석 없는 정답 코드를 복사했습니다.";
  } catch {
    $("#coding-feedback").textContent = "자동 복사를 지원하지 않는 브라우저입니다. 정답 코드를 직접 선택하여 복사해 주세요.";
  }
});
$("#coding-search").addEventListener("input", e => {
  query = e.target.value.trim().toLocaleLowerCase();
  const found = matching();
  if (found.length && !found.some(q => q.id === current.id)) showQuestion(found[0]);
  else listQuestions();
});
document.querySelectorAll("#coding-language button").forEach(button => {
  button.addEventListener("click", () => {
    language = button.dataset.lang;
    query = "";
    topicFilter = "all";
    levelFilter = "all";
    listPage = 0;
    $("#coding-search").value = "";
    refreshFilters();
    browserEntry?.selectCategory(language);
    const first = codingProblems.find(q => q.language === language);
    if (first) showQuestion(first);
  });
});
$("#coding-topic-filter").addEventListener("change",event=>{
  topicFilter=event.target.value;
  listPage=0;
  const first=matching()[0];
  if(first)showQuestion(first);
  else listQuestions();
});
$("#coding-level-filter").addEventListener("change",event=>{
  levelFilter=event.target.value;
  listPage=0;
  const first=matching()[0];
  if(first)showQuestion(first);
  else listQuestions();
});
$("#coding-page-prev").addEventListener("click",()=>{
  listPage=Math.max(0,listPage-1);listQuestions();
});
$("#coding-page-next").addEventListener("click",()=>{
  listPage++;listQuestions();
});
// Native textarea fallback remains usable if the CDN is unreachable or blocked.
const nativeEditor = $("#coding-editor");
function notifyNativeEdit() {
  nativeEditor.dispatchEvent(new Event("input", {bubbles:true}));
}
nativeEditor.addEventListener("keydown", event => {
  if (codeEditor || (event.key !== "Tab" && event.key !== "Enter")) return;
  const start = nativeEditor.selectionStart, end = nativeEditor.selectionEnd;
  const value = nativeEditor.value;
  if (event.key === "Enter") {
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const spaces = value.slice(lineStart, start).match(/^[ \t]*/)?.[0] || "";
    event.preventDefault();
    nativeEditor.setRangeText("\n" + spaces, start, end, "end");
    notifyNativeEdit();
    return;
  }
  event.preventDefault();
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const lastLineEnd = end > start && value[end - 1] === "\n" ? end - 1 : end;
  const firstLineEnd = value.indexOf("\n", lineStart);
  const multi = lastLineEnd > (firstLineEnd < 0 ? value.length : firstLineEnd);
  if (!multi && !event.shiftKey) {
    nativeEditor.setRangeText("    ", start, end, "end");
  } else {
    const begin = lineStart;
    const segment = value.slice(begin, lastLineEnd);
    const adjusted = segment.split("\n").map(line =>
      event.shiftKey ? line.replace(/^( {1,4}|\t)/, "") : "    " + line
    ).join("\n");
    nativeEditor.setRangeText(adjusted, begin, lastLineEnd, "select");
  }
  notifyNativeEdit();
});

let entrySet=null;
let browserEntry;
codingProgress=createLearningProgressStore({
 bank:"coding",
 localRecord:id=>hasLocalDone(id)?{exists:true}:null,
 onChange:()=>{browserEntry?.refresh();updateSummary();listQuestions();}
});
browserEntry=createQuestionBrowser({
 title:"기초 450제",questions:codingProblems,category:q=>q.language,categoryLabel:key=>labels[key],
 navigation:{onReturn:restoreCodingList,onForward(q,items,kind){
   dashboard?.showBank();reviewSession=kind==="review";entrySet=items;document.body.dataset.codingView="question";showQuestion(q);
 }},
  initialCategory:preferredLanguage && preferredLanguage!=="all"?preferredLanguage:"",
  preferInitialCategory:preferredLanguage!==null,onCategoryChange:savePreferredLanguage,
 progressFor:q=>codingProgress.get(q.id),
 describe:q=>q.title,searchText:q=>[q.id,q.title,q.statement,q.topic,q.level].join(" "),
 openQuestion(q,items){
   reviewSession=false;dashboard?.showBank();entrySet=items;language=q.language;topicFilter=levelFilter="all";query="";
   $("#coding-search").value="";refreshFilters();
   document.body.dataset.codingView="question";showQuestion(q);$("#coding-title").focus();
 },
});
document.body.dataset.codingView=new URL(location.href).searchParams.has("id")?"question":"list";
codingProgress.attach();
refreshFilters();
if(!browserEntry.resume(requestedId))showQuestion(current);
if(!requestedId)browserEntry.show(false);
dashboard=mountCodingDashboard({questions:codingProblems,labels,loadQuestion:q=>loadLanguage(q.language),openList:openCodingList,openSet(items){
  if(!items.length)return;
  reviewSession=true;entrySet=items;document.querySelector(".question-browser").hidden=true;document.querySelector("main").classList.remove("qb-browsing");
  document.body.dataset.codingView="question";language=items[0].language;topicFilter=levelFilter="all";query="";$("#coding-search").value="";refreshFilters();showQuestion(items[0]);$("#coding-title").focus();
}});
let editorLoad=null;
function ensureCodingEditor(){
 if(codeEditor||editorLoad)return;
 editorLoad=import("./coding-editor.js?v=20261201-sql-v1")
  .then(({createCodingEditor}) => {
    codeEditor = createCodingEditor({
      textarea:nativeEditor,
      host:$("#coding-editor-host"),
      language:current.language,
      autocompleteEnabled,
      onChange(value) { if(autoLanguage(current)){activeJudge().markEdited();return;} setSafe(DRAFT_PREFIX + current.id, value); debounceCloudDraft("coding",current.id,value); }
    });
    autocompleteToggle.disabled = false;
    refreshAutocompleteStatus();
  })
  .catch(error => {
    console.warn("CodeMirror 초기화 실패, 기본 입력창을 유지합니다.", error);
    const notice = $(".coding-notice");
    if (notice) notice.textContent += " 코드 편집기를 불러오지 못해 기본 입력창으로 표시합니다. Tab 들여쓰기는 이용할 수 있습니다.";
  });

}
