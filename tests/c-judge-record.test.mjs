import assert from 'node:assert/strict';
import {test} from 'node:test';
import {prepareCAttempt,saveCAttempt,fetchLatestCAnswer,cPracticeHelp} from '../js/c-judge-record.mjs';
test('C records use one direct idempotent server write, never local queue; rejects cross-account retry',async()=>{
 const writes=[],reads=[];globalThis.portalVerifiedUserId='student-qa';globalThis.portalLearning={read:true,write:true,expires:Date.now()+60000};
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:new Proxy({},{get(){throw Error('No browser storage allowed');}})});
 globalThis.portalSupabaseClient={async rpc(name,args){assert.equal(name,'c_practice_help');return {data:{usedHint:args.p_kind==='hint',usedSolution:args.p_kind==='solution'},error:null};},from(name){assert.equal(name,'learning_attempts');return {upsert(rows,opts){writes.push({rows,opts});return Promise.resolve({error:null});},select(){return this;},eq(k,v){reads.push([k,v]);return this;},order(){return this;},limit(){return Promise.resolve({data:[{answer_text:'saved'}],error:null});}};}};
 const row=prepareCAttempt({questionId:'C-001',code:'int main(){return 0;}',verdict:{status:'correct',passed:5,total:5,revision:'r1',engine:'wasm-clang-runtime-0.1.0-clang-22.1.8'},elapsedSeconds:5,usedHint:true,usedSolution:false});
 assert.equal(row.result,'correct');assert.equal(row.metadata.trust,'client');
 await saveCAttempt(row);await saveCAttempt(row);
 assert.deepEqual(writes[0],writes[1]);assert.equal(writes[0].opts.ignoreDuplicates,true);
 assert.equal((await cPracticeHelp('C-001','solution')).usedSolution,true);assert.equal(await fetchLatestCAnswer('C-001'),'saved');assert.deepEqual(reads.slice(-3),[['user_id','student-qa'],['bank','coding'],['question_id','C-001']]);
 assert.throws(()=>prepareCAttempt({questionId:'JAVA-001',code:'x',verdict:{status:'correct',passed:1,total:1}}));
 globalThis.portalVerifiedUserId='other';await assert.rejects(saveCAttempt(row),/ACCOUNT_CHANGED/);
 globalThis.portalLearning.write=false;assert.throws(()=>prepareCAttempt({questionId:'C-001'}),/READ_ONLY/);
});
