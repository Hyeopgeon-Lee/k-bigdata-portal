import assert from 'node:assert/strict';
import test from 'node:test';
import {resolveJavaSubmission as resolve} from '../js/java-source-entry.mjs';
const main='public static void main(String[] args) {}';
const cases=[
 ['existing Main','public class Main {'+main+'}', 'Main.java','Main'],
 ['arbitrary name','public class Code15 {'+main+'}', 'Code15.java','Code15'],
 ['constructor and references','public class Solution { Solution(){} '+main+' }','Solution.java','Solution'],
 ['no public class','class Helper {} class HelloWorld {'+main+'}', 'HelloWorld.java','HelloWorld'],
 ['main in non-public helper','public class Helper {} class Program {'+main+'}', 'Helper.java','Program'],
 ['multiple main methods with public one','class Helper {'+main+'} public class Program {'+main+'}', 'Program.java','Program'],
 ['comments and literals','/* public class Fake {} */ public class Real { String s="public class Fake{}"; char c=\'}\'; // class Fake\n'+main+'}', 'Real.java','Real'],
 ['nested main not selected','class Helper { static class Nested {'+main+'} } public class Real {'+main+'}', 'Real.java','Real'],
 ['annotation argument and modifiers','@SuppressWarnings(value="public class Fake") public final class Real { static public void main(final java.lang.String a[]) {} }','Real.java','Real'],
 ['varargs','class Real { public static void main(String... args) {} }','Real.java','Real'],
 ['package','package com.example; public class Program {'+main+'}', 'com/example/Program.java','com.example.Program'],
 ['Unicode identifier','public class 연습 {'+main+'}', '연습.java','연습'],
 ['Unicode escape','public cl\\u0061ss C\\u006fde15 {'+main+'}', 'Code15.java','Code15'],
 ['dollar identifier','public class $Program_1 {'+main+'}', '$Program_1.java','$Program_1'],
 ['text block','public class Real { String s="""\npublic class Fake {\n"""; '+main+'}', 'Real.java','Real'],
];
for(const [description,source,file,className] of cases)test(description,()=>{
 const r=resolve(source);assert.ok(r.ok,r.message);assert.equal(r.request.entry,file);assert.equal(r.request.mainClass,className);assert.deepEqual(r.request.files,[{path:file,content:source}]);
});
for(const [description,source] of [
 ['missing class','not Java'],['missing main','public class Main {}'],['wrong main parameters','class Main {public static void main(int[] args){}}'],['wrong main modifiers','class Main { static void main(String[] args){} }'],['nested main only','class Main{static class Nested{'+main+'}}'],['duplicate public classes','public class A {'+main+'} public class B{}'],['ambiguous main','class A{'+main+'} class B{'+main+'}'],['unsafe package','package ../other; public class A{'+main+'}'],['fake main','public class A{String s="'+main+'";}']
])test(description,()=>{const r=resolve(source);assert.equal(r.ok,false);assert.ok(r.message);});
