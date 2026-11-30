// Shared deterministic SQLite verifier, executed in a disposable worker in the browser.
export const SQL_ENGINE='sql.js-1.17.0';
export const SQL_REVISION='sql-foundations-v1';
const MAX_ROWS=1000,MAX_BYTES=32000;
export function database(SQL, q, values){
 const db=new SQL.Database();
 try{
  for(const table of q.tables){
   const {ddl,columns}=q.schema[table];db.run(ddl);
   for(const row of values[table])db.run('INSERT INTO '+table+' VALUES ('+columns.map(()=>'?').join(',')+')',row);
  }
  return db;
 }catch(error){db.close();throw error;}
}
export function snapshot(db,q){
 return Object.fromEntries(q.tables.map(t=>[t,db.exec('SELECT * FROM '+t+' ORDER BY id')[0]?.values||[]]));
}
const cell=v=>v===null?'NULL':typeof v==='string'?v:String(v);
export function displayTable(name,columns,rows){
 return name+'\n'+columns.join(' | ')+'\n'+(rows.length?rows.map(r=>r.map(cell).join(' | ')).join('\n'):'(행 없음)');
}
export function displayInput(q,values){
 return q.tables.map(t=>displayTable(q.schema[t].ddl,q.schema[t].columns,values[t])).join('\n\n');
}
export function displayState(q,values,only=q.tables){
 return only.map(t=>displayTable(t,q.schema[t].columns,values[t])).join('\n\n');
}
const normalized=(rows,ordered)=>{const enc=rows.map(r=>JSON.stringify(r));return ordered?enc:enc.sort();};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const head=code=>code.replace(/^(?:\s|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)+/,'').match(/^[a-z]+/i)?.[0]?.toUpperCase();
class JudgeError extends Error{constructor(status,msg){super(msg);this.status=status;}}
export function execute(db,q,code){
 if(head(code)!==q.kind)throw new JudgeError('condition',q.kind+' 문으로 작성하세요. (문제당 한 문장)');
 let result=null,n=0;
 try{
  for(const stmt of db.iterateStatements(code)){
   try{
    if(++n>1)throw new JudgeError('condition','SQL 문장 하나만 작성하세요.');
    const columns=stmt.getColumnNames(),rows=[];let size=0;
    while(stmt.step()){
     const row=stmt.get();size+=JSON.stringify(row).length;
     if(rows.length>=MAX_ROWS||size>MAX_BYTES)throw new JudgeError('output_limit','조회 결과가 너무 큽니다.');
     rows.push(row);
    }
    result={columns:stmt.getColumnNames().length?stmt.getColumnNames():columns,rows};
   }finally{stmt.free();}
  }
 }catch(error){
  if(error instanceof JudgeError)throw error;
  throw new JudgeError(/syntax error|incomplete input|unrecognized token/i.test(error.message)?'syntax':'runtime',String(error.message).slice(0,200));
 }
 if(n!==1)throw new JudgeError('condition','SQL 문장 하나만 작성하세요.');
 return result;
}
export function referenceCase(SQL,q,values,code=q.code){
 const db=database(SQL,q,values);
 try{const result=execute(db,q,code);return {result,state:snapshot(db,q)};}
 finally{db.close();}
}
export function gradeCase(SQL,q,test,code){
 let actual='';try{
  const got=referenceCase(SQL,q,test.values,code),expected=test.expected;
  const okState=q.tables.every(t=>equal(got.state[t],expected.state[t]));
  const okResult=q.kind==='SELECT'?(got.result.columns.length===expected.result.columns.length&&equal(normalized(got.result.rows,q.ordered),normalized(expected.result.rows,q.ordered))):got.result.columns.length===0;
  const expectedText=q.kind==='SELECT'?displayTable('조회 결과',expected.result.columns,expected.result.rows):displayState(q,expected.state);
  actual=q.kind==='SELECT'?displayTable('조회 결과',got.result.columns,got.result.rows):displayState(q,got.state);
  const status=okState&&okResult?'correct':'incorrect';
  return {status,stdin:displayInput(q,test.values),expected:expectedText,actual,actualData:got,message:status==='incorrect'?(q.kind==='SELECT'?'조회한 열·행 또는 정렬 조건이 다릅니다.':'변경 후 테이블 상태가 예상 결과와 다릅니다.'):''};
 }catch(error){return {status:error.status||'runtime',stdin:displayInput(q,test.values),expected:q.kind==='SELECT'?displayTable('조회 결과',test.expected.result.columns,test.expected.result.rows):displayState(q,test.expected.state),actual,actualData:null,message:String(error.message).slice(0,200)};}
}
