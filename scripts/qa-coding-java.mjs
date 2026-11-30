import assert from "node:assert/strict";
import {mkdtempSync, writeFileSync, rmSync, mkdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawn} from "node:child_process";
import {codingProblems as samples} from "../data/coding-samples.js";
import {javaProblems} from "../data/coding-java-98.js";

// Match the Korean classroom environment without adding locale API calls to student answers.
const problems=[...samples.filter(p=>p.language==="java"),...javaProblems];
assert.equal(problems.length,100);
assert.equal(new Set(problems.map(p=>p.id)).size,100);
const root=mkdtempSync(join(tmpdir(),"java-coding-qa-"));
const extra={
  15:[["1 2 2","1.67"],["-1 -2 -2","-1.67"]],
  17:[["0","0.00"],["1","3.14"]],20:[["-40","-40.0"]],
  24:[["1 2","2"],["-1 -2","-1"]],28:[["3","NO"],["5","NO"],["15","YES"]],
  30:[["1 2 3","NO"],["10000 10000 10000","YES"]],
  34:["MON","TUE","WED","THU","FRI","SAT","SUN"].map((x,i)=>[String(i+1),x]),
  36:[["1","1"]],37:[["1","1"]],38:[["1",""],["2","2"]],
  57:[["1\n-7","-7.00"]],60:[["1\n0","1 0"]],
  61:[["1\n-9","-9"]],62:[["3\n1 2 3\n9","0"]],63:[["3\n1 2 3\n9","-1"]],
  64:[["1\n9\n0 0","9"]],65:[["3\n3 2 1","NO"]],
  70:[["A","A"]],72:[["   ",""],["  a b  ","a b"],[" \tword\t ","\tword\t"]],
  74:[["iI","II\nii"]],79:[["1 -9","-9"]],
  80:[["1 5 1","5"]],96:[["1 100","100"]],99:[["1 Mina 70","70.0"]],
};
const normalize=s=>s.replace(/\r\n/g,"\n").replace(/\n$/,"");
function execJava(file,input){
 return new Promise((resolve,reject)=>{
  const child=spawn("java",["-Duser.language=ko","-Duser.country=KR",file],{stdio:["pipe","pipe","pipe"]});
  let stdout="",stderr="";
  const timer=setTimeout(()=>child.kill("SIGKILL"),30000);
  child.stdout.setEncoding("utf8");child.stderr.setEncoding("utf8");
  child.stdout.on("data",s=>stdout+=s);child.stderr.on("data",s=>stderr+=s);
  child.stdin.on("error",()=>{});
  child.on("error",err=>{clearTimeout(timer);reject(err);});
  child.on("close",status=>{clearTimeout(timer);resolve({status,stdout,stderr});});
  child.stdin.end(input);
 });
}
let index=0,passed=0,cases=0;
const failures=[];
try{
 async function worker(){
  while(index<problems.length){
   const p=problems[index++], dir=join(root,p.id), file=join(dir,"Main.java");
   mkdirSync(dir);writeFileSync(file,p.code);
   const examples=[[p.input,p.output],...(extra[Number(p.id.slice(5))]||[])];
   let ok=true;
   for(const [input,expected] of examples){
    cases++;
    try{
     const result=await execJava(file,input==="입력 없음"?"":input+"\n");
     if(result.status!==0||normalize(result.stdout)!==expected){
      failures.push(p.id+" input="+JSON.stringify(input)+" expected="+JSON.stringify(expected)+" actual="+JSON.stringify(result.stdout)+" "+result.stderr.slice(0,400));
      ok=false;
     }
    }catch(err){failures.push(p.id+" "+err.message);ok=false;}
   }
   if(ok)passed++;
  }
 }
 await Promise.all(Array.from({length:4},worker));
}finally{rmSync(root,{recursive:true,force:true});}
console.log("Java validated programs: "+passed+"/100; executed cases: "+cases+"; failures: "+failures.length);
for(const failure of failures)console.error(failure);
if(failures.length)process.exitCode=1;
