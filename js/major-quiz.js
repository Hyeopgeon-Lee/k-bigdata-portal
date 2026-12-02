import {springQuestions} from "../data/spring-quiz.js?v=20261202-spring-quiz-1";
import {initPortalShell} from "./portal-shell.js?v=20261201-cleanup-2";
const $=id=>document.getElementById(id);
const numbers=["①","②","③","④"];
const drafts=new Map(), answers=new Map();
let index=0;
function node(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!==undefined)el.textContent=text;
  return el;
}
function button(cls,text,action){
  const el=node("button",cls,text);el.type="button";el.addEventListener("click",action);return el;
}
function render(focus=false){
  const q=springQuestions[index], answer=answers.get(index), draft=drafts.get(index);
  const done=answers.size, correct=[...answers].filter(([i,a])=>a===springQuestions[i].correct_index).length;
  $("ncp-status").textContent=`문제 ${index+1} / ${springQuestions.length}`;
  $("ncp-summary").textContent=`풀이 ${done}문항 · 정답 ${correct}문항`;
  $("ncp-progress").max=springQuestions.length;
  $("ncp-progress").value=done;
  const question=$("ncp-question");question.replaceChildren();
  const meta=node("div","ncp-question-meta");meta.append(node("span","","스프링"),node("span","",`${q.week}주차`));
  const heading=node("h2","",q.stem);heading.tabIndex=-1;
  question.append(meta,heading);
  const options=node("div","ncp-options");options.setAttribute("role","group");options.setAttribute("aria-label","답안 선택");
  q.options.forEach((choice,i)=>{
    const b=button("ncp-choice",undefined,()=>{drafts.set(index,i);render();$("ncp-question").querySelectorAll(".ncp-choice")[i].focus();});
    b.append(node("span","ncp-choice-index",numbers[i]),node("span","",choice));
    b.setAttribute("aria-pressed",String((answer??draft)===i));
    if(answer!==undefined){b.disabled=true;if(i===q.correct_index)b.classList.add("is-answer");else if(i===answer)b.classList.add("is-mismatch");}
    else if(i===draft)b.classList.add("is-selected");
    options.append(b);
  });
  question.append(options);
  if(answer===undefined){
    const submit=button("major-confirm","정답 확인",()=>{if(drafts.has(index)){answers.set(index,drafts.get(index));render();$("major-feedback").focus();}});
    submit.disabled=draft===undefined;question.append(submit);
  }else{
    const feedback=node("div","ncp-answer");feedback.id="major-feedback";feedback.tabIndex=-1;feedback.setAttribute("role","status");
    const head=node("div","ncp-answer-head");
    head.append(node("span",answer===q.correct_index?"ncp-answer-match":"ncp-answer-diff",answer===q.correct_index?"정답":"오답"));
    head.append(node("strong","",`정답: ${numbers[q.correct_index]}`));feedback.append(head);question.append(feedback);
  }
  $("ncp-prev").disabled=index===0;$("ncp-next").disabled=index===springQuestions.length-1;
  const list=$("ncp-list");list.replaceChildren();
  springQuestions.forEach((item,i)=>{
    const b=button("",String(i+1),()=>{index=i;render(true);});
    if(i===index){b.classList.add("current");b.setAttribute("aria-current","step");}
    if(answers.has(i))b.classList.add(answers.get(i)===item.correct_index?"matched":"unmatched");
    b.setAttribute("aria-label",`${i+1}번 문제${answers.has(i)?answers.get(i)===item.correct_index?", 정답":", 오답":", 미풀이"}`);
    list.append(b);
  });
  if(focus)heading.focus();
}
function openSpring(){
  $("spring").hidden=false;$("spring-subject").setAttribute("aria-current","true");
  $("spring-empty").hidden=springQuestions.length>0;
  document.querySelector("#spring .ncp-workspace").hidden=!springQuestions.length;
  if(springQuestions.length)render();
}
$("spring-subject").addEventListener("click",()=>openSpring());
window.addEventListener("hashchange",()=>{if(location.hash==="#spring")openSpring();else {$("spring").hidden=true;$("spring-subject").removeAttribute("aria-current");}});
$("ncp-prev").addEventListener("click",()=>{if(index>0){index--;render(true);}});
$("ncp-next").addEventListener("click",()=>{if(index<springQuestions.length-1){index++;render(true);}});
$("ncp-reset").addEventListener("click",()=>{if(confirm("현재 풀이를 초기화하고 다시 풀까요?")){answers.clear();drafts.clear();index=0;render(true);}});
if(location.hash==="#spring")openSpring();
initPortalShell().catch(error=>console.error("Major quiz portal initialization failed",error));
