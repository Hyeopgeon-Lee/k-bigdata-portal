// Python exercise submissions bypass the legacy persistent local queue.
import {invalidateLearningReads} from './learning-activity.mjs?v=20261129-cleanup-1';
const validId=id=>/^PY-(?:0[0-9][0-9]|100)$/.test(id)&&id!=='PY-000';
const outcomes=new Set(['correct','incorrect','syntax','runtime','timeout','condition','output_limit']);
const account=()=>{
 const id=globalThis.portalVerifiedUserId, permission=globalThis.portalLearning;
 if(!id||!permission?.read||Date.now()>=permission.expires||!globalThis.portalSupabaseClient)throw Error('LOGIN_REQUIRED');
 return {id,permission,db:globalThis.portalSupabaseClient};
};
export async function fetchLatestPythonAnswer(questionId){
 if(!validId(questionId))throw Error('INVALID_QUESTION');
 const {id,db}=account();
 const {data,error}=await db.from('learning_attempts').select('answer_text').eq('user_id',id).eq('bank','coding').eq('question_id',questionId).order('submitted_at',{ascending:false}).order('id',{ascending:false}).limit(1);
 if(error)throw error;
 if(globalThis.portalVerifiedUserId!==id)throw Error("ACCOUNT_CHANGED");
 return data?.length?String(data[0].answer_text??''):null;
}
export function preparePythonAttempt({questionId,code,verdict,elapsedSeconds,usedHint,usedSolution}){
 const {id,permission}=account();
 if(!permission.write)throw Error('READ_ONLY');
 if(!validId(questionId)||!outcomes.has(verdict.status)||!Number.isInteger(verdict.total)||verdict.total<1||!Number.isInteger(verdict.passed)||verdict.passed<0||verdict.passed>verdict.total||typeof code!=='string'||!code.trim()||[...code].length>10000)throw Error('INVALID_PYTHON_ATTEMPT');
 return {user_id:id,bank:'coding',question_id:questionId,client_attempt_id:crypto.randomUUID(),
   result:verdict.status==='correct'?'correct':'incorrect',grading_method:'automatic',answer_text:code,
   elapsed_seconds:Math.max(0,Math.min(86400,Math.round(elapsedSeconds)||0)),used_hint:!!usedHint,question_revision:verdict.revision,
   metadata:{source:'portal',language:'python',assessment:'browser_python',trust:'client',engine:verdict.engine,judge_status:verdict.status,passed_cases:verdict.passed,total_cases:verdict.total,used_solution:!!usedSolution}};
}
export async function savePythonAttempt(row){
 const {id,permission,db}=account();
 if(!permission.write||id!==row.user_id)throw Error('READ_ONLY_OR_ACCOUNT_CHANGED');
 const {error}=await db.from('learning_attempts').upsert([row],{onConflict:'user_id,client_attempt_id',ignoreDuplicates:true});
 if(error)throw error;
 invalidateLearningReads();
 globalThis.document?.dispatchEvent(new CustomEvent('portal-learning-sync',{detail:{state:'saved',message:'Python 학습 결과가 서버에 저장되었습니다.'}}));
}
