// 가상의 학생·상품 데이터. 모든 문제는 독립된 메모리 DB에서 실행된다.
export const schema = {
 department: {ddl:"CREATE TABLE department (id INTEGER PRIMARY KEY, name TEXT NOT NULL)",columns:["id","name"]},
 student: {ddl:"CREATE TABLE student (id INTEGER PRIMARY KEY, name TEXT NOT NULL, dept_id INTEGER, grade INTEGER DEFAULT 1, score INTEGER, email TEXT)",columns:["id","name","dept_id","grade","score","email"]},
 product: {ddl:"CREATE TABLE product (id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, price INTEGER NOT NULL, stock INTEGER DEFAULT 0)",columns:["id","name","category","price","stock"]},
 student_archive:{ddl:"CREATE TABLE student_archive (id INTEGER PRIMARY KEY, name TEXT NOT NULL, score INTEGER)",columns:["id","name","score"]},
 product_archive:{ddl:"CREATE TABLE product_archive (id INTEGER PRIMARY KEY, name TEXT NOT NULL, price INTEGER)",columns:["id","name","price"]}
};
const base=[
 {department:[[1,"빅데이터"],[2,"소프트웨어"],[3,"정보보안"],[4,"디자인"]],student:[[1,"민준",1,1,90,"min@example.test"],[2,"서연",2,2,75,null],[3,"지호",1,2,85,"ji@example.test"],[4,"하윤",3,1,60,null],[5,"도윤",2,1,95,"do@example.test"],[6,"지민",null,2,null,null],[7,"유나",1,1,80,"yu@example.test"]],product:[[1,"노트","문구",3000,20],[2,"펜","문구",1500,0],[3,"키보드","전자",30000,5],[4,"마우스","전자",15000,12],[5,"머그컵","생활",8000,3],[6,"가방","생활",25000,0],[7,"연필","문구",1000,8]]},
 {department:[[1,"데이터"],[2,"개발"],[3,"보안"],[4,"디자인"]],student:[[1,"민서",2,2,80,null],[2,"서진",1,1,96,"seo@example.test"],[3,"지우",3,1,70,null],[4,"하진",2,2,75,"ha@example.test"],[5,"도현",1,2,60,null],[6,"지윤",null,1,null,"jy@example.test"],[7,"유진",3,2,88,null],[8,"정우",1,1,90,"jw@example.test"]],product:[[1,"노트","문구",4000,0],[2,"펜","문구",2000,9],[3,"키보드","전자",45000,1],[4,"마우스","전자",12000,20],[5,"머그컵","생활",10000,0],[6,"가방","생활",20000,4],[7,"연필","문구",900,15],[8,"스피커","전자",18000,6]]},
 {department:[[1,"빅데이터"],[2,"소프트웨어"],[3,"정보보안"],[4,"디자인"],[5,"클라우드"]],student:[[1,"민지",1,2,65,null],[2,"서아",3,1,85,"sa@example.test"],[3,"지민",2,1,99,null],[4,"하나",1,2,80,"hn@example.test"],[5,"도영",3,2,75,null],[6,"지호",null,1,null,null],[7,"유리",2,2,90,"yr@example.test"],[8,"태윤",4,1,55,null]],product:[[1,"노트","문구",2500,11],[2,"펜","문구",1000,0],[3,"키보드","전자",35000,3],[4,"마우스","전자",22000,0],[5,"머그컵","생활",6000,10],[6,"가방","생활",32000,2],[7,"연필","문구",2000,0],[8,"스피커","전자",35000,1]]}
];
export const fixtures=base.map(x=>({...x,student_archive:[],product_archive:[]}));
const S="student",P="product",D="department",A="student_archive",B="product_archive";
// [제목, 요구사항, SQL, 사용 테이블, 핵심 힌트, 순서 중요 여부]
const select=[
["전체 학생 조회","student 테이블의 모든 열과 모든 행을 조회하시오.","SELECT * FROM student;",[S],"모든 열을 선택하는 기호를 사용하세요."],
["학생 이름과 점수","학생의 name과 score만 이 순서대로 조회하시오.","SELECT name, score FROM student;",[S],"SELECT 뒤에 필요한 열만 쉼표로 구분하세요."],
["상품명과 가격","product에서 name, price를 조회하시오.","SELECT name, price FROM product;",[P],"두 열만 선택하세요."],
["80점 이상 학생","score가 80 이상인 학생의 id, name, score를 조회하시오.","SELECT id,name,score FROM student WHERE score >= 80;",[S],"WHERE와 >=를 사용하세요."],
["1학년 학생","grade가 1인 학생의 id와 name을 조회하시오.","SELECT id,name FROM student WHERE grade=1;",[S],"숫자 조건은 따옴표 없이 비교하세요."],
["품절 상품","stock이 0인 상품의 id, name을 조회하시오.","SELECT id,name FROM product WHERE stock=0;",[P],"재고를 0과 비교하세요."],
["둘 이상의 조건","2학년이고 score가 80 이상인 학생의 id, name을 조회하시오.","SELECT id,name FROM student WHERE grade=2 AND score>=80;",[S],"두 조건을 AND로 연결하세요."],
["저렴하거나 품절","price가 2000 미만이거나 stock이 0인 상품의 id, name을 조회하시오.","SELECT id,name FROM product WHERE price<2000 OR stock=0;",[P],"OR는 두 조건 중 하나라도 참이면 됩니다."],
["범위 검색","score가 70 이상 85 이하인 학생의 id, score를 조회하시오.","SELECT id,score FROM student WHERE score BETWEEN 70 AND 85;",[S],"BETWEEN은 양쪽 경계값을 포함합니다."],
["분류 선택","category가 문구 또는 생활인 상품의 id, name을 조회하시오.","SELECT id,name FROM product WHERE category IN ('문구','생활');",[P],"IN에 문자열 목록을 넣으세요."],
["전자 제품 제외","category가 전자가 아닌 상품의 id, name을 조회하시오.","SELECT id,name FROM product WHERE category <> '전자';",[P],"같지 않음을 나타내는 비교 연산자를 사용하세요."],
["이름 접두어 검색","name이 민으로 시작하는 학생의 id, name을 조회하시오.","SELECT id,name FROM student WHERE name LIKE '민%';",[S],"LIKE와 % 와일드카드를 활용하세요."],
["이메일 미등록","email이 NULL인 학생의 id, name을 조회하시오.","SELECT id,name FROM student WHERE email IS NULL;",[S],"NULL은 IS NULL로 검사하세요."],
["성적 등록 학생","score가 NULL이 아닌 학생의 id, score를 조회하시오.","SELECT id,score FROM student WHERE score IS NOT NULL;",[S],"IS NOT NULL을 사용하세요."],
["상품 분류 중복 제거","product의 category를 중복 없이 조회하시오.","SELECT DISTINCT category FROM product;",[P],"DISTINCT는 같은 값의 반복을 제거합니다."],
["가격 오름차순","상품의 id, name, price를 price 오름차순, 가격이 같으면 id 오름차순으로 조회하시오.","SELECT id,name,price FROM product ORDER BY price ASC,id ASC;",[P],"ORDER BY 뒤에 정렬 열을 순서대로 적으세요.",true],
["점수 내림차순","점수가 있는 학생의 id, name, score를 점수 내림차순, 동점은 id 오름차순으로 조회하시오.","SELECT id,name,score FROM student WHERE score IS NOT NULL ORDER BY score DESC,id;",[S],"NULL을 제외하고 DESC로 정렬하세요.",true],
["상위 3개 고가 상품","price가 높은 순서로 상위 3개 상품의 id, name, price를 조회하시오. 동점은 id 오름차순으로 정렬하시오.","SELECT id,name,price FROM product ORDER BY price DESC,id LIMIT 3;",[P],"ORDER BY와 LIMIT을 함께 사용하세요.",true],
["전체 학생 수","학생 수를 한 열로 조회하시오.","SELECT COUNT(*) FROM student;",[S],"COUNT(*)는 모든 행을 셉니다."],
["등록된 점수 수","NULL이 아닌 score의 개수를 조회하시오.","SELECT COUNT(score) FROM student;",[S],"COUNT(열)은 NULL을 제외합니다."],
["상품 총재고","상품의 stock 합계를 조회하시오.","SELECT SUM(stock) FROM product;",[P],"SUM으로 수량을 더하세요."],
["평균 점수","NULL을 제외한 score 평균을 소수 둘째 자리까지 반올림하여 조회하시오.","SELECT ROUND(AVG(score),2) FROM student;",[S],"AVG와 ROUND를 중첩하세요."],
["가격 범위","상품 가격의 최솟값과 최댓값을 이 순서대로 조회하시오.","SELECT MIN(price),MAX(price) FROM product;",[P],"MIN과 MAX를 사용하세요."],
["학년별 인원","grade와 학년별 학생 수를 조회하시오.","SELECT grade,COUNT(*) FROM student GROUP BY grade;",[S],"grade를 기준으로 GROUP BY 하세요."],
["분류별 총재고","category와 분류별 stock 합계를 조회하시오.","SELECT category,SUM(stock) FROM product GROUP BY category;",[P],"그룹별 SUM을 구하세요."],
["인원이 많은 학년","학생이 3명 이상인 grade와 학생 수를 조회하시오.","SELECT grade,COUNT(*) FROM student GROUP BY grade HAVING COUNT(*)>=3;",[S],"집계 결과 조건은 HAVING을 사용하세요."],
["분류별 평균 가격","category와 분류별 평균 price를 소수 둘째 자리까지 반올림하여 조회하시오.","SELECT category,ROUND(AVG(price),2) FROM product GROUP BY category;",[P],"GROUP BY와 AVG를 사용하세요."],
["재고 금액 계산","상품의 id, name, price와 stock의 곱을 조회하시오.","SELECT id,name,price*stock FROM product;",[P],"SELECT에서 산술 연산을 사용할 수 있습니다."],
["재고 상태 표시","상품 id, name, stock이 0이면 품절, 아니면 판매중을 조회하시오.","SELECT id,name,CASE WHEN stock=0 THEN '품절' ELSE '판매중' END FROM product;",[P],"CASE WHEN 조건 THEN 값 ELSE 값 END를 이용하세요."],
["미등록 점수 대체","학생 id와 score를 조회하되 NULL은 0으로 표시하시오.","SELECT id,COALESCE(score,0) FROM student;",[S],"COALESCE의 두 번째 인수에 기본값을 지정하세요."],
["학생과 학과 연결","학과가 있는 학생의 name과 해당 department의 name을 조회하시오.","SELECT s.name,d.name FROM student s JOIN department d ON s.dept_id=d.id;",[S,D],"학과 번호와 학과 ID를 ON에서 연결하세요."],
["모든 학생과 학과","학과 미배정 학생도 포함하여 학생 id와 학과명을 조회하시오. 없는 학과명은 NULL로 표시하시오.","SELECT s.id,d.name FROM student s LEFT JOIN department d ON s.dept_id=d.id;",[S,D],"student를 왼쪽 테이블로 LEFT JOIN 하세요."],
["학과별 학생 수","학생이 없는 학과도 포함해 department.name과 학생 수를 조회하시오.","SELECT d.name,COUNT(s.id) FROM department d LEFT JOIN student s ON d.id=s.dept_id GROUP BY d.id,d.name;",[S,D],"LEFT JOIN 후 학생 ID를 세면 빈 학과는 0이 됩니다."],
["평균보다 높은 점수","전체 평균 score보다 높은 학생의 id와 score를 조회하시오.","SELECT id,score FROM student WHERE score>(SELECT AVG(score) FROM student);",[S],"서브쿼리에서 평균을 구하세요."],
["최고가 상품","가격이 전체 상품의 최대 가격인 상품의 id, name, price를 조회하시오.","SELECT id,name,price FROM product WHERE price=(SELECT MAX(price) FROM product);",[P],"MAX 결과와 비교하세요. 동점도 조회해야 합니다."],
["학생 없는 학과","소속 학생이 한 명도 없는 학과의 id와 name을 조회하시오.","SELECT d.id,d.name FROM department d WHERE NOT EXISTS (SELECT 1 FROM student s WHERE s.dept_id=d.id);",[S,D],"NOT EXISTS로 연관 행의 부재를 검사하세요."],
["상품명 글자 수","상품 id, name과 이름의 글자 수를 조회하시오.","SELECT id,name,LENGTH(name) FROM product;",[P],"LENGTH 함수를 사용하세요."],
["전자 재고 합계","category가 전자인 상품의 stock 합계를 조회하시오.","SELECT SUM(stock) FROM product WHERE category='전자';",[P],"WHERE로 대상 행을 먼저 좁히세요."],
["평균 점수 이상 학년","평균 score가 80 이상인 grade와 평균 점수를 소수 둘째 자리로 반올림하여 조회하시오.","SELECT grade,ROUND(AVG(score),2) FROM student GROUP BY grade HAVING AVG(score)>=80;",[S],"AVG 조건은 HAVING에 지정하세요."],
["가격순 두 번째부터","price 내림차순으로 정렬하고, 동점은 id 오름차순으로 정렬한 뒤 두 번째부터 2개 상품의 id, name, price를 조회하시오.","SELECT id,name,price FROM product ORDER BY price DESC,id LIMIT 2 OFFSET 1;",[P],"LIMIT 2와 OFFSET 1을 사용하세요.",true]
];
// [제목, 요구사항, SQL, 사용 테이블, 힌트]
const insert=[
["학생 한 명 추가","id=101, name=새봄, dept_id=1, grade=1, score=88, email=NULL인 학생을 추가하시오.","INSERT INTO student VALUES (101,'새봄',1,1,88,NULL);",[S],"INSERT INTO와 VALUES로 열 순서에 맞춰 값을 입력하세요."],
["상품 한 개 추가","id=101, name=파일, category=문구, price=2000, stock=15인 상품을 추가하시오.","INSERT INTO product VALUES (101,'파일','문구',2000,15);",[P],"문자열에는 작은따옴표를 사용하세요."],
["열 지정 삽입","학생 id=102, name=하늘만 지정해 추가하시오. 나머지는 테이블 기본값 또는 NULL을 사용하시오.","INSERT INTO student(id,name) VALUES(102,'하늘');",[S],"INSERT INTO 뒤에 입력할 열 목록을 지정하세요."],
["기본 재고로 등록","id=102, name=스탠드, category=전자, price=18000인 상품을 넣고 stock은 기본값을 사용하시오.","INSERT INTO product(id,name,category,price) VALUES(102,'스탠드','전자',18000);",[P],"stock 열을 생략하면 기본값이 적용됩니다."],
["이메일 NULL 학생 등록","id=103, name=수빈, dept_id=2, grade=2, score=72, email은 NULL인 학생을 추가하시오.","INSERT INTO student(id,name,dept_id,grade,score,email) VALUES(103,'수빈',2,2,72,NULL);",[S],"NULL은 문자열 'NULL'과 다릅니다."],
["미배정 학생 추가","id=104, name=재원, grade=1, score=79인 학생을 추가하시오. dept_id와 email은 NULL로 두시오.","INSERT INTO student(id,name,grade,score) VALUES(104,'재원',1,79);",[S],"소속 열과 이메일 열을 생략할 수 있습니다."],
["상품 재고 0 등록","id=103, name=책상, category=생활, price=60000, stock=0인 상품을 추가하시오.","INSERT INTO product VALUES(103,'책상','생활',60000,0);",[P],"재고 0도 정상적인 정수 값입니다."],
["학생 두 명 등록","id=105,name=예준,dept_id=1,grade=1,score=93,email=NULL 및 id=106,name=서희,dept_id=3,grade=2,score=81,email=NULL인 학생 두 명을 한 INSERT로 추가하시오.","INSERT INTO student VALUES(105,'예준',1,1,93,NULL),(106,'서희',3,2,81,NULL);",[S],"VALUES에 괄호로 묶은 행을 쉼표로 나열하세요."],
["상품 두 개 등록","id=104,name=지우개,category=문구,price=500,stock=30 및 id=105,name=텀블러,category=생활,price=12000,stock=8 상품을 한 INSERT로 추가하시오.","INSERT INTO product VALUES(104,'지우개','문구',500,30),(105,'텀블러','생활',12000,8);",[P],"각 행마다 다섯 값을 넣으세요."],
["학과 등록","id=101, name=인공지능인 학과를 추가하시오.","INSERT INTO department VALUES(101,'인공지능');",[D],"department의 두 열을 지정하세요."],
["이메일 포함 학생","id=107, name=정민, dept_id=2, grade=1, score=91, email=new@example.test인 학생을 추가하시오.","INSERT INTO student VALUES(107,'정민',2,1,91,'new@example.test');",[S],"이메일 값도 TEXT입니다."],
["성적 미입력 학생","id=108,name=예린,dept_id=1,grade=2이며 score와 email이 NULL인 학생을 추가하시오.","INSERT INTO student VALUES(108,'예린',1,2,NULL,NULL);",[S],"점수 미입력은 NULL로 표현하세요."],
["고득점 학생 보관","score가 90 이상인 학생의 id,name,score를 student_archive에 추가하시오.","INSERT INTO student_archive (id,name,score) SELECT id,name,score FROM student WHERE score>=90;",[S,A],"INSERT INTO 뒤에 SELECT를 연결하세요."],
["1학년 학생 보관","grade가 1인 학생의 id,name,score를 student_archive에 추가하시오.","INSERT INTO student_archive SELECT id,name,score FROM student WHERE grade=1;",[S,A],"SELECT의 열 순서와 대상 테이블 순서를 맞추세요."],
["성적 누락 보관","score가 NULL인 학생의 id,name,score를 student_archive에 추가하시오.","INSERT INTO student_archive SELECT id,name,score FROM student WHERE score IS NULL;",[S,A],"NULL 조건으로 삽입할 행을 고르세요."],
["품절 상품 보관","stock이 0인 상품의 id,name,price를 product_archive에 추가하시오.","INSERT INTO product_archive SELECT id,name,price FROM product WHERE stock=0;",[P,B],"조회한 결과를 INSERT의 입력으로 사용하세요."],
["고가 상품 보관","price가 20000 이상인 상품의 id,name,price를 product_archive에 추가하시오.","INSERT INTO product_archive SELECT id,name,price FROM product WHERE price>=20000;",[P,B],"WHERE로 가격 조건을 지정하세요."],
["문구 상품 보관","category가 문구인 상품의 id,name,price를 product_archive에 추가하시오.","INSERT INTO product_archive SELECT id,name,price FROM product WHERE category='문구';",[P,B],"문자열 조건으로 SELECT를 구성하세요."],
["재고 충분한 상품 보관","stock이 10 이상이며 price가 10000 미만인 상품의 id,name,price를 product_archive에 추가하시오.","INSERT INTO product_archive SELECT id,name,price FROM product WHERE stock>=10 AND price<10000;",[P,B],"두 조건을 AND로 연결하세요."],
["학과 배정 학생 보관","department와 연결되는 student 중 grade가 2인 학생의 id,name,score를 student_archive에 추가하시오.","INSERT INTO student_archive SELECT s.id,s.name,s.score FROM student s JOIN department d ON s.dept_id=d.id WHERE s.grade=2;",[S,D,A],"INSERT SELECT에 JOIN 조건을 함께 적용하세요."]
];
const update=[
["학생 점수 수정","id가 1인 학생의 score를 100으로 수정하시오.","UPDATE student SET score=100 WHERE id=1;",[S],"SET으로 바꿀 값을, WHERE로 대상 행을 정하세요."],
["상품 가격 변경","id가 3인 상품의 price를 28000으로 수정하시오.","UPDATE product SET price=28000 WHERE id=3;",[P],"상품 ID로 한 행만 선택하세요."],
["학생 이메일 등록","id가 2인 학생의 email을 student2@example.test로 수정하시오.","UPDATE student SET email='student2@example.test' WHERE id=2;",[S],"TEXT 값에 작은따옴표를 붙이세요."],
["상품 재고 입고","id가 2인 상품의 stock을 기존 값보다 10 증가시키시오.","UPDATE product SET stock=stock+10 WHERE id=2;",[P],"SET에서 기존 열 값을 계산에 활용하세요."],
["상품 출고","id가 4인 상품의 stock을 기존 값보다 2 감소시키시오.","UPDATE product SET stock=stock-2 WHERE id=4;",[P],"stock에서 2를 뺍니다."],
["학년 변경","id가 7인 학생의 grade를 2로 수정하시오.","UPDATE student SET grade=2 WHERE id=7;",[S],"WHERE id=7 조건을 빠뜨리지 마세요."],
["학과와 점수 함께 변경","id가 4인 학생의 dept_id를 2, score를 82로 동시에 변경하시오.","UPDATE student SET dept_id=2,score=82 WHERE id=4;",[S],"SET 뒤에 열 대입을 쉼표로 구분하세요."],
["분류와 가격 함께 수정","id가 5인 상품의 category를 문구, price를 7000으로 변경하시오.","UPDATE product SET category='문구',price=7000 WHERE id=5;",[P],"두 열을 한 UPDATE에서 변경하세요."],
["문구 가격 인상","category가 문구인 모든 상품의 price를 500 증가시키시오.","UPDATE product SET price=price+500 WHERE category='문구';",[P],"분류 조건을 적용한 뒤 가격을 증가시키세요."],
["전자 제품 할인","category가 전자인 모든 상품의 price를 1000 감소시키시오.","UPDATE product SET price=price-1000 WHERE category='전자';",[P],"WHERE를 생략하면 전체 상품이 바뀝니다."],
["품절 재고 채우기","stock이 0인 모든 상품의 stock을 5로 변경하시오.","UPDATE product SET stock=5 WHERE stock=0;",[P],"품절 상품만 변경해야 합니다."],
["낮은 점수 보정","score가 70 미만인 학생의 score에 5점을 더하시오.","UPDATE student SET score=score+5 WHERE score<70;",[S],"NULL은 비교 조건에 포함되지 않습니다."],
["미등록 점수 입력","score가 NULL인 학생의 score를 0으로 변경하시오.","UPDATE student SET score=0 WHERE score IS NULL;",[S],"NULL 비교에는 IS NULL이 필요합니다."],
["이메일 정보 삭제","grade가 2인 모든 학생의 email을 NULL로 변경하시오.","UPDATE student SET email=NULL WHERE grade=2;",[S],"행을 삭제하지 말고 열 값만 NULL로 바꾸세요."],
["미배정 학과 학생 배정","dept_id가 NULL인 학생을 학과 1에 배정하시오.","UPDATE student SET dept_id=1 WHERE dept_id IS NULL;",[S],"미배정 여부를 IS NULL로 확인하세요."],
["조건부 가격 조정","price가 10000 이상이고 stock이 5 이하인 상품의 price를 2000 감소시키시오.","UPDATE product SET price=price-2000 WHERE price>=10000 AND stock<=5;",[P],"가격과 재고 조건을 AND로 결합하세요."],
["특정 학년 고득점 보정","1학년이고 score가 80 이상 95 이하인 학생의 score를 3 증가시키시오.","UPDATE student SET score=score+3 WHERE grade=1 AND score BETWEEN 80 AND 95;",[S],"학년과 점수 범위를 모두 확인하세요."],
["두 분류 재고 추가","category가 문구 또는 생활인 상품의 stock을 4 증가시키시오.","UPDATE product SET stock=stock+4 WHERE category IN ('문구','생활');",[P],"IN으로 두 분류를 선택하세요."],
["전체 상품 재고 초기화","모든 상품의 stock을 0으로 설정하시오.","UPDATE product SET stock=0;",[P],"이번 문제는 모든 행이 대상이므로 WHERE가 필요 없습니다."],
["평균 이하 학생 점수 보정","수정 전 전체 평균 score보다 낮은 학생의 score를 2 증가시키시오.","UPDATE student SET score=score+2 WHERE score<(SELECT AVG(score) FROM student);",[S],"서브쿼리로 전체 평균을 구해 WHERE에서 비교하세요."]
];
const del=[
["학생 한 명 삭제","id가 3인 학생 행을 삭제하시오.","DELETE FROM student WHERE id=3;",[S],"DELETE FROM 뒤에 WHERE로 대상 행을 지정하세요."],
["상품 한 개 삭제","id가 6인 상품 행을 삭제하시오.","DELETE FROM product WHERE id=6;",[P],"상품 ID로 대상 한 행만 선택하세요."],
["품절 상품 삭제","stock이 0인 상품을 모두 삭제하시오.","DELETE FROM product WHERE stock=0;",[P],"조건에 맞는 행만 삭제해야 합니다."],
["낮은 점수 학생 삭제","score가 65 미만인 학생 행을 삭제하시오.","DELETE FROM student WHERE score<65;",[S],"점수에 비교 연산자를 사용하세요."],
["미등록 이메일 학생 삭제","email이 NULL인 학생 행을 삭제하시오.","DELETE FROM student WHERE email IS NULL;",[S],"IS NULL로 값이 없는 행을 고르세요."],
["미배정 학생 삭제","dept_id가 NULL인 학생 행을 삭제하시오.","DELETE FROM student WHERE dept_id IS NULL;",[S],"NULL에 등호를 사용하지 마세요."],
["문구 상품 삭제","category가 문구인 상품을 삭제하시오.","DELETE FROM product WHERE category='문구';",[P],"분류가 정확히 일치하는 행을 지정하세요."],
["고가 상품 삭제","price가 30000 이상인 상품을 삭제하시오.","DELETE FROM product WHERE price>=30000;",[P],"경계값 30000을 포함합니다."],
["특정 학년과 점수","2학년이고 score가 80 미만인 학생만 삭제하시오.","DELETE FROM student WHERE grade=2 AND score<80;",[S],"AND로 조건을 모두 충족해야 합니다."],
["저가 품절 상품 삭제","price가 5000 이하이며 stock이 0인 상품만 삭제하시오.","DELETE FROM product WHERE price<=5000 AND stock=0;",[P],"가격과 재고 조건을 함께 사용하세요."],
["두 학생 삭제","id가 1 또는 5인 학생을 삭제하시오.","DELETE FROM student WHERE id IN (1,5);",[S],"IN으로 여러 ID를 지정하세요."],
["두 분류 삭제","category가 문구 또는 생활인 상품을 삭제하시오.","DELETE FROM product WHERE category IN ('문구','생활');",[P],"IN 목록에 두 분류를 넣으세요."],
["점수 범위 학생 삭제","score가 70 이상 85 이하인 학생을 삭제하시오.","DELETE FROM student WHERE score BETWEEN 70 AND 85;",[S],"BETWEEN의 양쪽 경계를 포함합니다."],
["학생 이름 패턴 삭제","name이 지로 시작하는 학생 행을 삭제하시오.","DELETE FROM student WHERE name LIKE '지%';",[S],"LIKE로 이름의 접두어를 검사하세요."],
["상품명 패턴 삭제","name에 컵이 포함된 상품을 삭제하시오.","DELETE FROM product WHERE name LIKE '%컵%';",[P],"%를 양쪽에 두면 중간 포함도 찾습니다."],
["재고가 있는 전자 제품 삭제","category가 전자이며 stock이 0보다 큰 상품을 삭제하시오.","DELETE FROM product WHERE category='전자' AND stock>0;",[P],"두 조건을 AND로 연결하세요."],
["평균보다 저렴한 상품 삭제","전체 평균 price보다 낮은 상품을 삭제하시오.","DELETE FROM product WHERE price<(SELECT AVG(price) FROM product);",[P],"서브쿼리의 평균값을 비교 기준으로 사용하세요."],
["소속 학생 없는 학과 삭제","student가 한 명도 소속되지 않은 department 행만 삭제하시오.","DELETE FROM department WHERE NOT EXISTS (SELECT 1 FROM student WHERE student.dept_id=department.id);",[D,S],"NOT EXISTS로 학과에 연결된 학생이 없는지 확인하세요."],
["낮은 점수 또는 미등록","score가 60 미만이거나 NULL인 학생을 삭제하시오.","DELETE FROM student WHERE score<60 OR score IS NULL;",[S],"OR와 IS NULL을 함께 활용하세요."],
["실습 상품 전체 삭제","product의 모든 상품 행을 삭제하되 테이블 구조는 유지하시오.","DELETE FROM product;",[P],"WHERE 없이 DELETE FROM을 사용하세요. DROP TABLE과 다릅니다."]
];
const groups=[['SELECT',select],['INSERT',insert],['UPDATE',update],['DELETE',del]];
let no=0;
export const sqlTasks=groups.flatMap(([kind,items])=>items.map(([title,statement,code,tables,hint,ordered=false],i)=>({
 id:'SQL-'+String(++no).padStart(3,'0'),language:'sql',kind,title,statement,code,tables,hint,ordered,topic:kind,
 level:(kind==='SELECT'?i<15:i<8)?'입문':(kind==='SELECT'?i<30:i<16)?'기초 응용':'종합 활용',
 explanation:kind==='SELECT'?hint+' 조회할 열의 개수와 순서를 문제 요구에 맞추세요.':hint+' 실행 후 변경된 행뿐 아니라 수정 대상이 아닌 모든 행이 그대로인지 확인하세요.'
})));
