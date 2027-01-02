"use client";
import { HapticButton } from './haptic-button';
import { useEffect, useState } from 'react';
import { useDateHover } from './use-date-hover';
import { ChevronLeft, ChevronRight, Check, Flag, X } from 'lucide-react';
import { CalendarDateDetails, CampusMarkers, campusRange } from './calendar-date-details';
import { campusEntries, addDays, dateKey, dateObject, formatDate, isSunday, type CalendarMode, type Holiday } from '../lib/attendance-forecast';

type Props = { mode:CalendarMode; asOf:string; maxDate:string; end:string; leaves:string[]; holidays:readonly Holiday[]; onSelect:(date:string)=>void; onPreview:(date:string|null)=>void };
const monthStart = (date:string) => `${date.slice(0,7)}-01`;
const moveMonth = (date:string, offset:number) => { const d=dateObject(date); d.setUTCMonth(d.getUTCMonth()+offset); return dateKey(d); };
export function ForecastCalendar({ mode,asOf,maxDate,end,leaves,holidays,onSelect,onPreview }:Props) {
  const min=mode==='leave'?addDays(asOf,1):asOf;
  const [month,setMonth]=useState(monthStart(end||asOf));
  const [direction,setDirection]=useState(1);
  const [activeDate,setActiveDate]=useState<string|null>(null);
  const hover=useDateHover();
  useEffect(()=>{hover.cancel();setActiveDate(null);onPreview(null)},[mode]);
  const offset=(dateObject(month).getUTCDay()+6)%7;
  const n=dateObject(addDays(moveMonth(month,1),-1)).getUTCDate();
  const slots=Array.from({length:Math.ceil((offset+n)/7)*7},(_,i)=>i<offset||i>=offset+n?null:addDays(month,i-offset));
  function navigate(delta:number){hover.cancel();onPreview(null);setActiveDate(null);setDirection(delta);setMonth(moveMonth(month,delta))}
  return <div className="forecast-calendar" aria-label="Attendance planning calendar" data-mode={mode}>
    <div className="fc-header"><button type="button" className="icon-button" aria-label="Previous month" disabled={month<=monthStart(min)} onClick={()=>navigate(-1)}><ChevronLeft size={19}/></button><strong key={month} aria-live="polite">{formatDate(month,{month:'long',year:'numeric'})}</strong><button type="button" className="icon-button" aria-label="Next month" disabled={month>=monthStart(maxDate)} onClick={()=>navigate(1)}><ChevronRight size={19}/></button></div>
    <div className="fc-grid fc-weekdays"><div className="fc-weekday">Mon</div><div className="fc-weekday">Tue</div><div className="fc-weekday">Wed</div><div className="fc-weekday">Thu</div><div className="fc-weekday">Fri</div><div className="fc-weekday">Sat</div><div className="fc-weekday sunday-label">Sun</div></div>
    <div className="fc-grid fc-dates campus-date-grid" key={month} data-direction={direction} onPointerLeave={e=>{if(e.pointerType!=='touch'){hover.cancel();setActiveDate(null);onPreview(null)}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){hover.cancel();setActiveDate(null);onPreview(null)}}}>
      {slots.map((date,i)=>{
        if(!date)return <div key={`blank-${i}`} className="fc-blank"/>;
        const items=campusEntries(date),holiday=holidays.find(h=>h.date===date),exam=items.some(h=>h.kind==='exam'),event=items.some(h=>h.kind==='event');
        const sunday=isSunday(date),leave=leaves.includes(date)&&!sunday&&!holiday,isEnd=date===end,unavailable=date<min||date>maxDate||(mode==='leave'&&(sunday||!!holiday)),within=!!end&&date>asOf&&date<=end;
        const status=[...items.map(h=>h.name),sunday?'Sunday':leave?'Leave':date===asOf?'Today':!holiday&&!exam?'Working day':'',isEnd?'End date':''].filter(Boolean).join(', ');
        const inspect=()=>setActiveDate(items.length?date:null);
        return <HapticButton hapticLayout="grid" key={date} type="button" aria-label={`${formatDate(date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})} — ${status}${unavailable&&items.length?' · View details only':''}`} aria-pressed={unavailable?undefined:mode==='leave'?leave:isEnd} disabled={unavailable&&!items.length} data-inspect-only={unavailable&&items.length>0} data-campus={items.length>0} {...campusRange(date,i)} data-inspected={activeDate===date} className={['fc-day',sunday?'fc-sunday':'',holiday?'fc-holiday':'',exam?'fc-exam':'',event?'fc-event':'',leave?'fc-leave':'',isEnd?'fc-end':'',leave&&isEnd?'fc-both':'',within?'fc-in-range':'',date===asOf?'fc-today':''].join(' ')} onPointerEnter={e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){setActiveDate(null);onPreview(null);hover.start(()=>{inspect();if(!unavailable)onPreview(date)})}}} onPointerLeave={e=>{if(e.pointerType!=='touch'){hover.cancel();setActiveDate(null);onPreview(null)}}} onFocus={e=>{if(e.currentTarget.matches(':focus-visible')){hover.cancel();inspect();if(!unavailable)onPreview(date)}}} onBlur={()=>{hover.cancel();onPreview(null)}} onClick={()=>{hover.cancel();inspect();onPreview(null);if(!unavailable)onSelect(date)}}><span>{dateObject(date).getUTCDate()}</span>{isEnd?<Flag size={12} className="fc-date-marker"/>:leave?<X size={11} className="fc-date-marker"/>:null}{items.length>0&&<CampusMarkers holiday={!!holiday} exam={exam} event={event}/>}{isEnd&&leave&&<X size={10} className="fc-leave-marker"/>}</HapticButton>;
      })}
      <CalendarDateDetails date={activeDate} index={slots.indexOf(activeDate)} rows={slots.length/7}/>
    </div>
  </div>;
}
