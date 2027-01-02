"use client";
import { CalendarDays, GraduationCap, Sparkles } from 'lucide-react';
import { campusEntries, formatDate } from '../lib/attendance-forecast';

export function CalendarDateDetails({date}:{date:string|null}) {
  const entries=date?campusEntries(date):[];
  return <div className="campus-date-detail" data-active={entries.length>0} aria-live="polite">
    {date&&entries.length?<div className="campus-date-card" key={date}>
      <div className="campus-detail-date">{formatDate(date,{weekday:'short',day:'numeric',month:'short'})}</div>
      {entries.map(entry=><div className="campus-detail-row" data-kind={entry.kind} key={entry.name}>
        <span className="campus-detail-icon">{entry.kind==='exam'?<GraduationCap size={16}/>:entry.kind==='holiday'?<Sparkles size={15}/>:<CalendarDays size={15}/>}</span>
        <div><strong>{entry.name}</strong><small>{entry.kind==='holiday'?'Holiday · no slots assigned':entry.kind==='exam'?'Exam period · subject schedule pending':'Campus event'}</small></div>
      </div>)}
    </div>:<div className="campus-detail-idle"><CalendarDays size={17}/><span>Hover or tap a marked date to see what's on.</span></div>}
  </div>
}
