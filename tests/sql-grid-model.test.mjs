import test from 'node:test';
import assert from 'node:assert/strict';
import {sqlProblems} from '../data/coding-sql-foundations.js';
import {rowChanges,sqlTableViews} from '../js/sql-grid-view.mjs';

test('all 100 questions / 300 fixtures retain every table, column and typed cell',()=>{
 for(const q of sqlProblems)for(const t of q.tests){
  const {initial,result}=sqlTableViews(q,t);
  assert.deepEqual(initial.map(v=>v.name),q.tables,q.id);
  for(const v of initial){
   assert.deepEqual(v.columns,q.schema[v.name].columns,q.id);
   assert.deepEqual(v.rows.map(r=>r.row),t.values[v.name],q.id);
   assert.equal(v.ddl,q.schema[v.name].ddl,q.id);
  }
  if(q.kind==='SELECT'){
   assert.deepEqual(result[0].columns,t.expected.result.columns,q.id);
   assert.deepEqual(result[0].rows.map(r=>r.row),t.expected.result.rows,q.id);
   assert.ok([...initial.flatMap(v=>v.rows),...result[0].rows].every(r=>!r.kind),q.id);
  }else{
   assert.deepEqual(result.map(v=>v.name),q.tables,q.id);
   for(const v of result){
    assert.deepEqual(v.columns,q.schema[v.name].columns,q.id);
    assert.deepEqual(v.rows.map(r=>r.row),t.expected.state[v.name],q.id);
    const changes=[...initial.find(x=>x.name===v.name).rows,...v.rows].filter(r=>r.kind);
    assert.ok(changes.every(r=>['added','updated','deleted'].includes(r.kind)),q.id);
   }
  }
 }
});
test('row comparison identifies added, deleted, updated cells and stable ID despite sorting',()=>{
 const before=[[1,'a',null],[2,'b',10],[3,'c','']];
 const after=[[3,'c',''],[1,'a',20],[4,'d',null]];
 const d=rowChanges(['id','name','score'],before,after);
 assert.deepEqual(d.before.map(r=>[r.kind,r.changed]),[['updated',[2]],['deleted',[]],[null,[]]]);
 assert.deepEqual(d.after.map(r=>[r.kind,r.changed]),[[null,[]],['updated',[2]],['added',[]]]);
 assert.equal(before[0][2],null);
 assert.equal(rowChanges(['id','v'],[[1,null]],[[1,'']]).after[0].kind,'updated');
 assert.equal(rowChanges(['id','v'],[[1,'1']],[[1,1]]).after[0].kind,'updated');
});
test('DML view distinguishes expected changes from actual no-op',()=>{
 for(const kind of ['INSERT','UPDATE','DELETE']){
  const q=sqlProblems.find(p=>p.kind===kind),t=q.tests[0];
  const expected=sqlTableViews(q,t),actual=sqlTableViews(q,t,{state:t.values});
  assert.ok([...expected.initial,...expected.result].some(v=>v.rows.some(r=>r.kind)),kind);
  assert.ok([...actual.initial,...actual.result].every(v=>v.rows.every(r=>!r.kind)),kind);
 }
});
