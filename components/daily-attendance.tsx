"use client";
import { HapticButton } from './haptic-button';
import { useEffect, useState } from 'react';
import { ArrowRight, CalendarCheck, ChevronDown, Clock3 } from 'lucide-react';
import { calculateDailyAttendance, dailyCampusStatus, scheduledCompleted, SLOT_END_TIMES_IST, type DailyBasis } from '../lib/daily-attendance';
import { type Counts } from '../lib/attendance-forecast';

function nowMinutesIST(){
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  return Number(parts.find(x=>x.type==='hour')?.value)*60+Number(parts.find(x=>x.type==='minute')?.value);
}
const choices=(max:number)=>Array.from({length:max+1},(_,i)=><option key={i} value={i}>{i}</option>);
const pct=(p:number|null)=>p===null?'—':p.toFixed(2)+'%';
export function DailyAttendance({today,totals,asOf}:{today:string;totals:Counts|null;asOf:string}) {
  const {slots,reason}=dailyCampusStatus(today);
  const [open,setOpen]=useState(false),[clock,setClock]=useState<number|null>(null);
  const [manual,setManual]=useState<number|null>(null),[attended,setAttended]=useState<number|null>(null),[absent,setAbsent]=useState<number|null>(null);
  const [basisOverride,setBasisOverride]=useState<DailyBasis|null>(null);
  useEffect(()=>{setClock(nowMinutesIST());const id=setInterval(()=>setClock(nowMinutesIST()),15000);return()=>clearInterval(id)},[]);
  const live=clock===null||slots===0?null:scheduledCompleted(SLOT_END_TIMES_IST,clock);
  const completed=slots===0?0:manual??live;
  const remaining=completed===null?slots:slots-completed;
  const attendedSoFar=completed===null?null:Math.min(attended??completed,completed);
  const missed=completed===null?null:Math.min(absent??0,remaining);
  const basis=basisOverride??(asOf===today?'includes-completed':'before-today');
  // Only today's running totals or yesterday's closing totals are a trustworthy base.
  const totalsAreCurrent=asOf===today;
  const previousDate=new Date(today+'T12:00:00Z');previousDate.setUTCDate(previousDate.getUTCDate()-1);
  const yesterday=previousDate.toISOString().slice(0,10);
  const usableTotals=basis==='includes-completed'&&totalsAreCurrent||basis==='before-today'&&(totalsAreCurrent||asOf===yesterday)?totals:null;
  const result=completed!==null&&attendedSoFar!==null&&missed!==null&&slots>0?calculateDailyAttendance(usableTotals,slots,completed,attendedSoFar,missed,basis):null;
  function setCompleted(value:number|null){setManual(value);setAttended(null);setAbsent(null)}
  return <div className="daily-attendance" data-open={open}>
    <HapticButton hapticLayout="block" type="button" className="daily-summary" aria-expanded={open} aria-controls="daily-attendance-details" onClick={()=>setOpen(v=>!v)}>
      <span className="daily-icon"><Clock3 size={18}/></span><span className="daily-summary-copy"><strong>Today's sessions</strong><small>{reason?'No sessions today':completed===null?'Set completed slots':`${completed} of ${slots} completed`}{live!==null&&manual===null&&!reason?' · Live':''}</small></span>
      <span className="daily-progress" aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i} data-done={completed!==null&&i<completed} data-off={!slots}/>)}</span>
      <ChevronDown className="daily-chevron" size={16}/>
    </HapticButton>
    {open&&<div id="daily-attendance-details" className="daily-details">
      {slots===0?<div className="daily-no-class"><CalendarCheck size={20}/><div><strong>{reason}</strong><small>There are no attendance slots to calculate today.</small></div></div>:<>
        <div className="daily-fields">
          <label><span>Completed today</span><select aria-label="Completed slots today" value={completed??''} onChange={e=>setCompleted(e.target.value===''?null:Number(e.target.value))}><option value="" disabled>Choose</option>{choices(slots)}</select></label>
          <label><span>Attended so far</span><select aria-label="Attended completed slots today" disabled={completed===null} value={attendedSoFar??''} onChange={e=>setAttended(Number(e.target.value))}><option value="" disabled>Choose</option>{choices(completed??0)}</select></label>
          <label><span>Remaining to miss</span><select aria-label="Remaining slots to miss" disabled={completed===null} value={missed??''} onChange={e=>setAbsent(Number(e.target.value))}><option value="" disabled>Choose</option>{choices(remaining)}</select></label>
        </div>
        {live!==null&&manual!==null&&<button className="daily-text-button" type="button" onClick={()=>setCompleted(null)}>Use live session count</button>}
        <div className="daily-action-row"><span>{completed===null?'Select completed slots.':`${remaining} slots remaining`}</span><HapticButton type="button" className="daily-absent" disabled={completed===null||remaining===0} onClick={()=>setAbsent(remaining)}>Mark rest absent <ArrowRight size={14}/></HapticButton></div>
        <div className="daily-basis"><label>My entered totals <select value={basis} onChange={e=>setBasisOverride(e.target.value as DailyBasis)}><option value="includes-completed">Include today's completed slots</option><option value="before-today">Are before today's sessions</option></select></label></div>
        <div className="daily-results" aria-live="polite"><div><span>Today's attendance</span><strong>{result?pct(result.dailyPercentage):'—'}</strong><small>{result?`${result.daily.attended} / ${slots} slots`:'Complete the choices above'}</small></div><div><span>Total after today</span><strong>{result?pct(result.projectedPercentage):'—'}</strong><small>{result?.projected?`${result.projected.attended} / ${result.projected.assigned} slots`:'Use current slot totals below'}</small></div></div>
        <p className="daily-note"> {live===null?'Set completed slots manually until the timetable is available. ':''}This is a what-if calculation; it does not change your saved attendance. {result&&!result.projected&&totals?'Check the totals date and completed-slot counts.':''}</p>
      </>}
    </div>}
  </div>
}
