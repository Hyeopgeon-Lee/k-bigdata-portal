// Adapted from wasm-oj/forge at 5a8edfb54f6acdece61c5c7129991de7392bfd4c; MIT.
                                                   
                                                                                 
import { compileJavaModule, defaults, hasStringBuiltins } from "./vendor/teavm-java/java-compiler-runtime.mjs";
import { jsBodyFactories } from "./vendor/teavm-java/java-compiler-bindings.mjs";

                              
               
                                
                  
                          
                     
 

                                 
                                 
                                           
                                                     
                                                                         
                     
                                                    
                                                                                                         
                                                           
 

                               
                                   
 

export async function loadJavaGcEngine(bytes            )                        {
  const wasmModule = await compileJavaModule(bytes);
  const imports                      = {};
  const exports                          = {};
  const context = defaults(imports, exports, { jsBodyFactories }, wasmModule, await hasStringBuiltins());
  const instance = await WebAssembly.instantiate(wasmModule, imports);
  context.supplyExports(instance.exports);
  for (const [key, value] of Object.entries(instance.exports)) {
    if (value instanceof WebAssembly.Global) Object.defineProperty(exports, key, { get: () => value.value });
  }
  if (typeof exports.createCompiler !== "function") throw new Error("The pinned Java compiler has no createCompiler export.");
  return exports                           ;
}

export async function compileJavaGc(
  engine              ,
  request                    ,
  classlibs                                          ,
)                             {
  const entry = request.files.find((file) => file.path === request.entry);
  if (!entry) throw new Error(`Java entry '${request.entry}' does not exist.`);
  const compiler = engine.createCompiler();
  compiler.setSdk(new Int8Array(classlibs.sdk.buffer, classlibs.sdk.byteOffset, classlibs.sdk.byteLength));
  compiler.setTeaVMClasslib(new Int8Array(classlibs.runtime.buffer, classlibs.runtime.byteOffset, classlibs.runtime.byteLength));
  const diagnostics               = [];
  const backendErrors           = [];
  compiler.onDiagnostic((diagnostic) => {
    if (diagnostic.type !== "javac") {
      if (diagnostic.severity === "error") backendErrors.push(diagnostic.message);
      return;
    }
    diagnostics.push({
      severity: diagnostic.severity,
      message: diagnostic.message,
      source: "java",
      line: Math.max(1, diagnostic.lineNumber),
      column: 1,
      file: diagnostic.fileName ?? request.entry,
    });
  });
  for (const file of request.files) {
    if (file.path.endsWith(".java")) compiler.addSourceFile(file.path, file.content);
  }
  const compiled = compiler.compile();
  const stderr = diagnostics.map((diagnostic) => `${diagnostic.file ?? request.entry}:${diagnostic.line ?? 1}: ${diagnostic.severity}: ${diagnostic.message}`).join("\n");
  if (diagnostics.some((diagnostic) => diagnostic.severity === "error")) {
    return { success: false, stdout: "", stderr, diagnostics };
  }
  if (!compiled) throw new Error("Java compilation failed without source diagnostics.");
  const mainClass = request.mainClass ?? compiler.findEntryClass(request.entry);
  if (!mainClass) throw new Error(`Java entry '${request.entry}' did not emit its named class.`);
  const generated = compiler.generateWebAssembly({
    mainClass,
    outputName: "app",
    optimization: request.optimization,
  });
  if (!generated || backendErrors.length) {
    throw new Error(`Java WASI backend failed.${backendErrors.length ? `\n${backendErrors.join("\n")}` : ""}`);
  }
  const output = compiler.getWebAssemblyOutputFile("app");
  if (!output) throw new Error("Java compiler did not produce app.wasm.");
  const wasm = Uint8Array.from(output);
  try {
    await WebAssembly.compile(wasm);
  } catch (cause) {
    throw new Error("Java compiler produced invalid WebAssembly.", { cause });
  }
  return { success: true, stdout: "", stderr, diagnostics, wasm };
}

export const JAVA_ENGINE="wasm-oj-teavm-0.13.1-p1";
