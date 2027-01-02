import assert from "node:assert/strict";
import test from "node:test";
import {formatRoundText,stripMatchingQuestionOrdinal} from "../js/practical-round-text.mjs";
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
