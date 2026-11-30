import test from "node:test";
import assert from "node:assert/strict";
import {pageWindow} from "../js/study-pagination.js";
import {createInterviewSession,serializeInterviewState,restoreInterviewState} from "../js/interview-session.js";
test("bounded numbered links at first, middle, last and empty pages",()=>{
 assert.deepEqual(pageWindow(0,35),[0,1,2,3,4]);
 assert.deepEqual(pageWindow(17,35),[15,16,17,18,19]);
 assert.deepEqual(pageWindow(34,35),[30,31,32,33,34]);
 assert.deepEqual(pageWindow(1,2),[0,1]);
 assert.deepEqual(pageWindow(0,0),[]);
});
test("interview list snapshot includes current page, search, focus and scroll",()=>{
 const items=[{id:"a"},{id:"b"}],session=createInterviewSession(items,"ten");
 session.checked.add("b");
 const snapshot=serializeInterviewState({mode:"PRACTICE_TEN",direct:null,session,filters:{category:"전체",job:"전체",difficulty:"기초",query:"Java"},limit:40,page:1,listScroll:320,activeId:"b"});
 const restored=restoreInterviewState(snapshot,items);
 assert.equal(restored.page,1);assert.equal(restored.limit,40);assert.equal(restored.listScroll,320);
 assert.equal(restored.activeId,"b");assert.equal(restored.filters.query,"Java");assert.ok(restored.session.checked.has("b"));
 assert.equal(restoreInterviewState({...snapshot,page:-2,listScroll:-22},items).page,0);
});
