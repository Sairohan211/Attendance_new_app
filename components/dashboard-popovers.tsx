"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Info, CalendarCheck, Flag, Sparkles, RotateCcw } from 'lucide-react';
import { CalendarDateDetails } from './calendar-date-details';
import { addDays, dateKey, dateObject, formatDate, isSunday, CAMPUS_SCHEDULE, campusEntries, periodLabel } from '../lib/attendance-forecast';

function useDismissablePopover(extra?:RefObject<HTMLDivElement|null>){
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const cancel=()=>{if(timer.current){clearTimeout(timer.current);timer.current=null}};
  const contains=(node:Node|null)=>!!(root.current?.contains(node)||extra?.current?.contains(node));
  const close=()=>{cancel();if(contains(document.activeElement)&&document.activeElement!==trigger.current)trigger.current?.focus({preventScroll:true});setOpen(false)};
  const leave=(delay=280)=>{cancel();timer.current=setTimeout(()=>{
    // Do not dismiss a keyboard user's focused controls.
    if(!root.current?.querySelector(':focus-visible')&&!extra?.current?.querySelector(':focus-visible'))close();
  },delay)};
  useEffect(()=>{
    if(!open)return;
    function outside(e:PointerEvent){if(!contains(e.target as Node)){close()}}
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
  const positioner=useRef<HTMLDivElement>(null);
  const p=useDismissablePopover(positioner),id=useId();
  const [portalHost,setPortalHost]=useState<HTMLElement|null>(null);
  const openedByHover=useRef(false);
  const measureCalendar=useRef<()=>void>(()=>{});
  // The calendar lives outside the blurred navbar so its own backdrop samples
  // the dashboard, rather than only the navbar's backdrop-filter layer.
  useLayoutEffect(()=>{
    setPortalHost(p.root.current?.closest<HTMLElement>('.glass-experience')??null);
  },[]);
  useLayoutEffect(()=>{
    if(!portalHost)return;
    const button=p.trigger.current,shell=positioner.current;
    if(!button||!shell)return;
    function measure(){
      if(!button||!shell)return;
      const anchor=button.getBoundingClientRect();
      const viewport=document.documentElement.clientWidth;
      const width=shell.getBoundingClientRect().width;
      const left=Math.max(12,Math.min(anchor.right-width,viewport-width-12));
      const top=Math.max(12,anchor.bottom+10);
      shell.style.setProperty('--calendar-left',`${left}px`);
      shell.style.setProperty('--calendar-top',`${top}px`);
      shell.style.setProperty('--calendar-max-height',`${Math.max(140,window.innerHeight-top-12)}px`);
      shell.style.setProperty('--calendar-x',`${anchor.left-left}px`);
      shell.style.setProperty('--calendar-y',`${anchor.top-top}px`);
      shell.style.setProperty('--calendar-anchor-width',`${anchor.width}px`);
      shell.style.setProperty('--calendar-anchor-height',`${anchor.height}px`);
      shell.style.setProperty('--calendar-clip-left',`${Math.max(0,anchor.left-left)}px`);
      shell.style.setProperty('--calendar-clip-right',`${Math.max(0,left+width-anchor.right)}px`);
      if(anchor.bottom<0||anchor.top>window.innerHeight)p.close();
    }
    measureCalendar.current=measure;
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(button);observer.observe(shell);
    if(p.root.current)observer.observe(p.root.current);
    window.addEventListener('resize',measure);
    window.addEventListener('scroll',measure,{passive:true});
    return()=>{measureCalendar.current=()=>{};observer.disconnect();window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure)};
  },[portalHost]);
  useEffect(()=>{if(!p.open)openedByHover.current=false},[p.open]);
  const [month,setMonth]=useState(monthStart(today));
  const [direction,setDirection]=useState(1);
  const [activeDate,setActiveDate]=useState<string|null>(null);
  const offset=(dateObject(month).getUTCDay()+6)%7;
  const count=dateObject(addDays(moveMonth(month,1),-1)).getUTCDate();
  const cells=Array.from({length:Math.ceil((offset+count)/7)*7},(_,i)=>i<offset||i>=offset+count?null:addDays(month,i-offset));
  const entries=CAMPUS_SCHEDULE.filter(h=>h.start<moveMonth(month,1)&&h.end>=month);
  const navigate=(delta:number)=>{setActiveDate(null);setDirection(delta);setMonth(m=>moveMonth(m,delta))};
  function openCalendar(fromHover:boolean){
    p.cancel();
    if(!p.open){measureCalendar.current();openedByHover.current=fromHover;setActiveDate(null);setMonth(monthStart(today));p.setOpen(true)}
  }
  return <div className="header-calendar popover-anchor" ref={p.root} onPointerEnter={p.cancel} onPointerLeave={e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')p.leave(95)}}>
    <button type="button" className="header-calendar-trigger" data-tour="calendar" ref={p.trigger} aria-label={`Calendar, ${formatDate(today,{day:'numeric',month:'long',year:'numeric'})}`} aria-expanded={p.open} aria-controls={id} onPointerEnter={e=>{if(e.pointerType==='mouse'||(e.pointerType==='pen'&&e.buttons===0))openCalendar(true)}} onKeyDown={e=>{if(e.key==='Tab'&&!e.shiftKey&&p.open){const first=positioner.current?.querySelector<HTMLButtonElement>('.hc-today-link');if(first){e.preventDefault();first.focus({preventScroll:true})}}}} onClick={e=>{p.cancel();if(!p.open)openCalendar(false);else if(openedByHover.current&&e.detail>0)openedByHover.current=false;else p.close()}}><CalendarDays size={19}/><span>{formatDate(today,{day:'numeric',month:'short',year:'numeric'})}</span><ChevronDown className="header-date-chevron" size={15}/></button>
    {portalHost&&createPortal(<div ref={positioner} className="header-calendar-positioner" data-open={p.open} onPointerEnter={p.cancel} onPointerLeave={e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')p.leave(95)}}>
      <div className="header-calendar-glass" aria-hidden="true"><span className="calendar-glass-sheen"/></div>
      <div id={id} className="header-calendar-popover" data-open={p.open} aria-hidden={!p.open} inert={!p.open}>
      <div className="header-calendar-content">
      <div className="hc-title"><span><CalendarCheck size={17}/> Campus planner</span><button type="button" onClick={()=>{setActiveDate(null);setDirection(1);setMonth(monthStart(today))}} className="hc-today-link">Today</button></div>
      <div className="hc-navigation"><button type="button" className="hc-nav" aria-label="Previous calendar month" disabled={month<='1900-01-01'} onClick={()=>navigate(-1)}><ChevronLeft size={18}/></button><strong aria-live="polite">{formatDate(month,{month:'long',year:'numeric'})}</strong><button type="button" className="hc-nav" aria-label="Next calendar month" disabled={month>='2199-12-01'} onClick={()=>navigate(1)}><ChevronRight size={18}/></button></div>
      <div className="hc-grid hc-weekdays" aria-hidden="true">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,i)=><span key={i}>{d}</span>)}</div>
      <div className="hc-grid hc-days" key={month} data-direction={direction} aria-label={formatDate(month,{month:'long',year:'numeric'})}>
      {cells.map((date,i)=>{
        if(!date)return <span key={`b${i}`}/>;
        const items=campusEntries(date),holiday=items.some(h=>h.kind==='holiday'),exam=items.some(h=>h.kind==='exam'),event=items.some(h=>h.kind==='event');
        const inspect=()=>setActiveDate(items.length?date:null);
        const props={className:"hc-day",'data-today':date===today,'data-sunday':isSunday(date),'data-holiday':holiday,'data-exam':exam,'data-event':event,'data-campus':items.length>0,'data-inspected':activeDate===date,'aria-current':date===today?'date' as const:undefined,'aria-label':`${formatDate(date,{day:'numeric',month:'long',year:'numeric'})}${items.length?' · '+items.map(h=>h.name).join(', '):''}`,onPointerEnter:inspect};
        return items.length?<button type="button" {...props} key={date} onFocus={inspect} onClick={inspect}><span>{dateObject(date).getUTCDate()}</span><span className="campus-cell-markers">{holiday&&<b data-kind="holiday"/>}{exam&&<b data-kind="exam"/>}{event&&<b data-kind="event"/>}</span></button>:<span {...props} key={date}>{dateObject(date).getUTCDate()}</span>;
      })}
      </div>
      <div className="hc-legend"><span><i className="hc-today-dot"/>Today</span><span><i className="hc-holiday-dot"/>Holiday</span><span><i className="hc-exam-dot"/>Exam</span>{entries.some(h=>h.kind==='event')&&<span><i className="hc-event-dot"/>Event</span>}</div>
      <CalendarDateDetails date={activeDate}/>
      <div className="hc-events"><p className="campus-disclaimer">Unofficial planning dates · subject to change</p>{entries.length?<ul>{entries.map(h=><li key={h.name}><i className={`hc-${h.kind}-dot`}/><span>{periodLabel(h)}</span><strong>{h.name}</strong></li>)}</ul>:<p>No holidays or exams listed this month.</p>}</div>
      </div>
      </div>
    </div>,portalHost)}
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
      <p className="planning-help-foot"><Sparkles size={15}/> Sundays and listed holidays are skipped automatically. Blue exam dates are provisional.</p>
      <button type="button" className="help-replay" onClick={()=>{p.close();setPinned(false);onReplay()}}><RotateCcw size={15}/> Replay beginner tour</button>
    </div>
  </div>
}
