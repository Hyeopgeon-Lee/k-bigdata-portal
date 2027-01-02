import assert from "node:assert/strict";
import test from "node:test";
import {formatRoundText,stripMatchingQuestionOrdinal,roundPreviewStem} from "../js/practical-round-text.mjs";
test("all valid question ordinals are hidden only when they match metadata",()=>{
 for(let n=1;n<=20;n++){assert.equal(stripMatchingQuestionOrdinal(n+". synthetic question",n),"synthetic question");assert.equal(stripMatchingQuestionOrdinal(n+". synthetic question",n===20?1:n+1),n+". synthetic question");}
});
test("no decimal, code, paragraph numbering, empty prefix or nonmatching removal",()=>{
 for(const value of ["1.2 decimal","10. synthetic","1.synthetic","1) synthetic","1. ","text 1. internal","(1) internal","① item","001. synthetic","1.\ninternal"])assert.equal(stripMatchingQuestionOrdinal(value,1),value);
 for(const invalid of [0,21,1.5,"1",null,undefined])assert.equal(stripMatchingQuestionOrdinal("1. text",invalid),"1. text");
});
test("source and numbered subparts unchanged; original grouping survives",()=>{
 const input=Object.freeze(["1. synthetic prompt을 확인하시오.","1. 내부 항목","2. 내부 항목","[보기]","ㄱ. 항목"]);
 const original=formatRoundText(input);
 const display=formatRoundText(input,1);
 assert.equal(display[0].kind,"stem");
 assert.equal(display[0].text,"synthetic prompt을 확인하시오.");
 assert.deepEqual(display.slice(1),original.slice(1));
 assert.deepEqual(formatRoundText(input,2),original);
 assert.deepEqual(formatRoundText(["","1. internal"],1),formatRoundText(["","1. internal"]));
 assert.equal(stripMatchingQuestionOrdinal("1.\ninternal",1),"1.\ninternal");
 assert.equal(input[0],"1. synthetic prompt을 확인하시오.");
 assert.equal(original[0].text,input[0]);
});

test("preview only removes matching terminal standalone language labels",()=>{
 for(const kind of ["C","JAVA","PYTHON","SQL"]){
  const lines=Object.freeze(["1. synthetic "+kind+" prompt", " "+kind.toLowerCase()+" "]);
  const parts=Object.freeze([{type:"text",lines},{type:"code",lines:["synthetic"]}]);
  assert.equal(roundPreviewStem(parts,1,kind),"synthetic "+kind+" prompt");
  assert.equal(lines.length,2);
  assert.equal(formatRoundText(lines,1).at(-1).text,"synthetic "+kind+" prompt "+kind.toLowerCase());
 }
});
test("preview preserves embedded, earlier, mismatching, non-coding and sole text labels",()=>{
 const preview=(lines,kind)=>roundPreviewStem([{type:"text",lines}],1,kind);
 for(const [lines,kind,result] of [
  [["1. text C"],"C","text C"],
  [["1. text","JAVA"],"C","text JAVA"],
  [["1. text","SQL"],"THEORY","text SQL"],
  [["1. text","SQL"],undefined,"text SQL"],
  [["1. text","C","next"],"C","text C next"],
  [["1. text","C."],"C","text C."],
  [["C"],"C","C"],
  [["1. text","C++"],"C","text C++"]
 ])assert.equal(preview(lines,kind),result);
 assert.equal(roundPreviewStem([{type:"code",lines:["x"]},{type:"text",lines:["1. text","SQL"]}],1,"SQL"),"1. text");
});