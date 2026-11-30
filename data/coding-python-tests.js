// Shared, versioned Python practice inputs and expected outputs. Browser-side checks are self-study, not secure exam cases.
export const PYTHON_TEST_REVISION="20261130-python-judge-1";
const existing={
4:[["0\n","0"],["100\n","100"]],
5:[["0\n","0.00"],["99.25\n","99.25"]],
6:[["-1 0\n","-1\n0"]],
8:[["-1 -2 -3\n","-6"],["0 0 0\n","0"]],
11:[["-6\n","36"],["0\n","0"]],
13:[["3 5\n","0 3"],["10 1\n","10 0"]],
15:[["0 4\n","0.0"]],
16:[["-40\n","-40.0"]],
17:[["0\n","0 0 0"],["60\n","0 1 0"],["3600\n","1 0 0"]],
18:[["7 7\n","7 7"]],
20:[["-2\n","-2"],["0\n","2"]],
21:[["0\n","ZERO"],["3\n","POSITIVE"]],
22:[["5 3\n","5"]],
23:[["-5 -2 -3\n","-2"]],
25:[["90\n","A"],["60\n","D"],["59\n","F"]],
26:[["1900\n","COMMON"],["2024\n","LEAP"],["2100\n","COMMON"]],
29:[["2 2\n","="],["3 2\n",">"]],
30:[["4 7 2\n","3"],["3 7 2\n","14"]],
31:[["0\n","OUT"],["1\n","IN"],["101\n","OUT"]],
32:[["a\n","OTHER"]],
34:[["1900 2\n","28"],["2024 4\n","30"],["2023 12\n","31"]],
35:[["10000\n","9500"],["50000\n","45000"],["9999\n","9999"]],
36:[["1\n","1"],["20\n","1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20"]],
37:[["1\n","1"]],
38:[["2\n","2"]],
39:[["3\n","3"]],
40:[["1\n","1"],["2\n","1"]],
42:[["0\n","1"],["12\n","479001600"]],
43:[["0 0\n","1"],["-2 3\n","-8"]],
44:[["9\n",Array.from({length:9},(_,i)=>'9*'+(i+1)+'='+(9*(i+1))).join('\n')]],
46:[["1 1\n","*"]],
47:[["1\n","*"]],
48:[["1\n","*"]],
49:[["0\n","1"],["1000\n","4"]],
50:[["0\n","0"],["100\n","1"]],
51:[["0\n","0"],["1000\n","1"]],
52:[["2\n","PRIME"],["4\n","COMPOSITE"],["9\n","COMPOSITE"]],
53:[["1\n","1"],["9\n","3"]],
54:[["3 5\n","1"],["10 10\n","10"]],
55:[["4 6\n","12"],["7 7\n","7"]],
56:[["-1 -2 -3 -4 -5\n","-15"]],
57:[["1 1 1 2 3\n","1.6"]],
58:[["-10 -5 -12 -3 -9\n","-3 -12"]],
59:[["0 -2 -3 8 9\n","3"]],
60:[["5 4 3 2 1\n","1 2 3 4 5"]],
61:[["1 2 3 4 5\n9\n","-1"],["1 2 3 4 5\n1\n","0"]],
62:[["1 2 3 4 5\n9 8\n","1 2 3 4 5"]],
64:[["5 4 3 2 1\n","1 2 3 4 5"],["2 2 2 2 2\n","2 2 2 2 2"]],
66:[["Z\n","90"],["0\n","48"]],
67:[["a\n","A"],["z\n","Z"]],
68:[["a\n","OTHER"],["0\n","DIGIT"]],
70:[["a\n","1"]],
73:[["-1 -2 -3\n0 2\n","-1 -2 -3 0 2"]],
74:[["2 2 2 2 2\n","2 2 2 2 2"]],
75:[["9 0 1\n","9 99"]],
76:[["7 8 9\n","7 9"]],
77:[["2 2\n","0"]],
79:[["1 3 5 7 9\n","EMPTY"]],
80:[["0 1 2 3 4\n","4 3 2 1 0"]],
81:[["Kim 90 Lee 80 Park 70\nNone\n","-1"]],
82:[["bbb\n","b:3"]],
83:[["Kim 80 Lee 70\nLee 0\n","0"]],
84:[["Kim 80 Lee 90 Park 90\n","Lee"]],
85:[["z 1 y 2 x 3\n","x y z"]],
86:[["1 1 1 1 1\n","1"]],
87:[["1 2 3 4\n5 6 7 8\n","EMPTY"]],
88:[["2 2 2 2\n3 3 3 3\n","2 3"]],
89:[["1 2 3 4\n1 2 3 4\n","EMPTY"]],
90:[["abc\n","a"],["bbaa\n","a"]],
91:[["-5\n","25"]],
92:[["9 3\n","9"]],
93:[["7\n","ODD"]],
94:[["1\n","1"],["100\n","5050"]],
95:[["0\n","1"],["12\n","479001600"]],
96:[["3 5\n","1"]],
97:[["-1 -2 -3 -4 -5\n","-15"]],
98:[["0 0 0\n","0 99"]],
99:[["4 2 1\n","6"],["4 2 2\n","2"]],
100:[["0 0 0 0 0\n","0.0 0"],["100 100 100 100 100\n","100.0 100"]]
};
const extra={
1:[["0\n0","0"],["-3\n5","2"],["-10\n-20","-30"],["10000\n20000","30000"]],
6:[["5 5","5\n5"]],7:[["a","a"],["M","M"]],9:[["Alex","Hello, Alex!"],["Z","Hello, Z!"]],10:[["-7 Z","-7 Z"],["0 b","0 b"]],12:[["0 5","5\n-5\n0"],["-3 -2","-5\n-1\n6"]],14:[["1 1","1 4"],["8 2","16 20"]],15:[["2.5 3","3.8"]],16:[["100","212.0"]],18:[["-5 0","0 -5"]],19:[["0","1 -1"],["-3","-2 -4"]],22:[["-4 -1","-1"]],23:[["9 3 2","9"],["4 4 4","4"]],24:[["0","EVEN"],["-3","ODD"],["-8","EVEN"]],25:[["80","B"],["70","C"],["89","B"],["79","C"]],26:[["2000","LEAP"],["2023","COMMON"]],27:[["19","ADULT"],["0","MINOR"],["40","ADULT"]],28:[["15","YES"],["3","NO"],["10","NO"]],30:[["1 7 2","9"],["2 7 2","5"]],31:[["100","IN"]],32:[["Z","UPPER"]],33:[["4 3 2 1","1"],["-2 -2 -2 -2","-2"]],34:[["2000 2","29"]],35:[["49999","47500"]],37:[["5","5 4 3 2 1"]],38:[["9","2 4 6 8"]],39:[["6","3 6"]],41:[["1","1"],["10","55"],["100","5050"]],44:[["5",Array.from({length:9},(_,i)=>'5*'+(i+1)+'='+(5*(i+1))).join('\n')]],46:[["3 2","**\n**\n**"]],47:[["4","*\n**\n***\n****"]],48:[["4","****\n***\n**\n*"]],56:[["0 0 0 0 0","0"]],57:[["-1 -2 -3 -4 -5","-3.0"]],58:[["6 6 6 6 6","6 6"]],59:[["1 3 5 7 9","0"]],60:[["-1 0 2 -3 4","4 -3 2 0 -1"]],62:[["1 1 1 1 1\n1 0","0 0 0 0 0"]],63:[["5 5 5 5 5","0 0 0 0"],["5 3 2 0 -3","-2 -1 -2 -3"]],65:[["0 0 0 1 2 3","0 6"],["-1 -2 -3 4 0 -4","-6 0"]],69:[["Python","Python"],["A","A"]],70:[["abcdefg","7"]],71:[["-1 0 5 6 7","-1 0 5"],["9 8 7 6 5","9 8 7"]],72:[["-1 0 5 6 7","6 7"],["9 8 7 6 5","6 5"]],73:[["1 1 1\n1 1","1 1 1 1 1"]],74:[["0 -2 3 -2 1","-2 -2 0 1 3"]],75:[["-4 7 8","-4 99"]],76:[["-1 0 -3","-1 -3"]],77:[["-3 4","-7"]],78:[["0 0 0 0 0","0 0 0 0 0"],["-1 2 -3 4 -5","1 4 9 16 25"]],79:[["0 -2 4 -6 8","0 -2 4 -6 8"]],80:[["3 3 0 -1 -1","3 3 0 -1 -1"]],81:[["Bob 0 Ann 100 Tom 70\nBob","0"]],82:[["caba","a:2\nb:1\nc:1"]],83:[["Ann 5 Bob 8\nBob 100","100"]],84:[["Ann 0 Bob 1 Tom 2","Tom"]],85:[["cat 2 ant 3 bee 1","ant bee cat"]],86:[["-2 -1 0 1 2","5"]],87:[["1 1 2 2\n2 2 3 3","2"]],88:[["-1 -1 0 0\n0 1 1 2","-1 0 1 2"]],89:[["-1 -1 0 0\n0 1 1 2","-1"]],91:[["0","0"]],92:[["-5 -2","-2"]],93:[["0","EVEN"]],96:[["18 18","18"]],97:[["0 0 0 0 0","0"]],98:[["-5 1 2 3","-5 99"]],99:[["-2 3 2","-5"]],100:[["0 1 2 3 4","2.0 4"]]
};

export function pythonTestCases(question){
 if(!question||!/^PY-(?:00[1-9]|0[1-9][0-9]|100)$/.test(question.id))throw new Error("INVALID_PYTHON_QUESTION");
 const n=Number(question.id.slice(3));
 const lines=s=>String(s).replace(/\r\n/g,"\n");
 const input=s=>{const text=lines(s);return text&&!text.endsWith("\n")?text+"\n":text;};
 const rows=[[question.input==="입력 없음"?"":question.input,question.output],...(existing[n]||[]),...(extra[n]||[])];
 const cases=new Map();for(const [stdin,expected] of rows){const key=input(stdin);if(cases.has(key)&&cases.get(key).expected!==lines(expected))throw new Error("CONFLICTING_PYTHON_TEST");cases.set(key,{stdin:key,expected:lines(expected)});}
 return [...cases.values()];
}
// Only explicit exercise conditions that can reasonably be recognized syntactically are enforced.
const rules={
 5:{require:["fstring"]},23:{require:["if"],forbid:["max"]},33:{forbid:["min"]},42:{require:["loop"],forbidQualified:["math.factorial"]},43:{require:["loop"],forbid:["pow"],noPower:true},49:{forbid:["str"]},50:{forbid:["str"]},51:{forbid:["str"]},54:{forbidQualified:["math.gcd"]},56:{require:["loop"],forbid:["sum"]},58:{forbid:["max","min"]},60:{forbid:["reversed","reverse"],noSlice:true},64:{forbid:["sort","sorted"]},70:{require:["loop"],forbid:["len"]},71:{require:["slice"]},72:{require:["slice_or_negative_index"]},73:{calls:["append"]},74:{calls:["sorted"]},75:{calls:["copy"]},77:{require:["unpack"]},78:{require:["listcomp"]},80:{require:["reverse_sort"]},91:{functions:["square"]},92:{functions:["max2"],forbid:["max"]},93:{functions:["is_even"]},94:{functions:["sum_to"],require:["loop"],forbid:["sum"]},95:{functions:["factorial"],require:["loop"],forbidQualified:["math.factorial"]},96:{functions:["gcd"],forbidQualified:["math.gcd"]},97:{functions:["sum_list"],forbid:["sum"]},98:{functions:["change_first"]},99:{functions:["add","sub","mul"]},100:{functions:["analyze"]}
};
export function pythonConditions(questionId){return rules[Number(String(questionId).slice(3))]||{};}
export function normalizePythonOutput(value){return String(value??"").replace(/\r\n/g,"\n").replace(/\n$/,"");}
