// Report readiness before any time-limited student execution.
import {executeC} from './c-wasm-core.mjs';
self.onmessage=async({data:{module,stdin}})=>{
 postMessage({phase:'running'});
 try{postMessage(await executeC(module,stdin));}
 catch(e){postMessage({status:'engine_error',message:String(e.message||e).slice(0,400)});}
};
postMessage({phase:'ready'});
