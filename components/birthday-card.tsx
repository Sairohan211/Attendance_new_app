"use client";
import { Cake, X } from 'lucide-react';
import { campusEntries, formatDate } from '../lib/attendance-forecast';
import { type StudentPersonalization } from '../lib/personalization';
const colors=['#bb8aff','#ff8cb5','#ffd57d','#72e3d4','#87a9ff'];
export function BirthdayCard({date,personalization,onClose}:{date:string;personalization:StudentPersonalization;onClose:()=>void}){
  const entries=campusEntries(date);
  return <section className="birthday-card" aria-label={personalization.nickname+"'s Birthday"}>
    <div className="birthday-confetti" aria-hidden="true">{Array.from({length:28},(_,i)=>{
      const angle=i*2.39996,dist=55+(i*31%105);
      return <i key={i} style={{'--dx':Math.cos(angle)*dist+'px','--dy':Math.sin(angle)*dist+'px','--spin':(i*83%540-270)+'deg','--delay':(i%5)*18+'ms',background:colors[i%colors.length]} as React.CSSProperties}/>;
    })}</div>
    <button className="birthday-close" type="button" onClick={onClose} aria-label="Close birthday card"><X size={16}/></button>
    <div className="birthday-cake"><Cake size={32} strokeWidth={1.8}/></div>
    <span className="birthday-date">{formatDate(date,{day:'numeric',month:'long'})}</span>
    <h3>{personalization.nickname}’s Birthday</h3>
    {entries.length>0&&<div className="birthday-overlap">{entries.map(entry=><span key={entry.name}>{entry.name}</span>)}</div>}
  </section>
}
