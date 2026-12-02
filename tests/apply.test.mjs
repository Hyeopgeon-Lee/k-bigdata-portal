import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {monday,weekRows,monthRows,weeks,goalRate,safeUrl,active} from '../js/apply-common.mjs';
assert.equal(monday('2026-12-06'),'2026-11-30');
assert.equal(monday('2026-12-07'),'2026-12-07');
const rows=[{applied_date:'2026-11-30'},{applied_date:'2026-12-06'},{applied_date:'2026-12-07'},{applied_date:'2026-12-06',deleted_at:'deleted'}];
assert.equal(weekRows(rows,'2026-11-30').length,2);
assert.equal(monthRows(rows,'2026-12-01').length,2);
assert.equal(active(rows).length,3);
assert.equal(weeks(rows,'2026-12-07').at(-1)[1],1);
assert.equal(goalRate(1,0),0);
assert.equal(safeUrl('javascript:alert(1)'),null);
assert.equal(safeUrl('https://user:pass@example.org/'),null);
const sql=readFileSync(new URL('../supabase/migrations/20261202060251_job_apply.sql',import.meta.url),'utf8');
assert.match(sql,/enable row level security/);
assert.match(sql,/user_id=\(select auth.uid\(\)\)/);
assert.match(sql,/grant insert\(company,position,site,job_url/);
assert.match(sql,/legacy_id text unique/);
assert.match(sql,/where deleted_at is null/);
assert.doesNotMatch(sql,/mail|resend/i);
console.log('PASS: date boundaries, deleted rows, URL checks, role policies, duplicate guard, no mail');

import {applicationAccess,seasonYear,inSeason,seasonRows} from '../js/apply-policy.mjs';
const student={profile:{signup_type:'student',approval_status:'approved',enrollment_status:'enrolled',academic_year:2}};
for(const [day,allow,year] of [['2026-06-30',false,2026],['2026-07-01',true,2026],['2027-01-01',true,2026],['2027-02-28',true,2026],['2027-03-01',false,2027],['2028-02-29',true,2027]]){
 assert.equal(applicationAccess(student,day,true).writable,allow);assert.equal(seasonYear(day),year);
}
assert.equal(applicationAccess({profile:{...student.profile,academic_year:1}},'2026-07-01',true).readable,false);
assert.equal(applicationAccess({profile:{...student.profile,enrollment_status:'early_employment'}},'2026-07-01',true).writable,false);
assert.equal(seasonRows([{applied_date:'2026-07-01'},{applied_date:'2027-02-28'},{applied_date:'2027-07-01'}],2026).length,2);
