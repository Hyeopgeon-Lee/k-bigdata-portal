// Pyodide is loaded only inside a disposable, opaque-origin Worker. The Python
// checks are education-oriented, not a security sandbox or an exam verifier.
export const PYODIDE_VERSION="314.0.8";
export const PYODIDE_BASE=`https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
export const PYTHON_OUTPUT_LIMIT=12000;
export const PYTHON_HARNESS=String.raw`
import ast as _ast, builtins as _builtins, contextlib as _contextlib, io as _io, json as _json, math as _math, sys as _sys, traceback as _traceback

class _OutputLimit(Exception): pass
class _LimitedOutput(_io.StringIO):
    def __init__(self):
        super().__init__()
        self.size = 0
        self.exceeded = False
    def write(self, text):
        self.size += len(text)
        if self.size > 12000:
            self.exceeded = True
            raise _OutputLimit('출력은 12,000자까지 지원합니다.')
        return super().write(text)

# The actual browser privilege boundary is the opaque iframe + Worker CSP.
# Restrict direct imports to standard modules useful for introductory exercises.
_ALLOWED = {'math','sys','statistics','collections','itertools','functools','operator','re','string','decimal','fractions','bisect','heapq','random','typing','array','copy','numbers','unicodedata'}
_original_import = _builtins.__import__
def _practice_import(name, globals=None, locals=None, fromlist=(), level=0):
    if level or name.split('.')[0] not in _ALLOWED:
        raise ImportError('기초 Python 실습에서 지원하지 않는 모듈입니다: '+name)
    return _original_import(name, globals, locals, fromlist, level)

def _name(n):
    if isinstance(n,_ast.Name): return n.id
    if isinstance(n,_ast.Attribute): return _name(n.value)+'.'+n.attr
    return ''

def _format(result): return _json.dumps(result, ensure_ascii=False)

def inspect_submission(source, rules_json):
    try:
        tree = _ast.parse(source, '<student>')
        compile(tree, '<student>', 'exec')
    except SyntaxError as exc:
        return _format({'status':'syntax','message':str(exc.msg), 'line':exc.lineno})
    rules = _json.loads(rules_json)
    nodes = list(_ast.walk(tree))
    aliases = {}
    for n in nodes:
        if isinstance(n,_ast.Import):
            for a in n.names:
                if a.name.split('.')[0] not in _ALLOWED:
                    return _format({'status':'condition','message':'지원하지 않는 모듈: '+a.name})
                if a.asname: aliases[a.asname]=a.name
        elif isinstance(n,_ast.ImportFrom):
            if n.level or not n.module or n.module.split('.')[0] not in _ALLOWED:
                return _format({'status':'condition','message':'지원하지 않는 모듈: '+str(n.module)})
            for a in n.names: aliases[a.asname or a.name]=n.module+'.'+a.name
    calls = [n for n in nodes if isinstance(n,_ast.Call)]
    def resolve(n):
        name = _name(n)
        root,sep,tail = name.partition('.')
        return aliases.get(root,root)+(sep+tail if sep else '')
    for n in calls:
        name=resolve(n.func)
        if name.split('.')[-1] in rules.get('forbid',[]) or name in rules.get('forbidQualified',[]):
            return _format({'status':'condition','message':name+'() 사용은 이 문제에서 제한됩니다.', 'line':n.lineno})
    if rules.get('noPower') and any(isinstance(n,(_ast.BinOp,_ast.AugAssign)) and isinstance(n.op,_ast.Pow) for n in nodes):
        return _format({'status':'condition','message':'** 연산자 대신 반복문으로 계산하세요.'})
    if rules.get('noSlice') and any(isinstance(n,_ast.Slice) for n in nodes):
        return _format({'status':'condition','message':'슬라이싱을 사용하지 마세요.'})
    funcs = {n.name:n for n in tree.body if isinstance(n,_ast.FunctionDef)}
    for name in rules.get('functions',[]):
        if name not in funcs or not any(isinstance(n,_ast.Return) for n in _ast.walk(funcs[name])):
            return _format({'status':'condition','message':name+'() 함수를 정의하고 결과를 반환하세요.'})
        # The visible program must also call the required function.
        outside=[n for item in tree.body if not isinstance(item,(_ast.FunctionDef,_ast.ClassDef)) for n in _ast.walk(item)]
        if not any(isinstance(n,_ast.Call) and _name(n.func)==name for n in outside):
            return _format({'status':'condition','message':name+'() 함수를 호출하여 결과를 출력하세요.'})
    for name in rules.get('calls',[]):
        if not any(resolve(n.func).split('.')[-1]==name for n in calls):
            return _format({'status':'condition','message':name+'()를 사용하세요.'})
    found = {
        'fstring':any(isinstance(n,_ast.JoinedStr) for n in nodes),
        'if':any(isinstance(n,(_ast.If,_ast.IfExp)) for n in nodes),
        'loop':any(isinstance(n,(_ast.For,_ast.While)) for n in nodes),
        'slice':any(isinstance(n,_ast.Slice) for n in nodes),
        'slice_or_negative_index':any(isinstance(n,_ast.Slice) or (isinstance(n,_ast.Subscript) and isinstance(n.slice,_ast.UnaryOp) and isinstance(n.slice.op,_ast.USub)) for n in nodes),
        'unpack':any(isinstance(n,_ast.Assign) and any(isinstance(t,(_ast.Tuple,_ast.List)) for t in n.targets) for n in nodes),
        'listcomp':any(isinstance(n,_ast.ListComp) for n in nodes),
        'reverse_sort':any(_name(n.func).endswith('.sort') and any(k.arg=='reverse' and isinstance(k.value,_ast.Constant) and k.value.value is True for k in n.keywords) for n in calls),
    }
    labels={'fstring':'f-string', 'if':'if 조건문','loop':'반복문','slice':'슬라이싱','slice_or_negative_index':'음수 인덱스 또는 슬라이싱','unpack':'언패킹','listcomp':'리스트 컴프리헨션','reverse_sort':'sort(reverse=True)'}
    for required in rules.get('require',[]):
        if not found.get(required,False): return _format({'status':'condition','message':labels.get(required,required)+' 조건을 확인하세요.'})
    return _format({'status':'ready'})

def _function_check(question, ns, stdin):
    if not 91 <= question <= 100: return
    values=list(map(int,stdin.split()))
    a=values[0]
    b=values[1] if len(values)>1 else None
    def checked(name, args, expected, boolean=False):
        result=ns[name](*args)
        if (boolean and type(result) is not bool) or result!=expected:
            raise ValueError(name+'()의 반환값이 조건과 다릅니다.')
    if question==91: checked('square',(a,),a*a)
    elif question==92: checked('max2',(a,b),max(a,b))
    elif question==93: checked('is_even',(a,),a%2==0,True)
    elif question==94: checked('sum_to',(a,),a*(a+1)//2)
    elif question==95: checked('factorial',(a,),_math.factorial(a))
    elif question==96: checked('gcd',(a,b),_math.gcd(a,b))
    elif question==97: checked('sum_list',(list(values),),sum(values))
    elif question==98:
        original=list(values);expected=list(values);expected[0]=99
        checked('change_first',(original,),expected)
        if original!=values: raise ValueError('change_first()는 원본 리스트를 변경하면 안 됩니다.')
    elif question==99:
        checked('add',(a,b),a+b);checked('sub',(a,b),a-b);checked('mul',(a,b),a*b)
    elif question==100:
        result=ns['analyze'](list(values))
        if not isinstance(result,(list,tuple)) or len(result)!=2 or not _math.isclose(result[0],sum(values)/len(values),abs_tol=1e-9) or result[1]!=max(values):
            raise ValueError('analyze()는 평균과 최고점을 반환해야 합니다.')

def execute_case(source, stdin, question):
    old_stdin,old_stdout,old_stderr=_sys.stdin,_sys.stdout,_sys.stderr
    output,err=_LimitedOutput(),_LimitedOutput()
    namespace={'__name__':'__main__','__builtins__':dict(vars(_builtins),__import__=_practice_import)}
    _sys.stdin=_io.StringIO(stdin)
    try:
        with _contextlib.redirect_stdout(output),_contextlib.redirect_stderr(err):
            try:
                exec(compile(source,'<student>','exec'),namespace)
            except SystemExit as exc:
                if exc.code not in (None,0): raise
        if output.exceeded or err.exceeded: raise _OutputLimit()
        actual=output.getvalue()
        # Verify the required functions' actual return contracts independently of stdout.
        if 91<=question<=100:
            try:
                other=_LimitedOutput()
                with _contextlib.redirect_stdout(other),_contextlib.redirect_stderr(other): _function_check(question,namespace,stdin)
            except BaseException as exc:
                return _format({'status':'condition','output':actual,'message':str(exc)[:400] or '함수 반환 조건을 확인하세요.'})
        return _format({'status':'ok','output':actual})
    except _OutputLimit:
        return _format({'status':'output_limit','message':'출력은 12,000자까지 지원합니다.'})
    except BaseException as exc:
        frames=[f for f in _traceback.extract_tb(exc.__traceback__) if f.filename=='<student>']
        return _format({'status':'runtime','message':type(exc).__name__+': '+str(exc)[:400],'line':frames[-1].lineno if frames else None})
    finally:
        _sys.stdin,_sys.stdout,_sys.stderr=old_stdin,old_stdout,old_stderr
`;
// The parent sends source via structured clone, never interpolates student code into HTML or JS.
export const PYTHON_WORKER_SOURCE=`(async()=>{try{importScripts(${JSON.stringify(PYODIDE_BASE+"pyodide.js")});
const py = await loadPyodide({indexURL:${JSON.stringify(PYODIDE_BASE)}});
py.runPython(${JSON.stringify(PYTHON_HARNESS)});
const inspect=py.globals.get('inspect_submission'),execute=py.globals.get('execute_case');
let source='',question=0;
self.postMessage({type:'ready'});
self.onmessage=({data})=>{
 try {
  if(data.type==='inspect'){source=String(data.code);question=Number(data.question);self.postMessage({id:data.id,...JSON.parse(inspect(source,JSON.stringify(data.rules||{})))});}
  else if(data.type==='case'){self.postMessage({id:data.id,...JSON.parse(execute(source,String(data.stdin),question))});}
 }catch(error){self.postMessage({id:data.id,status:'engine_error',message:'Python 실행 환경을 다시 시작해 주세요.'});}
};}catch(error){self.postMessage({type:'fatal',message:String(error)});}})();`;
