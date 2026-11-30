import {mkdtempSync,cpSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {spawnSync} from "node:child_process";
import {pythonTestCases,normalizePythonOutput} from "../data/coding-python-tests.js";
import {codingProblems as samples} from "../data/coding-samples.js";
const repo=resolve(import.meta.dirname,"..");
const dir=mkdtempSync(join(tmpdir(),"python-coding-qa-"));
for(const name of ["coding-python-blueprint.js","coding-python-guidance.js","coding-python-utils.js","coding-python-foundations.js","coding-python-advanced.js"])
  cpSync(join(repo,"data",name),join(dir,name));
writeFileSync(join(dir,"package.json"),'{"type":"module"}');
let count=0,cases=0,errors=[];
try {
 const [{pythonFoundationProblems},{pythonAdvancedProblems}] = await Promise.all([
  import(pathToFileURL(join(dir,"coding-python-foundations.js")).href),
  import(pathToFileURL(join(dir,"coding-python-advanced.js")).href)]);
 const generated=[...pythonFoundationProblems,...pythonAdvancedProblems];
 if(generated.length!==98||generated.some(p=>p.id==="PY-001"||p.id==="PY-041"))errors.push("Original problem replaced or generated count changed");
 const all=[...samples.filter(p=>p.language==="python"),...generated];
 const names=new Set(all.map(x=>x.id));
 if(all.length!==100||names.size!==100)errors.push("Problem count/IDs expected 100 distinct");
 for(const p of all){
  const n=Number(p.id.split("-")[1]);
  const lines=p.code.split("\n").filter(s=>s.trim());
  if(lines.some(x=>!x.includes(" # ")))errors.push("Unannotated code "+p.id);
  if(!p.trace?.length||!p.title||!p.statement||!p.output)errors.push("Missing metadata "+p.id);
  const compile=spawnSync("python3",["-I","-c","import ast,sys;ast.parse(sys.stdin.read())"],{input:p.code,encoding:"utf8",timeout:9000});
  if(compile.status!==0){errors.push("Compile "+p.id+" "+(compile.stderr||"").slice(0,250));continue;}
  count++;
  const tests=pythonTestCases(p);
  if(p.input!=="입력 없음"&&tests.length<3)errors.push("Insufficient cases "+p.id);
  for(const {stdin,expected} of tests){
   const run=spawnSync("python3",["-I","-c",p.code],{input:stdin,encoding:"utf8",timeout:9000});
   cases++;
   const norm=normalizePythonOutput;
   if(run.status!==0||norm(run.stdout)!==norm(expected)){
    errors.push("Output "+p.id+" in="+JSON.stringify(stdin)+" expected="+JSON.stringify(expected)+" got="+JSON.stringify(run.stdout)+" status="+run.status+" err="+(run.stderr||"").slice(0,140));
   }
  }
 }
 console.log("Python compiled:",count+"/100; executed:",cases,"; errors:",errors.length);
 if(errors.length){console.error(errors.slice(0,70).join("\n"));process.exitCode=1;}
}finally{rmSync(dir,{recursive:true,force:true});}
