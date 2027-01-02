"use client";
import { HapticButton } from './haptic-button';
import { useState } from 'react';
import { ArrowRight, CalendarDays, Check, Cloud, Flag, MousePointer2, TrendingUp, X } from 'lucide-react';
import type { TourStepId } from '../lib/dashboard-tour';

function ExampleLabel({children}:{children?:React.ReactNode}){return <div className="tour-demo-label"><span>Example</span>{children}</div>}

function TotalsExample(){return <div className="tour-demo tour-totals-example"><ExampleLabel/><div className="tour-mini-totals"><div><span>Attended</span><strong>320</strong><span className="tour-mini-value-dot green"/></div><div><span>Assigned</span><strong>400</strong><span className="tour-mini-value-dot purple"/></div></div></div>}

function CurrentExample(){return <div className="tour-demo tour-current-example"><ExampleLabel/><div className="tour-current-visual"><div className="tour-mini-ring"><span>80<sup>%</sup></span></div><div><strong>320 ÷ 400</strong><span>× 100 = 80%</span><div className="tour-example-meter"><i/></div></div></div></div>}

function LeavesExample(){const [selected,setSelected]=useState<number[]>([13]);return <div className="tour-demo tour-leaves-example"><ExampleLabel><span className="tour-demo-action"><MousePointer2 size={12}/> Try a date</span></ExampleLabel><div className="tour-mini-dates">{[12,13,14].map((day,i)=><HapticButton hapticLayout="grid" type="button" key={day} aria-label={`Example day ${day}, ${selected.includes(day)?'marked leave':'not a leave'}`} aria-pressed={selected.includes(day)} data-selected={selected.includes(day)} onClick={()=>setSelected(v=>v.includes(day)?v.filter(d=>d!==day):[...v,day])}><small>{['Mon','Tue','Wed'][i]}</small><strong>{day}</strong>{selected.includes(day)?<X size={13}/>:<span className="tour-date-blank"/>}</HapticButton>)}</div><div className="tour-demo-result" aria-live="polite"><span className="tour-mini-leave-dot"/><strong>{selected.length*8} slots missed</strong><span>{selected.length} day{selected.length===1?'':'s'}</span></div></div>}

function EndExample(){const [end,setEnd]=useState(21);return <div className="tour-demo tour-end-example"><ExampleLabel><span className="tour-demo-action"><MousePointer2 size={12}/> Pick an end date</span></ExampleLabel><div className="tour-mini-dates">{[20,21,22].map((day,i)=><HapticButton hapticLayout="grid" type="button" key={day} aria-label={`Forecast through example day ${day}`} aria-pressed={end===day} data-selected={end===day} onClick={()=>setEnd(day)}><small>{['Tue','Wed','Thu'][i]}</small><strong>{day}</strong>{end===day?<Flag size={13}/>:<span className="tour-date-blank"/>}</HapticButton>)}</div><div className="tour-demo-result" aria-live="polite"><Flag size={14}/><strong>Forecast through day {end}</strong></div></div>}

function PredictionExample(){const [leave,setLeave]=useState(false);const percent=leave?'85.33':'86.67';return <div className="tour-demo tour-prediction-example"><ExampleLabel><span className="tour-mini-delta"><TrendingUp size={12}/> +{leave?'5.33':'6.67'} pts</span></ExampleLabel><div className="tour-predict-numbers"><span><small>Now</small><strong>80<sup>%</sup></strong></span><ArrowRight size={19}/><span><small>Projected</small><strong key={percent}>{percent}<sup>%</sup></strong></span></div><div className="tour-demo-choice" role="group" aria-label="Example forecast choices"><HapticButton hapticLayout="grid" type="button" aria-pressed={!leave} onClick={()=>setLeave(false)}>No leave</HapticButton><HapticButton hapticLayout="grid" type="button" aria-pressed={leave} onClick={()=>setLeave(true)}>1 leave</HapticButton></div></div>}

function SaveExample(){return <div className="tour-demo tour-save-example"><ExampleLabel/><div className="tour-save-visual"><div className="tour-cloud-icon"><Cloud size={34}/><span><Check size={14} strokeWidth={3}/></span></div><div><strong>Plan saved</strong><span>Ready on your next login</span></div></div></div>}

function CalendarExample(){const [open,setOpen]=useState(true);return <div className="tour-demo tour-calendar-example"><ExampleLabel><span className="tour-demo-action"><MousePointer2 size={12}/> Try it</span></ExampleLabel><div className="tour-mini-calendar" data-open={open} onPointerLeave={e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')setOpen(false)}}><button className="tour-mini-calendar-trigger" type="button" aria-expanded={open} aria-label="Toggle example campus calendar" onPointerEnter={e=>{if(e.pointerType==='mouse')setOpen(true)}} onClick={()=>setOpen(v=>!v)}><CalendarDays size={15}/> Campus calendar <span>⌄</span></button><div className="tour-mini-calendar-glass" aria-hidden="true"/><div className="tour-mini-calendar-body" aria-hidden={!open}><div><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div><div>{[12,13,14,15,16,17,18].map(d=><span key={d} data-kind={d===13?'holiday':d===16?'exam':'day'}>{d}</span>)}</div><div className="tour-mini-calendar-legend"><span><i/> Holiday</span><span><i/> Exam</span></div></div></div></div>}

export function TourVisual({id}:{id:TourStepId}){
  switch(id){
    case 'totals':return <TotalsExample/>;
    case 'current':return <CurrentExample/>;
    case 'leaves':return <LeavesExample/>;
    case 'end':return <EndExample/>;
    case 'prediction':return <PredictionExample/>;
    case 'save':return <SaveExample/>;
    case 'calendar':return <CalendarExample/>;
  }
}
