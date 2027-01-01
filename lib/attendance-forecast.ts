export const SLOTS_PER_DAY = 8;
export type Counts = { attended: number; assigned: number };
export type Holiday = { date: string; name: string };
// Populate with the NIAT holiday list after the university confirms the dates.
export const UNIVERSITY_HOLIDAYS: readonly Holiday[] = [];
// Campus events are informational only. Add confirmed dates here, without changing attendance calculations.
export const UNIVERSITY_EVENTS: readonly Holiday[] = [];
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
