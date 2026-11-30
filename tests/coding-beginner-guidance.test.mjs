import assert from "node:assert/strict";
import {codingProblems as samples} from "../data/coding-samples.js";
import {codingIndex} from "../data/coding-index.js";
import {javaProblems} from "../data/coding-java-98.js";
import {cFoundationProblems} from "../data/coding-c-foundations.js";
import {cAdvancedProblems} from "../data/coding-c-advanced.js";
import {pythonFoundationProblems} from "../data/coding-python-foundations.js";
import {pythonAdvancedProblems} from "../data/coding-python-advanced.js";
import {pythonGuidance} from "../data/coding-python-guidance.js";
import {ubuntuPptProblems} from "../data/coding-ubuntu-ppt.js";
const all=[...samples.filter(x=>x.language!=="linux"),...javaProblems,...cFoundationProblems,...cAdvancedProblems,...pythonFoundationProblems,...pythonAdvancedProblems,...ubuntuPptProblems];
const byId=new Map(all.map(x=>[x.id,x]));
const q=id=>byId.get(id);
assert.equal(byId.size,350);
assert.equal(all.length,350);
for(const spec of codingIndex.filter(x=>x.language!=="sql")){
 const p=q(spec.id);
 for(const field of ["id","language","title","topic","level","statement"])assert.equal(p[field],spec[field],spec.id+" "+field);
 for(const field of ["hint","code","explanation"])assert.ok(p[field]?.trim(),p.id+" missing "+field);
}
for(const p of all.filter(p=>p.language==="java")){
 assert.doesNotMatch(p.code,/Locale\.(?:US|ROOT)|import java\.util\.\*|StringBuilder|StringJoiner|자동 채점 실행 클래스/);
 assert.doesNotMatch(p.code,/\?[^\n]*:/,p.id+" ternary expression");
 if(Number(p.id.slice(5))>=57&&Number(p.id.slice(5))<=65)assert.equal(p.inputDisplay,undefined);
}
assert.match(q("JAVA-034").code,/switch \(day\)/);
assert.match(q("JAVA-034").hint,/switch/);
assert.match(q("JAVA-072").code,/substring\(start, end\)/);
assert.doesNotMatch(q("JAVA-072").code,/replaceAll/);
assert.match(q("JAVA-030").code,/int a = sc.nextInt\(\)/);
assert.doesNotMatch(q("C-080").code,/#include <string\.h>/);
assert.match(q("C-054").hint,/임시 변수/);
for(const p of all.filter(p=>p.language==="c"))assert.doesNotMatch(p.code,/\?[^\n]*:/,p.id+" ternary expression");
for(const p of all.filter(p=>p.language==="python")){
 assert.doesNotMatch(p.hint,/입력·출력 형식을 확인하고|변수 변화:/);
 assert.doesNotMatch(p.code,/print\(\*|\.join\(/);
 if(Number(p.id.slice(3))<=55)assert.doesNotMatch(p.code,/\bmap\(/,p.id);
 assert.equal(p.trace.at(-1)[3],p.output,p.id+" trace output");
}
assert.equal(pythonGuidance.size,98);
assert.equal(new Set([...pythonGuidance.values()].map(x=>x[0])).size,98);
assert.equal(new Set([...pythonGuidance.values()].map(x=>x[1])).size,98);
assert.match(q("PY-011").hint,/곱/);
assert.match(q("PY-052").code,/while/);
assert.match(q("PY-054").hint,/임시 변수/);
assert.match(q("PY-061").hint,/range\(\)/);
assert.match(q("PY-078").code,/\[value \* value for value in numbers\]/);
assert.match(q("PY-096").code,/a = b\s+#/);
console.log("PASS: 350 original identities, beginner-friendly answers and 98 unique Python hints/explanations");
