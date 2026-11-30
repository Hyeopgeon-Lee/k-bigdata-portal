import assert from 'node:assert/strict';
import {test} from 'node:test';
import {prepareJavaAttempt,saveJavaAttempt,fetchLatestJavaAnswer,javaPracticeHelp} from '../js/java-judge-record.mjs';
test('Java records use one direct idempotent server write, never local queue; rejects cross-account retry',async()=>{
 const writes=[],reads=[];globalThis.portalVerifiedUserId='student-qa';globalThis.portalLearning={read:true,write:true,expires:Date.now()+60000};
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:new Proxy({},{get(){throw Error('No browser storage allowed');}})});
 globalThis.portalSupabaseClient={async rpc(name,args){assert.equal(name,'java_practice_help');return {data:{usedHint:args.p_kind==='hint',usedSolution:args.p_kind==='solution'},error:null};},from(name){assert.equal(name,'learning_attempts');return {upsert(rows,opts){writes.push({rows,opts});return Promise.resolve({error:null});},select(){return this;},eq(k,v){reads.push([k,v]);return this;},order(){return this;},limit(){return Promise.resolve({data:[{answer_text:'saved'}],error:null});}};}};
 const row=prepareJavaAttempt({questionId:'JAVA-001',code:'int main(){return 0;}',verdict:{status:'correct',passed:5,total:5,revision:'r1',engine:'wasm-oj-teavm-0.13.1-p1'},elapsedSeconds:5,usedHint:true,usedSolution:false});
 assert.equal(row.result,'correct');assert.equal(row.metadata.trust,'client');
 await saveJavaAttempt(row);await saveJavaAttempt(row);
 assert.deepEqual(writes[0],writes[1]);assert.equal(writes[0].opts.ignoreDuplicates,true);
 assert.equal((await javaPracticeHelp('JAVA-001','solution')).usedSolution,true);assert.equal(await fetchLatestJavaAnswer('JAVA-001'),'saved');assert.deepEqual(reads.slice(-3),[['user_id','student-qa'],['bank','coding'],['question_id','JAVA-001']]);
 assert.throws(()=>prepareJavaAttempt({questionId:'C-001',code:'x',verdict:{status:'correct',passed:1,total:1}}));
 globalThis.portalVerifiedUserId='other';await assert.rejects(saveJavaAttempt(row),/ACCOUNT_CHANGED/);
 globalThis.portalLearning.write=false;assert.throws(()=>prepareJavaAttempt({questionId:'JAVA-001'}),/READ_ONLY/);
});
