// Real pinned compiler and runtime, not a stub. Source is never rewritten.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {loadJavaGcEngine,compileJavaGc} from '../js/java-wasm-core.mjs';
import {resolveJavaSubmission} from '../js/java-source-entry.mjs';
import {executeC} from '../js/c-wasm-core.mjs';
const read=n=>new Uint8Array(gunzipSync(readFileSync(new URL('../assets/java-wasm/v0.2.0-p1/'+n+'.gz',import.meta.url))));
const libs={sdk:read('sdk.bin'),runtime:read('runtime.bin')},engine=await loadJavaGcEngine(read('compiler.wasm'));
const print='public static void main(String[] args){System.out.println("OK");}';
const code15=`import java.util.Scanner;
public class Code15 {
    public static void main(String[] args) {
        Scanner s = new Scanner(System.in);
        int a = s.nextInt();
        if(a > 0) System.out.println("POSITIVE");
        else if(a == 0) System.out.println("ZERO");
        else System.out.println("NEGATIVE");
        s.close();
    }
}`;
const samples=[
 ['Code15',code15,[['5\n','POSITIVE'],['0\n','ZERO'],['-3\n','NEGATIVE']]],
 ['Main','public class Main {'+print+'}',[['','OK']]],
 ['HelloWorld','public class HelloWorld {'+print+'}',[['','OK']]],
 ['Solution with constructor and self-reference','public class Solution { Solution(){} public static void main(String[] args){Solution s=new Solution(); System.out.println(s.answer());} int answer(){return 7;} }',[['','7']]],
 ['non-public with helper','class Helper {static int answer(){return 9;}} class Example {public static void main(String[] a){System.out.println(Helper.answer());}}',[['','9']]],
 ['public helper and nonpublic launch','public class Helper {} class Program {'+print+'}',[['','OK']]],
 ['package and varargs','package com.example; public class Program {public static void main(String... args){System.out.println("OK");}}',[['','OK']]],
 ['comments and literal','/* public class Fake {} */ public class Actual{static final String fake="class Fake"; '+print+'}',[['','OK']]],
 ['Unicode class','public class 연습 {'+print+'}',[['','OK']]],
 ['dollar class','public class $Program_1 {'+print+'}',[['','OK']]],
 ['Unicode escapes','public cl\\u0061ss C\\u006fde15 {'+print+'}',[['','OK']]],
];
let count=0;
for(const [name,source,examples] of samples){
 const plan=resolveJavaSubmission(source);assert.ok(plan.ok,name+' '+plan.message);
 const r=await compileJavaGc(engine,plan.request,libs);assert.ok(r.success,name+' '+r.stderr);
 const mod=await WebAssembly.compile(r.wasm);
 for(const [stdin,expected] of examples){const exec=await executeC(mod,stdin);assert.equal(exec.status,'ok',name+' '+exec.message);assert.equal(exec.output.trim(),expected,name);count++;}
 console.log('PASS',name,examples.length);
}
const bad=resolveJavaSubmission('public class Bad { public static void main(String[] args) { not Java; } }');assert.ok(bad.ok);
const r=await compileJavaGc(engine,bad.request,libs);assert.equal(r.success,false);assert.ok(r.stderr);
console.log('PASS compile error; '+samples.length+' named submissions / '+count+' output cases');
