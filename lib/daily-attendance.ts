import { isSunday, UNIVERSITY_HOLIDAYS, percentage, SLOTS_PER_DAY, type Counts } from './attendance-forecast.ts';

export function dailyCampusStatus(date:string) {
  if(isSunday(date))return {slots:0,reason:'Sunday · no scheduled sessions'};
  const holiday=UNIVERSITY_HOLIDAYS.find(h=>h.date===date);
  return holiday?{slots:0,reason:holiday.name}:{slots:SLOTS_PER_DAY,reason:null};
}
export type DailyBasis='includes-completed'|'before-today';
// The current university timetable is unconfirmed. Populate these with actual
// end times in IST only when supplied; never estimate live completion times.
export const SLOT_END_TIMES_IST:readonly string[]=[];
export function scheduledCompleted(times:readonly string[],minutes:number):number|null {
  if(times.length!==SLOTS_PER_DAY||!Number.isFinite(minutes)||minutes<0||minutes>=1440)return null;
  const ends=times.map(t=>/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t)?Number(t.slice(0,2))*60+Number(t.slice(3)):NaN);
  if(ends.some((n,i)=>!Number.isFinite(n)||(i>0&&n<=ends[i-1])))return null;
  return ends.filter(n=>n<=minutes).length;
}
export function calculateDailyAttendance(
  totals:Counts|null,slots:number,completed:number,attendedSoFar:number,remainingAbsent:number,basis:DailyBasis
) {
  if(!Number.isInteger(slots)||slots<0||slots>SLOTS_PER_DAY||![completed,attendedSoFar,remainingAbsent].every(Number.isInteger)||completed<0||completed>slots||attendedSoFar<0||attendedSoFar>completed||remainingAbsent<0||remainingAbsent>slots-completed)return null;
  const remaining=slots-completed,remainingAttended=remaining-remainingAbsent;
  const daily={attended:attendedSoFar+remainingAttended,assigned:slots};
  // Do not double-count completed sessions in cumulative totals.
  const added=basis==='includes-completed'?{attended:remainingAttended,assigned:remaining}:daily;
  const validTotals=totals&&Number.isSafeInteger(totals.attended)&&Number.isSafeInteger(totals.assigned)&&totals.attended>=0&&totals.attended<=totals.assigned;
  const consistent=validTotals&&(basis!=='includes-completed'||(totals!.assigned>=completed&&totals!.attended>=attendedSoFar&&totals!.assigned-totals!.attended>=completed-attendedSoFar));
  const projected=consistent?{attended:totals!.attended+added.attended,assigned:totals!.assigned+added.assigned}:null;
  return {daily,projected,dailyPercentage:percentage(daily),projectedPercentage:projected?percentage(projected):null,remaining,added};
}
