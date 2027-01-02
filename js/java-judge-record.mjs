// Java exercise submissions bypass the legacy persistent local queue.
import {invalidateLearningReads} from './learning-activity.mjs?v=20270102-practical-retire-1';
const validId=id=>/^JAVA-(?:00[1-9]|0[1-9][0-9]|100)$/.test(id);
const ENGINE='wasm-oj-teavm-0.13.1-p1';
const outcomes=new Set(['correct','incorrect','syntax','runtime','timeout','condition','output_limit']);
const account=()=>{
 const id=globalThis.portalVerifiedUserId, permission=globalThis.portalLearning;
 if(!id||!permission?.read||Date.now()>=permission.expires||!globalThis.portalSupabaseClient)throw Error('LOGIN_REQUIRED');
 return {id,permission,db:globalThis.portalSupabaseClient};
};
export async function fetchLatestJavaAnswer(questionId){
 if(!validId(questionId))throw Error('INVALID_QUESTION');
 const {id,db}=account();
 const {data,error}=await db.from('learning_attempts').select('answer_text').eq('user_id',id).eq('bank','coding').eq('question_id',questionId).order('submitted_at',{ascending:false}).order('id',{ascending:false}).limit(1);
 if(error)throw error;
 if(globalThis.portalVerifiedUserId!==id)throw Error("ACCOUNT_CHANGED");
 return data?.length?String(data[0].answer_text??''):null;
}
export async function javaPracticeHelp(questionId,kind=null){
 if(!validId(questionId)||![null,'hint','solution'].includes(kind))throw Error('INVALID_HELP');
 const {id,permission,db}=account();
 if(kind&&!permission.write)throw Error('READ_ONLY');
 const {data,error}=await db.rpc('java_practice_help',{p_question_id:questionId,p_kind:kind});
 if(error)throw error;
 if(globalThis.portalVerifiedUserId!==id)throw Error('ACCOUNT_CHANGED');
 if(typeof data?.usedHint!=='boolean'||typeof data?.usedSolution!=='boolean')throw Error('INVALID_HELP_RESPONSE');
 return data;
}
export function prepareJavaAttempt({questionId,code,verdict,elapsedSeconds,usedHint,usedSolution}){
 const {id,permission}=account();
 if(!permission.write)throw Error('READ_ONLY');
 if(!validId(questionId)||!outcomes.has(verdict.status)||verdict.engine!==ENGINE||!verdict.revision||!Number.isInteger(verdict.total)||verdict.total<1||verdict.total>99||!Number.isInteger(verdict.passed)||verdict.passed<0||verdict.passed>verdict.total||(verdict.status==='correct'&&verdict.passed!==verdict.total)||typeof code!=='string'||!code.trim()||[...code].length>10000)throw Error('INVALID_JAVA_ATTEMPT');
 return {user_id:id,bank:'coding',question_id:questionId,client_attempt_id:crypto.randomUUID(),
   result:verdict.status==='correct'?'correct':'incorrect',grading_method:'automatic',answer_text:code,
   elapsed_seconds:Math.max(0,Math.min(86400,Math.round(elapsedSeconds)||0)),used_hint:!!usedHint,question_revision:verdict.revision,
   metadata:{source:'portal',language:'java',assessment:'browser_java',trust:'client',help_tracking:'account_v1',hint_tracking:true,engine:verdict.engine,judge_status:verdict.status,passed_cases:verdict.passed,total_cases:verdict.total,used_solution:!!usedSolution}};
}
export async function saveJavaAttempt(row){
 const {id,permission,db}=account();
 if(!permission.write||id!==row.user_id)throw Error('READ_ONLY_OR_ACCOUNT_CHANGED');
 const {error}=await db.from('learning_attempts').upsert([row],{onConflict:'user_id,client_attempt_id',ignoreDuplicates:true});
 if(error)throw error;
 // An idempotent retry may return no new row; read the stored, server-classified attempt.
 const {data,error:readError}=await db.from('learning_attempts').select('result,grading_method,metadata,used_hint').eq('user_id',id).eq('client_attempt_id',row.client_attempt_id).limit(1);
 if(readError||!data?.length)throw readError||Error('MISSING_SAVED_ATTEMPT');
 if(globalThis.portalVerifiedUserId!==id)throw Error('ACCOUNT_CHANGED');
 invalidateLearningReads();
 globalThis.document?.dispatchEvent(new CustomEvent('portal-learning-sync',{detail:{state:'saved',message:'Java 학습 결과가 서버에 저장되었습니다.'}}));
 return data[0];
}
