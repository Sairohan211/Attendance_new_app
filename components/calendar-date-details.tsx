"use client";
import { BookOpenCheck, Cake, CalendarDays, Sun } from 'lucide-react';
import { addDays, campusEntries, formatDate, type CampusPeriod } from '../lib/attendance-forecast';

export function CampusIcon({kind,size=13}:{kind:CampusPeriod['kind'];size?:number}) {
  return kind==='exam'?<BookOpenCheck size={size} strokeWidth={2}/>:kind==='holiday'?<Sun size={size} strokeWidth={2.15}/>:<CalendarDays size={size} strokeWidth={2}/>;
}

export function CampusMarkers({holiday,exam,event,birthday=false}:{holiday:boolean;exam:boolean;event:boolean;birthday?:boolean}) {
  return <span className="campus-cell-markers" aria-hidden="true">
    {holiday&&<span data-kind="holiday"><CampusIcon kind="holiday" size={11}/></span>}
    {exam&&<span data-kind="exam"><CampusIcon kind="exam" size={11}/></span>}
    {event&&<span data-kind="event"><CampusIcon kind="event" size={11}/></span>}
    {birthday&&<span data-kind="birthday"><Cake size={11}/></span>}
  </span>
}

// Join dates of the same scheduled period across a calendar week, never across a row.
export function campusRange(date:string,index:number) {
  const items=campusEntries(date);
  const period=items.find(h=>h.kind==='holiday')??items.find(h=>h.kind==='exam')??items[0];
  if(!period)return {};
  return {
    'data-period-start':index%7===0||date===period.start||addDays(date,-1).slice(0,7)!==date.slice(0,7),
    'data-period-end':index%7===6||date===period.end||addDays(date,1).slice(0,7)!==date.slice(0,7),
  };
}

// A transient, anchored date-detail card; no placeholder or extra vertical row.
export function CalendarDateDetails({date,index,rows}:{date:string|null;index:number;rows:number}) {
  const entries=date?campusEntries(date):[];
  if(!date||!entries.length||index<0)return null;
  const row=Math.floor(index/7),col=index%7;
  return <div className="campus-date-tooltip" key={date} data-side={row>=2?'above':'below'} data-align={col>=4?'right':'left'} style={{'--tip-row':row,'--tip-rows':rows,'--tip-col':col} as React.CSSProperties} role="status">
    <div className="campus-detail-date">{formatDate(date,{weekday:'short',day:'numeric',month:'short'})}</div>
    {entries.map(entry=><div className="campus-detail-row" data-kind={entry.kind} key={entry.name}>
      <span className="campus-detail-icon"><CampusIcon kind={entry.kind} size={16}/></span>
      <div><strong>{entry.name}</strong><small>{entry.kind==='holiday'?'Holiday · no slots assigned':entry.kind==='exam'?'Exam period · subject schedule pending':'Campus event'}</small></div>
    </div>)}
  </div>
}
