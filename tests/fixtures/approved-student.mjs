import {bigdataQuestions} from "../../data/bigdata-quiz.js";
import {springQuestions} from "../../data/spring-quiz.js";
// Isolated Supabase fixture for browser QA. Account state persists across local pages.
export async function approvedStudent(context, profileOverride={}, registeredAlumni=false, superAdmin=false, adminFixtures=false,layoutFixtures=false,owner=superAdmin){
 await context.route("https://esm.sh/@supabase/supabase-js@*",route=>route.fulfill({
  contentType:"application/javascript",
  headers:{"Access-Control-Allow-Origin":"*"},
  body: String.raw`export const createClient=()=>{
   const key="__qa_supabase_storage_v2";
   function database(){try{return JSON.parse(localStorage.getItem(key)||"{}");}catch{return {};}}
   function save(db){localStorage.setItem(key,JSON.stringify(db));}
   const user={id:"fixture",email:"student@example.test"};
   const fixtureLearningAttempt={bank:"coding",question_id:"JAVA-001",result:"correct",grading_method:"self",submitted_at:new Date().toISOString()};
   const profileOverride=${JSON.stringify(profileOverride)};
   const springKeys=${JSON.stringify(Object.fromEntries([...springQuestions,...bigdataQuestions].map(q=>[q.id,q.correct_index])))};
   const registeredAlumni=${JSON.stringify(registeredAlumni)};
   const superAdmin=${JSON.stringify(superAdmin)};
   const owner=${JSON.stringify(owner)};
   const adminFixtures=${JSON.stringify(adminFixtures)};
   const layoutFixtures=${JSON.stringify(layoutFixtures)};
   const fixtureMember={user_id:"11111111-1111-4111-8111-111111111111",full_name:"테스트 학생",student_no:"9000000001",academic_year:1,signup_type:"student",approval_status:"approved",enrollment_status:"enrolled",email:"test@example.test",email_mask:"te***@example.test"};
   const adminStudents=[fixtureMember,{...fixtureMember,user_id:"22222222-2222-4222-8222-222222222221",full_name:"2학년 학생 A",academic_year:2,student_no:"9000000101"},{...fixtureMember,user_id:"22222222-2222-4222-8222-222222222222",full_name:"2학년 학생 B",academic_year:2,student_no:"9000000102"}];
   const pendingStudents=adminStudents.slice(0,2).map((s,i)=>({...s,user_id:"33333333-3333-4333-8333-33333333333"+i,full_name:i?"2학년 가입 대기":"1학년 가입 대기",approval_status:"pending"}));
   const adminAlumni=[{alumni_id:"22222222-2222-4222-8222-222222222222",name:"졸업생 테스트",graduation_year:2025,company:"테스트 회사",employment_status:"취업",approval_status:"approved",career_mail_enabled:true,alumni_news_mail_enabled:false,profile_links_visible:true,profile_link_count:3,status:"APPROVED"},{alumni_id:"22222222-2222-4222-8222-222222222223",name:"2026 졸업생",graduation_year:2026,company:"다른 회사",employment_status:"구직",approval_status:"approved",career_mail_enabled:false,alumni_news_mail_enabled:false,profile_links_visible:false,profile_link_count:1,status:"APPROVED"}];
   const lunchDay=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
   const lunchTables={lunch_menus:[{id:"fixture-lunch",served_on:lunchDay,registered:true,revision:2,checked_at:new Date().toISOString(),allergy:"계란",sync_status:"success"}],lunch_menu_items:[{id:"fixture-item-1",menu_id:"fixture-lunch",name:"쌀밥",position:0,active:true},{id:"fixture-item-2",menu_id:"fixture-lunch",name:"김치(배추,고춧가루 국산)",position:1,active:true}]};
   const adminTables={
    study_settings:[{setting_key:"absence_email",enabled:false}],
    student_certifications:adminStudents.map((s,i)=>({id:"cert-"+i,user_id:s.user_id,certificate_name:i?"정보처리산업기사":"SQLD",pass_status:"final",verification_status:i===2?"pending":"verified",final_pass_date:"2026-11-20",created_at:"2026-11-20"})),
    room_reservations:adminStudents.map((s,i)=>({id:"room-"+i,owner_id:s.user_id,room_code:i?"8319":"8318",starts_at:new Date().toISOString(),ends_at:new Date(Date.now()+3600000).toISOString(),purpose:i?"2학년 예약":"1학년 예약",status:i===2?"CANCELLED":"ACTIVE",created_at:new Date().toISOString()})),
    help_requests:adminStudents.map((s,i)=>({id:"help-"+i,owner_id:s.user_id,category:"기타",location:"온라인 포털",title:i?"2학년 요청":"1학년 요청",status:i===2?"COMPLETED":"RECEIVED",created_at:new Date().toISOString()}))
   };
   function from(table){
    let mode="select",where=[],ordering=[],max=1000,offset=0,values=null;
    const match=(row)=>where.every(([type,k,v])=>{
     const x=row[k];if(type==="eq")return x===v;if(type==="in")return v.includes(x);
     if(type==="gte")return x>=v;if(type==="lte")return x<=v;
     if(type==="lt")return x<v;if(type==="neq")return x!==v;return true;
    });
    function execute(){
     if(mode==="select"){const calls=window.__qaReadCalls??={};calls[table]=(calls[table]||0)+1;}
     if(table==="profiles")return {data:[{user_id:user.id,full_name:"Student",approval_status:"approved",enrollment_status:"enrolled",signup_type:"student",...profileOverride}].filter(match),error:null};
     const db=database(),rows=db[table]||lunchTables[table]||(superAdmin&&adminFixtures?adminTables[table]:null)||[];
     if(mode==="delete"){db[table]=rows.filter(row=>!match(row));save(db);return {data:[],error:null};}
     if(mode==="update"){
      const updated=rows.map(row=>match(row)?{...row,...values}:row);
      db[table]=updated;save(db);return {data:updated.filter(match),error:null};
     }
     let data=rows.filter(match);
     if(ordering.length)data=data.slice().sort((a,b)=>{for(const [col,ascending] of ordering){const c=String(a[col]||"").localeCompare(String(b[col]||""))*(ascending?1:-1);if(c)return c;}return 0;});
     return {data:data.slice(offset,offset+max),count:data.length,error:null};
    }
    const builder={
     select(){if(!(["student_certifications","help_requests"].includes(table)&&mode==="update"))mode="select";return this;},
     eq(k,v){where.push(["eq",k,v]);return this;},
     in(k,v){where.push(["in",k,v]);return this;},
     gte(k,v){where.push(["gte",k,v]);return this;},
     lte(k,v){where.push(["lte",k,v]);return this;},
     lt(k,v){where.push(["lt",k,v]);return this;},
     neq(k,v){where.push(["neq",k,v]);return this;},
     order(k,options={}){ordering.push([k,options.ascending!==false]);return this;},
     limit(n){max=n;return this;},
     range(a,b){offset=a;max=b-a+1;return this;},
     or(){return this;},
     delete(){mode="delete";return this;},
     update(row){mode="update";values=row;return this;},
     upsert(items){return this.insert(items,true);},
     insert(items,merge=false){
      const db=database(),rows=db[table]||[];
      for(const original of (Array.isArray(items)?items:[items])){
       const row={...original};
       if(table==="learning_attempts"){
        if(merge&&rows.some(r=>r.user_id===row.user_id&&r.client_attempt_id===row.client_attempt_id))continue;
        if((row.metadata?.assessment==="browser_python"||row.metadata?.assessment==="browser_c"||row.metadata?.assessment==="browser_java"||row.metadata?.assessment==="browser_sql")){
         const flags=db.pythonPracticeHelp?.[row.question_id]||{};
         row.used_hint=!!(row.used_hint||flags.usedHint);row.metadata.used_solution=!!(row.metadata.used_solution||flags.usedSolution);
         row.metadata.help_tracking="account_v1";
         row.metadata.solve_type=row.result!=="correct"?"not_solved":row.metadata.used_solution?"solution":row.used_hint?"hint":"independent";
        }
        row.submitted_at??=new Date().toISOString();row.id??="fixture-learning-"+String(rows.length+1).padStart(8,"0");
       }
       if(table==="personal_tasks"){
        row.id??="fixture-task-"+Date.now()+"-"+Math.random();
        row.status??="open";row.created_at??=new Date().toISOString();
       }
       if(table==="user_favorites")row.created_at??=new Date().toISOString();
       const keys={user_favorites:["user_id","service_id"],user_recent_services:["user_id","service_id"],
        daily_task_checks:["user_id","task_date","task_key"],user_preferences:["user_id"]}[table];
       const old=merge&&keys?rows.findIndex(r=>keys.every(k=>r[k]===row[k])):-1;
       if(old>=0)rows[old]={...rows[old],...row};else rows.push(row);
      }
      db[table]=rows;save(db);return Promise.resolve({data:[],error:null});
     },
     maybeSingle(){const result=execute();return Promise.resolve({...result,data:result.data[0]||null});},
     single(){const result=execute();return Promise.resolve({...result,data:result.data[0]||null});},
     then(resolve,reject){return Promise.resolve(execute()).then(resolve,reject);}
    };
    return builder;
   }
   return {
    auth:{
     onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}};},
     async getUser(){const calls=window.__qaReadCalls??={};calls.auth=(calls.auth||0)+1;return {data:{user}};},
     async getSession(){return {data:{session:{access_token:"fixture-token"}},error:null};},
     async signOut(){return {error:null};},
     async signInWithPassword(){return {error:null};}
    },
    from,
    functions:{async invoke(name,{body}={}){
      if(adminFixtures&&superAdmin&&name==="approve-portal-signup"){(window.__approvalCalls??=[]).push(body);const d=database();d.approvedSignup=body.userId;save(d);return {data:{approved:true,notificationStatus:"sent"},error:null};}
      if(adminFixtures&&superAdmin&&name==="learning-admin"){(window.__learningRequests??=[]).push(body?.action+":"+body?.period);if(body?.action==="mail_settings")return {data:{ok:true,settings:[{report_type:"super_admin",enabled:true},{report_type:"student",enabled:false}]},error:null};}
      if(adminFixtures&&superAdmin&&name==="learning-admin"&&body?.action==="summary"){
       const count=body.grade===1?1:body.grade===2?2:3;
       const grades=(body.grade?[body.grade]:[1,2]).map(g=>({grade:g,cohortSize:g,activeStudents:g,attempts:g*3}));
       const chartStats={cohortSize:count,activeStudents:count,attempts:count*3,grades,subjects:{JAVA:{participants:count,attempts:count*3}},gradingMethods:{self:count,automatic:0},questions:[],smallCohortHidden:true,daily:[{date:"2026-11-23",grade1:body.grade===2?0:1,grade2:body.grade===1?0:2}]};
       if(window.__roundChartFixture){chartStats.attempts+=2;chartStats.subjects.PRACTICAL_ROUND={participants:1,attempts:2,wrongAttempts:1};}
       return {data:{ok:true,cohortSize:count,periodStart:"2026-11-23T00:00:00+09:00",periodEnd:"2026-11-30T00:00:00+09:00",partial:true,current:{chartStats,roundStats:{cohortSize:count,participants:1,attempts:2,unique:1,correct:1,incorrect:1,accuracy:50,combinedAttempts:count*3+2,combinedUnique:count+1,combinedParticipants:count},activeStudents:count,participationRate:100,attempts:count*3,unique:count,selfCorrect:count*2,selfTotal:count*3,selfAccuracy:67,autoCorrect:0,autoTotal:0,autoAccuracy:null,subjects:{JAVA:{attempts:count*3,unique:count,wrong:count}}},previous:null,study:{plannedStudents:count,zeroPlanStudents:0,attendedPlannedDays:count,dueDays:count,studySeconds:3600*count,attendedDays:count},topWrong:[],snapshotStatus:"live"},error:null};
      }
      return {data:{ok:false,error:"ADMIN_NOT_AUTHORIZED"},error:null};
     }},
    async rpc(name,args){
      if(name==="lunch_my_ratings")return {data:{eligible:!superAdmin,open:true,overall:0,items:{}},error:null};
      if(name==="lunch_vote")return {data:{value:args.p_value},error:null};
      if(name==="lunch_stats")return superAdmin?{data:{days:[{served_on:lunchDay,registered:true,menu:["쌀밥","김치"],likes:8,dislikes:2}],foods:[{name:"쌀밥",likes:8,dislikes:2}],logs:[{checked_at:new Date().toISOString(),status:"success",detail:"days=5"}]},error:null}:{data:null,error:{message:"ADMIN_REQUIRED"}};
      if(name==="portal_mail_admin"){(window.__qaMailCalls??=[]).push(args);if(!superAdmin)return {data:null,error:{message:"ADMIN_REQUIRED"}};return {data:args.p_action==="list"?{enabled:false,campaigns:[],events:[]}:args.p_action==="preview"?{count:3}:{scheduled:1},error:null};}
      const calls=window.__qaReadCalls??={};calls[name]=(calls[name]||0)+1;
      if(name.startsWith("competition_")&&window.__competitionFixture){
       const f=window.__competitionFixture, a=args?.p_action, p=args?.p;
       if(name==="competition_home")return {data:f.home,error:null};
       if(name==="competition_admin_snapshot")return {data:f.admin,error:null};
       if(name==="competition_student_snapshot")return {data:f.student,error:null};
       if(name==="competition_admin_mutate"&&superAdmin){
        window.__competitionCalls.push({a,p});
        if(a==="feedback"){const r=f.admin.reports.find(x=>x.id===p.id);r.feedback=p.feedback;r.reviewed_at=new Date().toISOString();}
        return {data:{id:f.admin.selected.id},error:null};
       }
       if(name==="competition_student_mutate"){
        window.__competitionCalls.push({a,p});
        if(a==="report"){const r={...p,id:"new-report",user_id:user.id,submitted_at:p.submit?new Date().toISOString():null,due_at:f.student.due_at};f.student.reports=f.student.reports.filter(x=>x.week_start!==p.week_start).concat(r);}
        if(a==="milestone"){f.student.milestones.find(x=>x.id===p.id).completed_at=p.completed?new Date().toISOString():null;}
        return {data:{ok:true},error:null};
       }
      }

      if(name==="portal_practice_video_capabilities")return {data:{enabled:false},error:null};
      if(name==="portal_practice_round_list")return {data:[{exam_year:2099,round_number:1,question_count:20,solved_count:0}],error:null};
      if(name==="portal_major_quiz_progress"){const rows=(database().major_quiz_attempts||[]).filter(r=>!r.subject||r.subject===args.p_subject);const m=new Map();for(const a of rows)m.set(a.question_id,a);return {data:[...m.values()],error:null};}
      if(name==="portal_major_quiz_submit"){
       const d=database(),rows=d.major_quiz_attempts||[],correct_index=springKeys[args.p_question_id];
       if(correct_index===undefined)return {error:{message:"INVALID_QUESTION"}};
       let row=rows.find(r=>r.client_attempt_id===args.p_attempt_id);
       if(!row){row={id:args.p_attempt_id,user_id:user.id,subject:args.p_subject,question_id:args.p_question_id,selected_index:args.p_selected,correct:args.p_selected===correct_index,elapsed_seconds:args.p_elapsed,attempted_at:new Date().toISOString(),client_attempt_id:args.p_attempt_id};rows.push(row);d.major_quiz_attempts=rows;save(d);}
       return {data:{...row,correct_index},error:null};
      }
      if(name==="portal_major_quiz_summary"&&superAdmin){
       const students=adminStudents.filter(x=>!args.p_grade||x.academic_year===args.p_grade).map((s,i)=>({...s,attempts:i===0?2:0,correct:i===0?1:0,seconds:i===0?80:0,solved:i===0?2:0,wrong:i===0?1:0}));
       return {data:{questionCount:Object.keys(springKeys).filter(id=>id.startsWith(args.p_subject==="bigdata"?"BIGDATA-":"SPRING-")).length,cohortSize:students.length,participants:1,attempts:2,correct:1,seconds:80,students,questions:Object.keys(springKeys).filter(id=>id.startsWith(args.p_subject==="bigdata"?"BIGDATA-":"SPRING-")).map((question_id,i)=>({question_id,attempts:i<2?1:0,correct:i===0?1:0,participants:i<2?1:0,wrong_students:i===1?1:0})),daily:[{day:new Date(Date.now()+32400000).toISOString().slice(0,10),attempts:2}]},error:null};
      }

      if(name==="portal_practice_round_daily")return {data:{day:new Date(Date.now()+9*3600000).toISOString().slice(0,10),count:0,latest_id:null},error:null};
      if(name==="portal_practice_round_learning_summary")return {data:{question_count:40,count:0,recovered:0,period:[],progress:[],review:[],recent:[]},error:null};
      if(name==="portal_my_learning_overview"&&(database().learning_attempts||[]).length){
       const attempts=[fixtureLearningAttempt,...database().learning_attempts.map(a=>({...a,python_solve_type:a.question_id?.startsWith('PY-')?a.metadata?.solve_type:null,c_solve_type:a.question_id?.startsWith('C-')?a.metadata?.solve_type:null,java_solve_type:a.question_id?.startsWith('JAVA-')?a.metadata?.solve_type:null}))];
       return {data:{period:attempts,progress:attempts,review:[],recent:attempts,count:attempts.length,recovered:0},error:null};
      }
      if(name==="python_practice_help"||name==="c_practice_help"||name==="java_practice_help"||name==="sql_practice_help"){
       const data=database(),rows=data.pythonPracticeHelp||{},flags=rows[args.p_question_id]||{usedHint:false,usedSolution:false};
       if(args.p_kind){flags.usedHint||=args.p_kind==="hint";flags.usedSolution||=args.p_kind==="solution";rows[args.p_question_id]=flags;data.pythonPracticeHelp=rows;save(data);}
       return {data:flags,error:null};
      }

      if(name==="admin_python_judge_summary"&&superAdmin)return {data:{participants:2,attempts:4,correct:3,legacySelf:1,solveTypes:{independent:1,hint:1,solution:1},statuses:{correct:3,runtime:1}},error:null};
      if((name==="admin_python_judge_answers"||name==="admin_python_judge_answers_v2")&&superAdmin)return {data:[{student:"테스트 학생",submitted_at:new Date().toISOString(),question_id:"PY-001",result:"correct",answer_text:"print(7)",grading_method:"automatic",judge_status:"correct",passed_cases:"5",total_cases:"5",solve_type:"solution"}],error:null};
      if(layoutFixtures&&name==="my_university_transfer")return {data:{record:null,prior_education:null},error:null};
      if(layoutFixtures&&name==="my_student_alumni_mail_preferences")return {data:{career_enabled:false,news_enabled:true},error:null};
      if(layoutFixtures&&name==="my_academic_request")return {data:{requested_status:"2",state:"approved",decision_note:"테스트 승인"},error:null};
      if(name==="study_finish_recover"){
       const data=database(),rows=data.study_sessions||[],row=rows.find(r=>r.id===args.p_session_id&&r.user_id===user.id);
       if(!row)return {data:null,error:{code:"STUDY_NO_ACTIVE_SESSION"}};
       if(row.status!=="active")return {data:row,error:null};
       if(window.__qaFinishNetworkError)return {data:null,error:{message:"Failed to fetch"}};
       const clicked=Date.parse(args.p_clicked_at),started=Date.parse(row.started_at),now=Date.now();
       const end=Math.min(clicked,now,row.paused_at?Date.parse(row.paused_at):now);
       row.ended_at=new Date(end).toISOString();row.finish_request_id=args.p_request_id;row.finish_client_at=args.p_clicked_at;
       row.finish_received_at=new Date(now).toISOString();row.finish_candidate_seconds=Math.max(0,Math.floor((end-started)/1000)-(row.break_seconds||0));
       row.status=now-clicked>300000&&!row.paused_at?"needs_review":"completed";
       row.duration_seconds=row.status==="completed"?row.finish_candidate_seconds:0;row.paused_at=null;
       data.study_sessions=rows;save(data);
       if(window.__qaFinishLostReceipt)return {data:null,error:{message:"Failed to fetch"}};
       return {data:row,error:null};
      }
      if(name==="study_session_transition"){
       const data=database(),rows=data.study_sessions||[],action=args?.p_action;
       let row=rows.find(r=>r.status==="active"&&r.user_id===user.id);
       const expected=args?.p_session_id;
       if(expected&&row?.id!==expected)return {data:rows.find(r=>r.id===expected)||null,error:null};
       if(!row&&action==="start"){row={id:"qa-new-session-"+Date.now(),user_id:user.id,started_at:new Date().toISOString(),status:"active",paused_at:null,break_seconds:0};rows.push(row);}
       if(!row)return {data:null,error:{code:"STUDY_NO_ACTIVE_SESSION"}};
       const now=Date.now(),start=Date.parse(row.started_at),pause=row.paused_at?Date.parse(row.paused_at):null;
       const date=ms=>new Date(ms+9*3600000).toISOString().slice(0,10);
       const closing=pause!==null&&(date(pause)<date(now)||now-start>=12*3600000)&&pause-start<12*3600000;
       if(closing||action==="finish"){
        row.status="completed";row.ended_at=new Date(pause??now).toISOString();
        row.duration_seconds=Math.floor(((pause??now)-start)/1000)-(row.break_seconds||0);row.paused_at=null;
        if(closing)row.review_reason="midnight_pause_auto_closed";
       }else if(action==="confirm")row.overnight_confirmed_at=new Date().toISOString();
       else if(action==="pause")row.paused_at=new Date().toISOString();
       else if(action==="resume"&&pause!==null){row.break_seconds+=Math.floor((now-pause)/1000);row.paused_at=null;}
       data.study_sessions=rows;save(data);return {data:row,error:null};
      }
      if(adminFixtures&&superAdmin){
       (window.__memberReadCalls??=[]).push({name,args});
       if(["study_admin_dashboard","study_admin_diagnostics","portal_written_summary","admin_learning_answers"].includes(name))(window.__learningRequests??=[]).push(name);
       if(name==="admin_learning_answers")return {data:[],error:null};
       if(name==="admin_list_students")return {data:adminStudents,error:null};
       if(name==="admin_pending_signup_requests")return {data:pendingStudents.filter(s=>s.user_id!==database().approvedSignup),error:null};
       if(name==="admin_alumni_directory"){
        (window.__qaAlumniDirectoryCalls ||= []).push({...args});
        const rows=adminAlumni.filter(x=>!args?.p_year||String(x.graduation_year)===String(args.p_year));
        return {data:{rows,total:rows.length,employment_values:["취업","구직"],companies:rows.length,mentor_count:0},error:null};
       }
       if(name==="admin_user_list"){
        let rows=adminStudents.filter(x=>!args?.p_grade||x.academic_year===args.p_grade);
        if(args?.p_approval==="pending")rows=pendingStudents.filter(x=>!args.p_grade||x.academic_year===args.p_grade);
        if(args?.p_attention==="academic")rows=[];
        if(args?.p_attention==="inactive"||args?.p_attention==="no_plan"||args?.p_attention==="no_cert")rows=rows.filter(x=>x.academic_year===2);
        return {data:{rows:rows.slice(0,args?.p_size||25),total:rows.length,counts:{all:3,grade1:1,grade2:2,enrolled:3,leave:0,withdrawn:0,graduated:0,early_employment:0,pending:2,requests:0,mail_failed:0}},error:null};
       }
       if(name==="admin_university_transfers"){
        const candidates=[...adminStudents.filter(x=>x.academic_year===2),{...fixtureMember,user_id:"44444444-4444-4444-8444-444444444444",full_name:"졸업생 테스트",academic_year:null,graduation_year:2025,enrollment_status:"graduated"}];
        const rows=candidates.filter(x=>args?.p_user_id?x.user_id===args.p_user_id:args?.p_cohort==="second"?x.academic_year===2:args?.p_cohort==="graduated"?x.enrollment_status==="graduated":true).map(x=>({...x,transfer_status:"unregistered"}));
        return {data:{rows,total:rows.length,years:[2025],counts:{unregistered:rows.length},schools:[],majors:[]},error:null};
       }
       if(name==="admin_user_detail")return {data:args?.p_tab==="learning"?{summary:[],recent:[],mocks:[]}:{profile:adminStudents.find(x=>x.user_id===args?.p_user_id)||fixtureMember,weekly_opt_in:false},error:null};
       if(name==="study_admin_dashboard"){
        const start=args.p_week_start+"T09:00:00+09:00",one=adminStudents.find(s=>s.academic_year===1).user_id,two=adminStudents.find(s=>s.academic_year===2).user_id;
        const sessions=[
         {user_id:one,started_at:start,status:"completed",duration_seconds:3600},
         {user_id:one,started_at:start,status:"completed",duration_seconds:1800},
         {user_id:two,started_at:start,status:"completed",duration_seconds:7200},
         {user_id:adminStudents.filter(s=>s.academic_year===2)[1].user_id,started_at:start,status:"needs_review",duration_seconds:3600},
         {user_id:adminStudents.filter(s=>s.academic_year===2)[1].user_id,started_at:start,status:"completed",duration_seconds:0}
        ];
        return {data:{students:adminStudents.map(s=>({id:s.user_id,name:s.full_name,academic_year:s.academic_year})),plans:[],sessions,reasons:[],email_enabled:false},error:null};
       }
       if(name==="study_admin_diagnostics")return {data:{stale:[],reviews:[],errors:[]},error:null};
       if(name==="portal_written_summary")return {data:adminStudents.filter(x=>!args?.p_grade||x.academic_year===args.p_grade).map(x=>({...x,attempts:1,completed:0,passed:0,solved:1,unique_count:1,mocks:0,rounds:[]})),error:null};
       if(name==="portal_admin_health_summary")return {data:{observedAt:new Date().toISOString(),dbConnections:3,dbMaxConnections:20},error:null};
      }
      if(name==="faculty_admin_list"){if(!owner)return {data:null,error:{message:"OWNER_NOT_AUTHORIZED"}};const d=database();return {data:d.faculty||[{id:"owner",name:"기존 교수",email:"owner@example.test",role:"owner",enabled:true,registered:true,identity_valid:true,mail_verified:true,mail_types:["signup","study","learning","career","alumni"]}],error:null};}
      if(name==="faculty_admin_save"){if(!owner)return {data:null,error:{message:"OWNER_NOT_AUTHORIZED"}};const d=database(),rows=d.faculty||[{id:"owner",name:"기존 교수",email:"owner@example.test",role:"owner",enabled:true,registered:true,identity_valid:true,mail_verified:true,mail_types:["signup","study","learning","career","alumni"]}];const old=rows.find(x=>x.id===args.p_id);const row={id:args.p_id||"faculty-"+rows.length,name:args.p_name,email:args.p_email,enabled:args.p_enabled,role:old?.role||"faculty",registered:old?.registered||false,identity_valid:old?.identity_valid||false,mail_verified:args.p_mail_verified,mail_types:args.p_mail_types};d.faculty=[...rows.filter(x=>x.id!==row.id),row];save(d);return {data:row.id,error:null};}
      if(name==="faculty_admin_mail_history")return {data:[],error:null};
      if(name==="admin_user_list")return {data:{rows:[fixtureMember],total:1,counts:{all:1,grade1:1,enrolled:1}},error:null}; if(name==="admin_user_detail")return {data:args?.p_tab==="learning"?{summary:[],recent:[],mocks:[]}:{profile:fixtureMember,weekly_opt_in:false},error:null};if(name==="admin_alumni_directory")return {data:{rows:[{alumni_id:"22222222-2222-4222-8222-222222222222",name:"졸업생 테스트",graduation_year:2025,company:"테스트 회사",approval_status:"approved",career_mail_enabled:true,alumni_news_mail_enabled:false,status:"APPROVED"}],total:1,employment_values:[],companies:1,mentor_count:0},error:null}; if(name==="admin_alumni_requests")return {data:{rows:[],total:0},error:null};return {data:({portal_bootstrap:{profile:{user_id:user.id,full_name:"Student",approval_status:"approved",enrollment_status:"enrolled",signup_type:"student",...profileOverride},expires:new Date(Date.now()+90*86400000).toISOString(),access:{read:true,write:true},admin:superAdmin},
     start_portal_session:new Date(Date.now()+90*86400000).toISOString(),
     portal_learning_access:{read:true,write:true},portal_my_learning_overview:{period:[fixtureLearningAttempt],progress:[fixtureLearningAttempt],review:[],recent:[fixtureLearningAttempt],count:1,recovered:0},portal_super_admin_allowed:superAdmin,portal_owner_allowed:owner,admin_list_students:[],admin_pending_signup_requests:[],my_alumni_profile_registered:registeredAlumni})[name]};}
   };
  };`
 }));
}

