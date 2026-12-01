import {renderSQLCase} from './sql-grid-view.mjs?v=20261201-sql-grid-v1';
import {prepareSQLAttempt,saveSQLAttempt} from './sql-judge-record.mjs?v=20261201-cleanup-2';
import {prepareJavaAttempt,saveJavaAttempt} from "./java-judge-record.mjs?v=20261201-cleanup-2";
import {preparePythonAttempt,savePythonAttempt} from './python-judge-record.mjs?v=20261201-cleanup-2';
import {pythonSolveType,PYTHON_SOLVE_LABELS} from './python-solve-types.mjs?v=20261201-sql-v1';
import {prepareCAttempt,saveCAttempt} from './c-judge-record.mjs?v=20261201-cleanup-2';
const by=id=>document.getElementById(id);
const labels={correct:'정답',incorrect:'오답',syntax:'문법 오류',runtime:'실행 오류',condition:'풀이 조건 미충족',timeout:'시간 초과',output_limit:'출력 한도 초과',engine_error:'실행 환경 오류',empty:'코드를 입력해 주세요',too_long:'코드는 10,000자 이내로 작성해 주세요'};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
export function mountPythonJudge(options){return mountJudge(options,'python');}
export function mountCJudge(options){return mountJudge(options,'c');}
export function mountSQLJudge(options){return mountJudge(options,"sql");}
export function mountJavaJudge(options){return mountJudge(options,"java");}
function mountJudge({getQuestion,getCode,getContext,onSaved},language){
 const c=language==='c',java=language==='java',sql=language==='sql',compiled=c||java,name=sql?'SQL':java?'Java':c?'C17':'Python',node=id=>by(language+'-'+id);
 const area=node('judge'),run=node('run'),cancel=node('cancel'),status=node('status'),details=node('results'),save=node('save-status'),retry=node('retry-save');
 let generation=0,runner=null,busy=false,pending=null,identity=null;
 function active(g){return g===generation&&!area.hidden;}
 let helpBusy=false;
 function buttons(){run.disabled=busy||!!pending||helpBusy;cancel.hidden=!runner;retry.hidden=!pending||busy;}
 function reset(isPython=false){
   generation++;helpBusy=false;runner?.cancel();runner=null;busy=false;pending=null;identity=null;area.hidden=!isPython;
   status.textContent='';status.removeAttribute('data-result');details.replaceChildren();save.textContent='';buttons();
 }
 function markEdited(){if(!area.hidden&&!busy&&!pending&&status.dataset.result){save.textContent='코드가 수정되었습니다. 다시 실행하여 새 결과를 확인하세요.';}}
 async function persist(g){
   if(!pending||!active(g))return;
   busy=true;buttons();save.textContent='서버에 학습 기록을 저장하는 중…';
   try{const stored=await (sql?saveSQLAttempt:java?saveJavaAttempt:c?saveCAttempt:savePythonAttempt)(pending);if(!active(g))return;pending=null;const kind=(compiled||sql)?(stored.metadata?.solve_type==='not_solved'?null:stored.metadata?.solve_type):pythonSolveType(stored);save.textContent=(kind?'풀이 유형: '+PYTHON_SOLVE_LABELS[kind]+' · ':'')+'서버에 저장되었습니다.';onSaved?.();}
   catch{if(active(g))save.textContent='자동 채점은 완료됐지만 서버에 저장하지 못했습니다. 이 화면에서 저장을 다시 시도하세요. 이동하거나 닫으면 미저장 기록이 사라집니다.';}
   finally{if(active(g)){busy=false;buttons();}}
 }
 function render(verdict){
   status.dataset.result=verdict.status;
   status.textContent=(labels[verdict.status]||'실행 오류')+(verdict.total&&verdict.status!=='engine_error'?' · '+verdict.passed+'/'+verdict.total+'개 통과':'');
   details.replaceChildren();
   if(verdict.status==='engine_error'){details.append(el('p','실행기를 불러오지 못했습니다. 인터넷 연결 또는 브라우저 환경을 확인하고 다시 실행하세요.'));return;}
   if(verdict.status==='timeout')details.append(el('p',(compiled||sql)?(verdict.message||'컴파일 또는 실행 시간이 초과되었습니다.'):'테스트 실행 시간이 제한(2.5초/테스트)을 초과했습니다. 반복문과 종료 조건을 확인하세요.'));
   else if(verdict.message)details.append(el('p',(verdict.line?verdict.line+'행 · ':'')+verdict.message));
   for(const result of verdict.results||[]){
     const item=el('details',null,'python-case');item.open=result.status!=='correct'&&details.querySelector('details[open]')===null;
     item.append(el('summary','테스트 '+result.index+' · '+(labels[result.status]||'실패')));
     if(result.message)item.append(el('p',(result.line?result.line+'행 · ':'')+result.message));
     const q=sql?getQuestion():null,test=q?.tests?.[result.index-1];
     if(sql&&test&&result.actualData!==undefined)renderSQLCase(item,q,test,result.actualData);
     else for(const [title,value] of [[sql?'초기 테이블':'입력',result.stdin],[sql?'예상 결과':'예상 출력',result.expected],[sql?'실행 결과':'실행 출력',result.actual]]){item.append(el('span',title,'python-case-label'),el('pre',value||'(없음)'));}
     details.append(item);
   }
 }
 run.addEventListener('click',async()=>{
   const q=getQuestion();if(area.hidden||q?.language!==language||busy||pending)return;
   const permission=globalThis.portalLearning;
   if(!permission?.write||Date.now()>=permission.expires){status.textContent='읽기 전용 또는 만료된 로그인입니다. 다시 로그인해 주세요.';return;}
   const code=getCode(),g=generation;identity=globalThis.portalVerifiedUserId;
   if(!code.trim()||[...code].length>10000){render({status:code.trim()?'too_long':'empty'});return;}
   busy=true;buttons();details.replaceChildren();save.textContent='';status.removeAttribute('data-result');status.textContent=name+' 실행기 준비 중… (최초 실행은 시간이 걸릴 수 있습니다)';
   try{
     const createRunner=sql?(await import('./sql-judge.mjs?v=20261201-sql-grid-v1')).createSQLRunner:java?(await import('./java-judge.mjs?v=20261201-wasm-cache-v1')).createJavaRunner:c?(await import('./c-judge.mjs?v=20261201-wasm-cache-v1')).createCRunner:(await import('./python-judge.mjs?v=20261130-python-judge-1')).createPythonRunner;
     if(!active(g))return;
     runner=createRunner({onStatus:update=>{
       if(!active(g))return;
       if(update.phase==='loading'){
         const stage=update.stage;
         const label=stage==='cache_lookup'?'저장된 실행기 확인 중':stage==='verify_cache'?'저장된 실행기 무결성 검사 중':stage==='cache_hit'?'저장된 실행기 재사용':stage==='fetch'?'실행기 파일 로드 중':stage==='download'?'실행기 다시 다운로드 중':stage==='verify'?'실행기 무결성 검사 중':stage==='initialize'?'실행기 초기화 중':'실행 환경 준비 중';
         const progress=compiled&&['fetch','download'].includes(stage)&&update.totalBytes>0?' '+(update.bytes/1048576).toFixed(1)+' / '+(update.totalBytes/1048576).toFixed(1)+' MiB':'';
         status.textContent=name+' '+label+'…'+progress;
       }else if(update.phase==='checking')status.textContent=java?'Java 컴파일 중…':c?'C17 컴파일 및 링크 중…':'문법 및 풀이 조건 검사 중…';
       else status.textContent='테스트 '+update.index+'/'+update.total+' 실행 중…';
     }});
     buttons();
     const verdict=await runner.grade(q,code);if(!active(g))return;
     runner=null;busy=false;buttons();
     if(verdict.status==='cancelled'){status.textContent='실행이 취소되었습니다. 기록하지 않았습니다.';return;}
     render(verdict);
     if(getCode()!==code)details.prepend(el('p','이 결과는 실행 버튼을 눌렀을 때의 코드입니다. 수정한 코드는 다시 실행하세요.'));
     if(['engine_error','empty','too_long'].includes(verdict.status))return;
     if(identity!==globalThis.portalVerifiedUserId){save.textContent='계정이 변경되어 저장하지 않았습니다.';return;}
     try{pending=(sql?prepareSQLAttempt:java?prepareJavaAttempt:c?prepareCAttempt:preparePythonAttempt)({questionId:q.id,code,verdict,...getContext()});}
     catch{save.textContent='로그인 상태가 변경되어 저장할 수 없습니다.';return;}
     await persist(g);
   }catch{if(active(g)){runner?.cancel();runner=null;busy=false;buttons();render({status:'engine_error'});}}
 });
 cancel.addEventListener('click',()=>{runner?.cancel();});
 retry.addEventListener('click',()=>{if(!busy)void persist(generation);});
 addEventListener('pagehide',()=>reset(false));
 return {reset,markEdited,setHelpBusy(value){helpBusy=!!value;buttons();}};
}
