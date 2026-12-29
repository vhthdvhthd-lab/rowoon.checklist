import fs from 'node:fs';
import assert from 'node:assert/strict';
const source = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = source.indexOf('// 참여 횟수는 기존 출결 상태 기준이다.');
const end = source.indexOf('// 대한민국 법정공휴일', start);
assert.ok(start >= 0 && end > start);
const helpers = new Function(source.slice(start,end) + '\nreturn { getPersonalAttendance, getDailyAttendance, getParticipationMonths, countParticipation, displayedDayNote, editDayNote, previousMonthKey, resolvedMonthOpinions };')();
const { getPersonalAttendance, getDailyAttendance, getParticipationMonths, countParticipation, displayedDayNote, editDayNote, previousMonthKey, resolvedMonthOpinions } = helpers;
const participants = Array.from({length:15}, (_,i)=>({id:String(i)}));
const month = '2027-01';
const holiday = key => key === '2027-01-01';
const jan = countParticipation(participants, {}, [month], holiday);
assert.equal(jan.personal, 300);
assert.equal(jan.daily, 300);
const data = {'0':{[month]:{days:{
 '2027-01-04':{status:'결석',dailyStatus:'등원',personal:{study:true},personalNote:'사유'},
 '2027-01-05':{status:'등원',dailyStatus:'미지원'},
 '2027-01-06':{status:'휴원'},
 '2027-01-07':{status:'미지원',dailyStatus:'등원'},
 '2027-01-09':{status:'결석'}, // weekend
 '2027-01-01':{status:'결석'} // holiday
}}}};
const totals = countParticipation(participants,data,[month],holiday);
assert.equal(totals.personal,297); assert.equal(totals.daily,298);
assert.deepEqual(totals.byPerson['0'],{personal:17,daily:18});
assert.equal(Object.values(totals.byPerson).reduce((n,p)=>n+p.personal,0),totals.personal);
assert.equal(Object.values(totals.byPerson).reduce((n,p)=>n+p.daily,0),totals.daily);
assert.equal(getPersonalAttendance({dailyStatus:'결석'}),'등원');
assert.equal(getDailyAttendance({status:'결석'}),'결석');
assert.deepEqual(getParticipationMonths('month',2027,month,participants,data),[month]);
assert.deepEqual(getParticipationMonths('all',2027,month,participants,data),[month]);
assert.equal(getParticipationMonths('year',2026,'2026-12',participants,data).length,5);
const old = {status:'결석',dailyStatus:'등원',personalNote:'기존 개인 비고',dailyNote:'기존 일상 비고',personal:{study:true},oral:'상',meal:'중'};
const edit = editDayNote(old,'personal','새 결석 비고');
assert.equal(edit.personalNote,'새 결석 비고');assert.equal(edit.dailyNote,'새 결석 비고');
assert.equal(edit.status,old.status);assert.equal(edit.dailyStatus,old.dailyStatus);
assert.deepEqual(edit.personal,old.personal);assert.equal(edit.oral,old.oral);assert.equal(edit.meal,old.meal);
assert.deepEqual(edit.linkedNoteBackups,[{personalNote:old.personalNote,dailyNote:old.dailyNote}]);
assert.equal(old.dailyNote,'기존 일상 비고');
const reverse = editDayNote({status:'등원',dailyStatus:'결석'},'daily','사유');
assert.equal(reverse.personalNote,'사유');assert.equal(displayedDayNote({status:'결석',personalNote:'사유'},'daily'),'사유');
for(const status of ['등원','미지원','휴원']){
 const separate=editDayNote({status,personalNote:'A',dailyNote:'B'},'personal','C');
 assert.equal(separate.personalNote,'C');assert.equal(separate.dailyNote,'B');
}
assert.equal(previousMonthKey('2027-01'),'2026-12');
const history={'2026-12':{days:{},integratedPersonalNote:'개인 12월',integratedDailyNote:'일상 12월'},'2027-01':{days:{existing:{status:'결석'}},integratedPersonalNote:'기존 1월',integratedDailyNote:''}};
const carried=resolvedMonthOpinions(history,'2027-01');
assert.equal(carried.integratedPersonalNote,'기존 1월');assert.equal(carried.integratedDailyNote,'일상 12월');
assert.deepEqual(carried.days,history['2027-01'].days);assert.equal(history['2027-01'].integratedDailyNote,'');
assert.equal(resolvedMonthOpinions({'2026-12':history['2026-12'],'2027-01':{days:{},integratedPersonalNote:'',integratedPersonalNoteInitialized:true}},'2027-01').integratedPersonalNote,'');
assert.equal(resolvedMonthOpinions({'2026-12':history['2026-12']},'2027-01').integratedPersonalNote,'개인 12월');
assert.equal((source.match(/<MergedStatusNote statusLabel=/g)||[]).length,2);
assert.ok(source.includes('창작활동'));
console.log('PASS: personal and daily attendance counts, default status, exclusions, absence-only bidirectional note linking, conflict retention, prior-month opinion copy/clear and merged editors.');