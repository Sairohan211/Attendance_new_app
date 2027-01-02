export const SLOTS_PER_DAY = 8;
export type Counts = { attended: number; assigned: number };
export type Holiday = { date: string; name: string };
export const dateKey = (date: Date) => date.toISOString().slice(0, 10);
export const dateObject = (date: string) => new Date(`${date}T12:00:00Z`);
export function validDate(date: unknown): date is string {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = dateObject(date);
  return Number.isFinite(d.getTime()) && dateKey(d) === date;
}
export function addDays(date: string, days: number) {
  const next = dateObject(date); next.setUTCDate(next.getUTCDate() + days); return dateKey(next);
}
export function isSunday(date: string) { return dateObject(date).getUTCDay() === 0; }
export function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-IN', { ...options, timeZone: 'UTC' }).format(dateObject(date));
}
// Student-provided planning dates, not an official university calendar.
export type CampusPeriod = { start:string; end:string; name:string; kind:'holiday'|'exam'|'event' };
const holiday = (start:string,name:string,end=start):CampusPeriod => ({start,end,name,kind:'holiday'});
const exam = (start:string,end:string,name:string):CampusPeriod => ({start,end,name,kind:'exam'});
export const CAMPUS_SCHEDULE:readonly CampusPeriod[] = [
  holiday('2027-01-09','Sankranti holidays','2027-01-16'),
  exam('2027-01-18','2027-01-25','Mid-1 examination'),
  holiday('2027-01-26','Republic Day'),
  exam('2027-03-03','2027-03-12','Mid-2 examination'),
  holiday('2027-03-06','Maha Shivaratri'),
  holiday('2027-03-10','Ramzan / Eid ul-Fitr'),
  holiday('2027-03-22','Holi'),
  holiday('2027-03-26','Good Friday'),
  holiday('2027-04-07','Ugadi'),
  holiday('2027-04-14','Ambedkar Jayanti'),
  holiday('2027-04-15','Ram Navami'),
];
export const UNIVERSITY_HOLIDAYS:readonly Holiday[] = CAMPUS_SCHEDULE.filter(p=>p.kind==='holiday').flatMap(p=>{
  const days:Holiday[]=[];for(let date=p.start;date<=p.end;date=addDays(date,1))days.push({date,name:p.name});return days;
});
export const campusEntries = (date:string) => CAMPUS_SCHEDULE.filter(p=>p.start<=date&&p.end>=date);
export function periodLabel(p:CampusPeriod) {
  const fmt=(date:string)=>formatDate(date,{day:'numeric',month:'short'});
  return p.start===p.end?fmt(p.start):p.start.slice(0,7)===p.end.slice(0,7)?`${dateObject(p.start).getUTCDate()}–${fmt(p.end)}`:`${fmt(p.start)} – ${fmt(p.end)}`;
}
export function parseTotals(attended: string, assigned: string): Counts | null {
  if (!/^\d+$/.test(attended) || !/^\d+$/.test(assigned)) return null;
  const a = Number(attended), t = Number(assigned);
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(t) || t > 1_000_000 || a > t) return null;
  return { attended: a, assigned: t };
}
export const percentage = (counts: Counts) => counts.assigned > 0 ? counts.attended / counts.assigned * 100 : null;
export function calculateForecast(counts: Counts, asOf: string, end: string, leaves: readonly string[], holidays: readonly Holiday[]) {
  if (!validDate(asOf) || !validDate(end) || end < asOf || !parseTotals(String(counts.attended), String(counts.assigned))) return null;
  const holidayDates = new Set(holidays.filter(h => validDate(h.date)).map(h => h.date));
  const leaveDates = new Set(leaves.filter(validDate));
  let sundays = 0, holidayDays = 0, leaveDays = 0, workingDays = 0;
  // The session totals already include the as-of date. Include the end date.
  for (let date = addDays(asOf, 1); date <= end; date = addDays(date, 1)) {
    if (isSunday(date)) { sundays++; continue; }
    if (holidayDates.has(date)) { holidayDays++; continue; }
    workingDays++;
    if (leaveDates.has(date)) leaveDays++;
  }
  const attendingDays = workingDays - leaveDays;
  const futureAssigned = workingDays * SLOTS_PER_DAY, futureAttended = attendingDays * SLOTS_PER_DAY;
  const projected = { assigned: counts.assigned + futureAssigned, attended: counts.attended + futureAttended };
  return { sundays, holidayDays, leaveDays, workingDays, attendingDays, futureAssigned, futureAttended, projected, currentPercentage: percentage(counts), projectedPercentage: percentage(projected) };
}

export type CalendarMode = 'leave' | 'end';
export function previewForecast(counts: Counts, asOf: string, end: string, leaves: readonly string[], holidays: readonly Holiday[], mode: CalendarMode, date: string) {
  if (!validDate(date) || date < asOf) return null;
  if (mode === 'end') return calculateForecast(counts, asOf, date, leaves, holidays);
  if (!validDate(end) || date <= asOf || isSunday(date) || holidays.some(h => h.date === date)) return null;
  const hypotheticalLeaves = leaves.includes(date) ? leaves.filter(d => d !== date) : [...leaves, date];
  return calculateForecast(counts, asOf, end, hypotheticalLeaves, holidays);
}
