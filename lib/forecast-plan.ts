import { addDays, isSunday, parseTotals, validDate, UNIVERSITY_HOLIDAYS } from './attendance-forecast.ts';
export type ForecastPlan = { attended:string; assigned:string; asOf:string; leaves:string[]; end:string };
export function validateForecastPlan(value:unknown,today:string):ForecastPlan|null {
  if(!value||typeof value!=='object'||Array.isArray(value)) return null;
  const p=value as Record<string,unknown>;
  if(typeof p.attended!=='string'||typeof p.assigned!=='string'||!parseTotals(p.attended,p.assigned)||!validDate(p.asOf)||p.asOf>today||!validDate(p.end)||p.end<p.asOf||p.end>addDays(p.asOf,1830)||!Array.isArray(p.leaves)||p.leaves.length>1830) return null;
  const asOf=p.asOf, limit=addDays(asOf,1830), holidayDates=new Set(UNIVERSITY_HOLIDAYS.map(h=>h.date));
  if(!p.leaves.every(d=>validDate(d)&&d>asOf&&d<=limit&&!isSunday(d)&&!holidayDates.has(d)))return null;
  return {attended:String(Number(p.attended)),assigned:String(Number(p.assigned)),asOf,end:p.end,leaves:[...new Set<string>(p.leaves)].sort()};
}
