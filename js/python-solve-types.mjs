// Keep correctness separate from how the learner reached a passing output.
export const PYTHON_SOLVE_LABELS=Object.freeze({independent:'자기 해결',hint:'힌트 활용 해결',solution:'정답 참고 해결',legacy:'참고 여부 미확인'});
export const pythonSolveType=row=>{
 if(!row||row.result!=='correct'||row.grading_method!=='automatic')return null;
 const direct=row.sql_solve_type||row.java_solve_type||row.c_solve_type||row.python_solve_type||row.solve_type;
 if(Object.hasOwn(PYTHON_SOLVE_LABELS,direct))return direct;
 const m=row.metadata||{};
 if(m.help_tracking==='account_v1'&&Object.hasOwn(PYTHON_SOLVE_LABELS,m.solve_type))return m.solve_type;
 if(m.used_solution===true)return 'solution';
 if(row.used_hint===true)return 'hint';
 return 'legacy';
};
export function countPythonSolveTypes(rows){
 const counts={independent:0,hint:0,solution:0,legacy:0};
 for(const row of rows){const kind=pythonSolveType(row);if(kind)counts[kind]++;}
 return counts;
}
