import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateForecast, parseTotals, validDate } from '../lib/attendance-forecast.ts';
test('inclusive end, leaves missed, Sundays and holidays excluded', () => {
  const result = calculateForecast({attended:60,assigned:80}, '2027-01-01','2027-01-08',['2027-01-04','2027-01-04','2027-01-03','2027-01-05','2027-01-09'],[{date:'2027-01-05',name:'Holiday'}])!;
  assert.equal(result.workingDays,5); assert.equal(result.leaveDays,1); assert.equal(result.sundays,1); assert.equal(result.holidayDays,1);
  assert.deepEqual(result.projected,{attended:92,assigned:120}); assert.equal(result.projectedPercentage,92/120*100);
});
test('end equals as-of date; no future slots',()=>{const r=calculateForecast({assigned:80,attended:60},'2027-01-01','2027-01-01',[],[])!;assert.equal(r.projectedPercentage,75);assert.equal(r.futureAssigned,0)});
test('current totals can be zero and attendance still projects',()=>{const r=calculateForecast({assigned:0,attended:0},'2027-01-02','2027-01-04',[],[])!;assert.equal(r.currentPercentage,null);assert.equal(r.projectedPercentage,100);assert.equal(r.sundays,1)});
test('invalid inputs and invalid dates rejected',()=>{assert.equal(parseTotals('121','120'),null);assert.equal(parseTotals('2.5','5'),null);assert.equal(parseTotals('-1','5'),null);assert.equal(validDate('2027-02-29'),false);assert.equal(calculateForecast({assigned:3,attended:4},'2027-01-01','2027-01-04',[],[]),null);assert.equal(calculateForecast({assigned:3,attended:2},'2027-01-04','2027-01-01',[],[]),null)});
test('crosses month and leap day',()=>{const r=calculateForecast({assigned:0,attended:0},'2028-02-27','2028-03-01',['2028-02-29'],[])!;assert.equal(r.workingDays,3);assert.equal(r.projectedPercentage, 16/24*100)});

import { previewForecast } from '../lib/attendance-forecast.ts';
test('hover previews adding and removing leave without mutating the plan',()=>{
  const c={assigned:80,attended:60}, leaves=['2027-01-04'];
  const baseline=calculateForecast(c,'2027-01-01','2027-01-07',leaves,[])!;
  const add=previewForecast(c,'2027-01-01','2027-01-07',leaves,[],'leave','2027-01-05')!;
  const remove=previewForecast(c,'2027-01-01','2027-01-07',leaves,[],'leave','2027-01-04')!;
  assert.equal(baseline.projected.attended,92);assert.equal(add.projected.attended,84);assert.equal(remove.projected.attended,100);assert.deepEqual(leaves,['2027-01-04']);
  assert.equal(previewForecast(c,'2027-01-01','2027-01-07',leaves,[],'leave','2027-01-03'),null);
  assert.equal(previewForecast(c,'2027-01-01','',leaves,[],'leave','2027-01-04'),null);
});
test('hover end date previews candidate, including Sunday endpoint',()=>{
  const r=previewForecast({assigned:80,attended:60},'2027-01-01','',[],[],'end','2027-01-03')!;
  assert.equal(r.futureAssigned,8);assert.equal(r.sundays,1);
});
import { CAMPUS_SCHEDULE, campusEntries, UNIVERSITY_HOLIDAYS } from '../lib/attendance-forecast.ts';
test('student-provided 2027 dates include inclusive ranges and distinct overlaps',()=>{
  assert.equal(CAMPUS_SCHEDULE.filter(x=>x.kind==='exam').length,2);
  assert.equal(UNIVERSITY_HOLIDAYS.filter(x=>x.name==='Sankranti holidays').length,8);
  assert.deepEqual(campusEntries('2027-03-06').map(x=>x.name),['Mid-2 examination','Maha Shivaratri']);
  assert.deepEqual(campusEntries('2027-03-10').map(x=>x.kind),['exam','holiday']);
  assert.equal(campusEntries('2027-01-25')[0].name,'Mid-1 examination');
  assert.equal(campusEntries('2027-01-27').length,0);
});
test('exam days still assign slots; overlapping holidays and Sundays skip slots once',()=>{
  const r=calculateForecast({attended:320,assigned:400},'2027-03-02','2027-03-12',['2027-03-06','2027-03-08'],UNIVERSITY_HOLIDAYS)!;
  assert.equal(r.workingDays,7);assert.equal(r.sundays,1);assert.equal(r.holidayDays,2);assert.equal(r.leaveDays,1);
  assert.deepEqual(r.projected,{attended:368,assigned:456});
});

import { calculateDailyAttendance, dailyCampusStatus, scheduledCompleted } from '../lib/daily-attendance.ts';
test('daily calculator adds only remaining slots when current totals include completed sessions',()=>{
  const r=calculateDailyAttendance({attended:320,assigned:400},8,4,4,4,'includes-completed')!;
  assert.deepEqual(r.daily,{attended:4,assigned:8});
  assert.deepEqual(r.projected,{attended:320,assigned:404});
  assert.equal(r.dailyPercentage,50);
});
test('daily calculation includes all sessions when totals are before today',()=>{
  const r=calculateDailyAttendance({attended:316,assigned:396},8,4,4,4,'before-today')!;
  assert.deepEqual(r.projected,{attended:320,assigned:404});
  assert.equal(calculateDailyAttendance({attended:1,assigned:2},8,4,4,5,'includes-completed'),null);
  assert.equal(calculateDailyAttendance({attended:2,assigned:3},8,4,4,4,'includes-completed')!.projected,null);
});
test('daily holidays and Sundays use shared schedule and unknown time table is not estimated',()=>{
  assert.equal(dailyCampusStatus('2027-01-02').slots,8);
  assert.equal(dailyCampusStatus('2027-01-03').slots,0);
  assert.equal(dailyCampusStatus('2027-01-09').slots,0);
  assert.equal(scheduledCompleted([],600),null);
  assert.equal(scheduledCompleted(['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00'],720),4);
});

import { isPersonalBirthday } from '../lib/personalization.ts';
test('personal birthdays recur annually and anonymous/default profiles have no birthday marker',()=>{
  const personal={nickname:'Demo Friend',birthdayMonth:1,birthdayDay:10};
  assert.equal(isPersonalBirthday('2027-01-10',personal),true);
  assert.equal(isPersonalBirthday('2028-01-10',personal),true);
  assert.equal(isPersonalBirthday('2027-01-11',personal),false);
  assert.equal(isPersonalBirthday('2027-01-10',null),false);
});
