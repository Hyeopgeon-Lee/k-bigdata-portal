import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {sqlProblems} from '../data/coding-sql-foundations.js';
import {gradeCase} from '../js/sql-judge-core.mjs';
const require=createRequire(import.meta.url);
const SQL=await require('../assets/sql-wasm/v1.17.0/sql-wasm.js')({wasmBinary:readFileSync(new URL('../assets/sql-wasm/v1.17.0/sql-wasm.wasm',import.meta.url))});
test('100 distinct questions, 300 fixtures, reference and equivalent formatting, reject incorrect queries',()=>{
 assert.equal(sqlProblems.length,100);
 assert.equal(new Set(sqlProblems.map(q=>q.id)).size,100);
 const counts={SELECT:0,INSERT:0,UPDATE:0,DELETE:0};
 for(const q of sqlProblems){
  counts[q.kind]++;
  assert.equal(q.tests.length,3,q.id);
  for(const t of q.tests){
   const result=gradeCase(SQL,q,t,q.code);
   assert.equal(result.status,'correct',q.id+' '+result.message);
   assert.deepEqual(result.actualData,t.expected,q.id+' typed execution data');
   assert.equal(gradeCase(SQL,q,t,'-- practice\n'+q.code.replace(/;\s*$/,'')).status,'correct',q.id);
   assert.notEqual(gradeCase(SQL,q,t,q.kind==='SELECT'?'SELECT 999;':'SELECT 1;').status,'correct',q.id);
   assert.notEqual(gradeCase(SQL,q,t,q.code+' SELECT 1;').status,'correct',q.id);
  }
  if(q.kind!=='SELECT'){
   const noOp=q.kind==='INSERT'?q.code.replace(/;$/,'')+'; SELECT 1;':q.kind==='UPDATE'?'UPDATE '+q.tables[0]+' SET id=id WHERE 0;':'DELETE FROM '+q.tables[0]+' WHERE 0;';
   assert.ok(q.tests.some(t=>gradeCase(SQL,q,t,noOp).status!=='correct'),q.id+' no-op');
  }
 }
 assert.deepEqual(counts,{SELECT:40,INSERT:20,UPDATE:20,DELETE:20});
});
test('syntax, invalid operation, row limit and order',()=>{
 const q=sqlProblems[0],t=q.tests[0];
 const invalid=gradeCase(SQL,q,t,'SELECT * FROM');
 assert.equal(invalid.status,'syntax');assert.equal(invalid.actualData,null);
 assert.deepEqual(gradeCase(SQL,q,t,'SELECT * FROM student WHERE 0').actualData.result.rows,[]);
 assert.equal(gradeCase(SQL,q,t,'DROP TABLE student').status,'condition');
 assert.equal(gradeCase(SQL,q,t,'SELECT a.id FROM student a, student b, student c, student d').status,'output_limit');
 const ordered=sqlProblems.find(p=>p.id==='SQL-016');
 assert.equal(gradeCase(SQL,ordered,ordered.tests[0],'SELECT id,name,price FROM product ORDER BY price DESC,id').status,'incorrect');
});
