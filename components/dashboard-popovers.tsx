"use client";
import { useEffect, useId, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Info, CalendarCheck, Flag, Sparkles, RotateCcw } from 'lucide-react';
import { addDays, dateKey, dateObject, formatDate, isSunday, UNIVERSITY_HOLIDAYS, UNIVERSITY_EVENTS } from '../lib/attendance-forecast';

function useDismissablePopover(){
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const cancel=()=>{if(timer.current){clearTimeout(timer.current);timer.current=null}};
  const close=()=>{cancel();if(root.current?.contains(document.activeElement)&&document.activeElement!==trigger.current)trigger.current?.focus({preventScroll:true});setOpen(false)};
  const leave=()=>{cancel();timer.current=setTimeout(()=>{
    // Do not dismiss a keyboard user's focused controls.
    if(!root.current?.querySelector(':focus-visible'))close();
  },280)};
  useEffect(()=>{
    if(!open)return;
    function outside(e:PointerEvent){if(!root.current?.contains(e.target as Node)){close()}}
    function key(e:KeyboardEvent){if(e.key==='Escape'){close();trigger.current?.focus({preventScroll:true})}}
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key);cancel()}
  },[open]);
  useEffect(()=>()=>cancel(),[]);
  return {open,setOpen,root,trigger,cancel,close,leave};
}

const monthStart=(date:string)=>`${date.slice(0,7)}-01`;
function moveMonth(date:string,delta:number){const d=dateObject(date);d.setUTCMonth(d.getUTCMonth()+delta);return dateKey(d)}
export function HeaderCalendar({today}:{today:string}){
  const p=useDismissablePopover(),id=useId();
  const [month,setMonth]=useState(monthStart(today));
  const [direction,setDirection]=useState(1);
  const offset=(dateObject(month).getUTCDay()+6)%7;
  const count=dateObject(addDays(moveMonth(month,1),-1)).getUTCDate();
  const cells=Array.from({length:Math.ceil((offset+count)/7)*7},(_,i)=>i<offset||i>=offset+count?null:addDays(month,i-offset));
  const entries=[...UNIVERSITY_HOLIDAYS.map(h=>({...h,kind:'holiday' as const})),...UNIVERSITY_EVENTS.map(h=>({...h,kind:'event' as const}))].filter(h=>h.date.startsWith(month.slice(0,7))).sort((a,b)=>a.date.localeCompare(b.date));
  const navigate=(delta:number)=>{setDirection(delta);setMonth(m=>moveMonth(m,delta))};
  return <div className="header-calendar popover-anchor" ref={p.root} onPointerEnter={p.cancel} onPointerLeave={e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')p.leave()}}>
    <button type="button" className="header-calendar-trigger" ref={p.trigger} aria-label={`Calendar, ${formatDate(today,{day:'numeric',month:'long',year:'numeric'})}`} aria-expanded={p.open} aria-controls={id} onClick={()=>{p.cancel();if(p.open)p.close();else{setMonth(monthStart(today));p.setOpen(true)}}}><CalendarDays size={19}/><span>{formatDate(today,{day:'numeric',month:'short',year:'numeric'})}</span><ChevronDown className="header-date-chevron" size={15}/></button>
    <div id={id} className="dashboard-popover header-calendar-popover" data-open={p.open} aria-hidden={!p.open} inert={!p.open}>
      <div className="hc-title"><span><CalendarCheck size={17}/> University calendar</span><button type="button" onClick={()=>{setDirection(1);setMonth(monthStart(today))}} className="hc-today-link">Today</button></div>
      <div className="hc-navigation"><button type="button" className="hc-nav" aria-label="Previous calendar month" disabled={month<='1900-01-01'} onClick={()=>navigate(-1)}><ChevronLeft size={18}/></button><strong aria-live="polite">{formatDate(month,{month:'long',year:'numeric'})}</strong><button type="button" className="hc-nav" aria-label="Next calendar month" disabled={month>='2199-12-01'} onClick={()=>navigate(1)}><ChevronRight size={18}/></button></div>
      <div className="hc-grid hc-weekdays" aria-hidden="true">{['M','T','W','T','F','S','S'].map((d,i)=><span key={i}>{d}</span>)}</div>
      <div className="hc-grid hc-days" key={month} data-direction={direction} aria-label={formatDate(month,{month:'long',year:'numeric'})}>
      {cells.map((date,i)=>{if(!date)return <span key={`b${i}`}/>;const items=entries.filter(h=>h.date===date),holiday=items.some(h=>h.kind==='holiday'),event=items.some(h=>h.kind==='event');return <span className="hc-day" key={date} data-today={date===today} data-sunday={isSunday(date)} data-holiday={holiday} data-event={event} aria-current={date===today?'date':undefined} aria-label={`${formatDate(date,{day:'numeric',month:'long',year:'numeric'})}${items.length?' · '+items.map(h=>h.name).join(', '):''}`} title={items.map(h=>h.name).join(' · ')||undefined}><span>{dateObject(date).getUTCDate()}</span>{(holiday||event)&&<span className="hc-markers">{holiday&&<i className="hc-holiday-dot"/>}{event&&<i className="hc-event-dot"/>}</span>}</span>})}
      </div>
      <div className="hc-legend"><span><i className="hc-today-dot"/>Today</span><span><i className="hc-holiday-dot"/>Holiday</span><span><i className="hc-event-dot"/>Event</span></div>
      <div className="hc-events">{entries.length?<ul>{entries.map((h,i)=><li key={`${h.date}-${i}`}><i className={h.kind==='holiday'?'hc-holiday-dot':'hc-event-dot'}/><span>{formatDate(h.date,{day:'numeric',month:'short'})}</span><strong>{h.name}</strong></li>)}</ul>:<p>No holidays or events listed this month.</p>}</div>
    </div>
  </div>
}
export function PlanningHelp({onReplay}:{onReplay:()=>void}){
  const p=useDismissablePopover(),id=useId();
  const [pinned,setPinned]=useState(false);
  useEffect(()=>{if(!p.open)setPinned(false)},[p.open]);
  return <div className="planning-help popover-anchor" ref={p.root} onPointerEnter={e=>{p.cancel();if(e.pointerType==='mouse')p.setOpen(true)}} onPointerLeave={e=>{if(!pinned&&(e.pointerType==='mouse'||e.pointerType==='pen'))p.leave()}}>
    <button type="button" className="planning-info-button" aria-label="How to plan attendance" aria-expanded={p.open} aria-controls={id} ref={p.trigger} onClick={()=>{p.cancel();if(p.open&&pinned){p.close();setPinned(false)}else{p.setOpen(true);setPinned(true)}}}><Info size={18}/></button>
    <div id={id} className="dashboard-popover planning-help-popover" data-open={p.open} aria-hidden={!p.open} inert={!p.open}>
      <strong className="planning-help-title">How to use the calendar</strong>
      <div className="planning-help-row"><span className="help-leave"><CalendarDays size={17}/></span><div><strong>Select Leaves</strong><p>Tap dates you will be absent. Red dates count as 8 missed slots.</p></div></div>
      <div className="planning-help-row"><span className="help-end"><Flag size={17}/></span><div><strong>Select End Date</strong><p>Tap the last date you want to predict through. It will turn purple.</p></div></div>
      <p className="planning-help-foot"><Sparkles size={15}/> Sundays and university holidays are skipped automatically.</p>
      <button type="button" className="help-replay" onClick={()=>{p.close();setPinned(false);onReplay()}}><RotateCcw size={15}/> Replay beginner tour</button>
    </div>
  </div>
}
