import assert from 'node:assert/strict';
import {loadPyodide} from 'pyodide';
import {PYTHON_HARNESS} from '../js/python-judge-runtime.mjs';
import {pythonTestCases,pythonConditions,normalizePythonOutput} from '../data/coding-python-tests.js';
import {codingProblems as samples} from '../data/coding-samples.js';
import {pythonFoundationProblems} from '../data/coding-python-foundations.js';
import {pythonAdvancedProblems} from '../data/coding-python-advanced.js';
const questions=[...samples.filter(q=>q.language==='python'),...pythonFoundationProblems,...pythonAdvancedProblems];
const py=await loadPyodide();py.runPython(PYTHON_HARNESS);
const inspect=py.globals.get('inspect_submission'),run=py.globals.get('execute_case');
let count=0;
for(const q of questions){
 const n=Number(q.id.slice(3));assert.equal(JSON.parse(inspect(q.code,JSON.stringify(pythonConditions(q.id)))).status,'ready',q.id);
 for(const {stdin,expected} of pythonTestCases(q)){
  const result=JSON.parse(run(q.code,stdin,n));assert.equal(result.status,'ok',q.id+JSON.stringify(result));assert.equal(normalizePythonOutput(result.output),normalizePythonOutput(expected),q.id);count++;
 }
}
assert.equal(questions.length,100);assert.equal(count,318);
assert.equal(JSON.parse(inspect('print(', '{}')).status,'syntax');
assert.equal(JSON.parse(inspect('print(5.00)',JSON.stringify(pythonConditions('PY-005')))).status,'condition');
assert.equal(JSON.parse(run('1/0','',1)).status,'runtime');
assert.equal(JSON.parse(run('print("x"*13000)','',1)).status,'output_limit');
assert.equal(JSON.parse(run('import js','',1)).status,'runtime');
assert.equal(JSON.parse(run('def square(x): return 0\nprint(25)','5\n',91)).status,'condition');
inspect.destroy();run.destroy();
console.log('Pyodide:',questions.length+' questions',count+' cases, syntax/condition/runtime/output-limit/function guard PASS');
