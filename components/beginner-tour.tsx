"use client";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, CalendarDays, CalendarMinus, Cloud, Flag, Gauge, ListChecks, TrendingUp, X } from 'lucide-react';
import { TOUR_STEPS, compactTour, compactTourMaxHeight, mobileTourFocus, spotlightRect, tourCardPosition, type TourRect } from '../lib/dashboard-tour';
import { TourVisual } from './tour-visuals';

const STEP_ICONS={totals:ListChecks,current:Gauge,leaves:CalendarMinus,end:Flag,prediction:TrendingUp,save:Cloud,calendar:CalendarDays};

function readViewport(){return {width:document.documentElement.clientWidth,height:Math.floor(Math.min(window.innerHeight,window.visualViewport?.height??window.innerHeight))}}

type Props={theme:'light'|'dark';onFinish:()=>void;onStep:(step:string)=>void};
export function BeginnerTour({theme,onFinish,onStep}:Props){
  const [step,setStep]=useState(0);
  const [rect,setRect]=useState<TourRect|null>(null);
  const [viewport,setViewport]=useState(readViewport);
  const [cardSize,setCardSize]=useState({width:370,height:350});
  const dialog=useRef<HTMLDivElement>(null),card=useRef<HTMLDivElement>(null),next=useRef<HTMLButtonElement>(null);
  const callbacks=useRef({onFinish,onStep});callbacks.current={onFinish,onStep};
  const item=TOUR_STEPS[step],StepIcon=STEP_ICONS[item.id];

  useEffect(()=>{
    const previous=document.activeElement as HTMLElement|null;
    next.current?.focus({preventScroll:true});
    function key(e:KeyboardEvent){
      if(e.key==='Escape'){e.preventDefault();callbacks.current.onFinish()}
      if(e.key==='Tab'){
        const buttons=Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[]);
        if(!buttons.length)return;
        if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1)?.focus()}
        else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0].focus()}
      }
    }
    document.addEventListener('keydown',key);
    return()=>{document.removeEventListener('keydown',key);if(previous&&document.contains(previous))previous.focus({preventScroll:true})}
  },[]);
  useLayoutEffect(()=>{
    const el=document.querySelector<HTMLElement>(`[data-tour="${item.id}"]`);
    if(!el){setRect(null);return}
    callbacks.current.onStep(item.id);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame=0,until=performance.now()+850;
    let lastCardTop=-1,lastWidth=-1,lastHeight=-1;
    function measure(align=false){
      if(!el)return;
      const v=readViewport(),{width,height}=v,compact=compactTour(v);
      const dock=card.current;
      const dockTop=dock?.offsetTop??Math.round(height*.52);
      const dockChanged=Math.abs(lastCardTop-dockTop)>2||lastWidth!==width||lastHeight!==height;
      let target=el.getBoundingClientRect();
      if(compact&&(align||dockChanged||target.bottom>dockTop-8||target.top<0)){
        // Do not center in the whole screen: the bottom dock occupies it.
        // Instant repositioning avoids briefly showing a target behind the dock.
        const offset=mobileTourFocus(target,dockTop).scrollBy;
        if(Math.abs(offset)>1)window.scrollBy({top:offset,behavior:'instant'});
        target=el.getBoundingClientRect();
      }
      lastCardTop=dockTop;lastWidth=width;lastHeight=height;
      const visibleHeight=compact?mobileTourFocus(target,dockTop).spotlightHeight:height;
      const r=spotlightRect(target,width,visibleHeight,compact?5:9);
      setViewport(old=>old.width===width&&old.height===height?old:v);
      setRect(old=>old&&Object.keys(r).every(k=>Math.abs(old[k as keyof TourRect]-r[k as keyof TourRect])<.5)?old:r);
      if(dock){const width=dock.offsetWidth,height=dock.offsetHeight;setCardSize(old=>old.width===width&&old.height===height?old:{width,height})}
    }
    if(!compactTour(readViewport()))el.scrollIntoView({behavior:reduced?'instant':'smooth',block:'center',inline:'nearest'});
    measure(true);
    function track(){measure();if(performance.now()<until)frame=requestAnimationFrame(track)}
    function change(){measure()}
    frame=requestAnimationFrame(track);
    window.addEventListener('resize',change);window.addEventListener('scroll',change,{capture:true,passive:true});
    window.visualViewport?.addEventListener('resize',change);
    const observer=new ResizeObserver(change);observer.observe(el);if(card.current)observer.observe(card.current);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('resize',change);window.removeEventListener('scroll',change,true);window.visualViewport?.removeEventListener('resize',change)}
  },[item.id]);
  const width=viewport.width,height=viewport.height,compact=compactTour(viewport);
  const position=rect?tourCardPosition(rect,viewport,cardSize):{top:Math.max(60,(height-cardSize.height)/2),left:Math.max(12,(width-cardSize.width)/2)};
  const r=rect&&rect.right>rect.left&&rect.bottom>rect.top?rect:null;
  return createPortal(<div className="dashboard-tour" data-theme={theme} data-accent={item.accent} data-layout={compact?"compact":"desktop"} style={compact?{height}:undefined} ref={dialog} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-copy">
    {r?<><div className="tour-shade" style={{inset:`0 0 ${height-r.top}px 0`}}/><div className="tour-shade" style={{top:r.bottom,left:0,right:0,bottom:0}}/><div className="tour-shade" style={{top:r.top,left:0,width:r.left,height:r.bottom-r.top}}/><div className="tour-shade" style={{top:r.top,left:r.right,right:0,height:r.bottom-r.top}}/><div className="tour-focus-ring" style={{top:r.top,left:r.left,width:r.right-r.left,height:r.bottom-r.top}}/></>:<div className="tour-shade" style={{inset:0}}/>}
    {!compact&&<button type="button" className="tour-skip" onClick={onFinish}>Skip tour <X size={16}/></button>}
    <div className="tour-card" ref={card} style={compact?{maxHeight:compactTourMaxHeight(viewport)}:position} >
      <div className="tour-card-top"><span className="tour-spark" key={item.id}><StepIcon size={21}/></span><div><span>Quick start</span><strong>{step+1} of {TOUR_STEPS.length}</strong></div><div className="tour-progress" aria-label={`Step ${step+1} of ${TOUR_STEPS.length}`}>{TOUR_STEPS.map((s,i)=><i key={s.id} data-active={i<=step} data-current={i===step}/>)}</div>{compact&&<button type="button" className="tour-skip-inline" onClick={onFinish} aria-label="Skip tour">Skip <X size={14}/></button>}</div>
      <div key={item.id} className="tour-card-copy"><div aria-live="polite" aria-atomic="true"><h2 id="tour-title">{item.title}</h2><p id="tour-copy">{item.description}</p></div><TourVisual id={item.id}/></div>
      <div className="tour-actions"><button type="button" className="tour-back" disabled={step===0} onClick={()=>setStep(s=>s-1)}><ArrowLeft size={16}/> Back</button><button type="button" ref={next} className="tour-next" onClick={()=>step===TOUR_STEPS.length-1?onFinish():setStep(s=>s+1)}>{step===TOUR_STEPS.length-1?<>Done <Check size={17}/></>:<>Next <ArrowRight size={17}/></>}</button></div>
    </div>
  </div>,document.body)
}
