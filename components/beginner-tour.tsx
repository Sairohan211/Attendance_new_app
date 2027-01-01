"use client";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { TOUR_STEPS, spotlightRect, tourCardPosition, type TourRect } from '../lib/dashboard-tour';

type Props={theme:'light'|'dark';onFinish:()=>void;onStep:(step:string)=>void};
export function BeginnerTour({theme,onFinish,onStep}:Props){
  const [step,setStep]=useState(0);
  const [rect,setRect]=useState<TourRect|null>(null);
  const [viewport,setViewport]=useState({width:0,height:0});
  const [cardSize,setCardSize]=useState({width:340,height:240});
  const dialog=useRef<HTMLDivElement>(null),card=useRef<HTMLDivElement>(null),next=useRef<HTMLButtonElement>(null);
  const callbacks=useRef({onFinish,onStep});callbacks.current={onFinish,onStep};
  const item=TOUR_STEPS[step];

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
    el.scrollIntoView({behavior:reduced?'instant':'smooth',block:'center',inline:'nearest'});
    let frame=0,until=performance.now()+850;
    function measure(){
      if(!el)return;
      const width=document.documentElement.clientWidth,height=window.innerHeight;
      const r=spotlightRect(el.getBoundingClientRect(),width,height);
      setViewport(v=>v.width===width&&v.height===height?v:{width,height});
      setRect(old=>old&&Object.keys(r).every(k=>Math.abs(old[k as keyof TourRect]-r[k as keyof TourRect])<.5)?old:r);
      if(card.current){const c=card.current.getBoundingClientRect();setCardSize(old=>old.width===c.width&&old.height===c.height?old:{width:c.width,height:c.height})}
    }
    function track(){measure();if(performance.now()<until)frame=requestAnimationFrame(track)}
    function change(){measure()}
    track();
    window.addEventListener('resize',change);window.addEventListener('scroll',change,{capture:true,passive:true});
    const observer=new ResizeObserver(change);observer.observe(el);if(card.current)observer.observe(card.current);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('resize',change);window.removeEventListener('scroll',change,true)}
  },[item.id]);
  const width=viewport.width,height=viewport.height;
  const position=rect?tourCardPosition(rect,viewport,cardSize):{top:Math.max(60,(height-cardSize.height)/2),left:Math.max(12,(width-cardSize.width)/2)};
  const r=rect&&rect.right>rect.left&&rect.bottom>rect.top?rect:null;
  return createPortal(<div className="dashboard-tour" data-theme={theme} ref={dialog} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-copy">
    {r?<><div className="tour-shade" style={{inset:`0 0 ${height-r.top}px 0`}}/><div className="tour-shade" style={{top:r.bottom,left:0,right:0,bottom:0}}/><div className="tour-shade" style={{top:r.top,left:0,width:r.left,height:r.bottom-r.top}}/><div className="tour-shade" style={{top:r.top,left:r.right,right:0,height:r.bottom-r.top}}/><div className="tour-focus-ring" style={{top:r.top,left:r.left,width:r.right-r.left,height:r.bottom-r.top}}/></>:<div className="tour-shade" style={{inset:0}}/>}
    <button type="button" className="tour-skip" onClick={onFinish}>Skip tour <X size={16}/></button>
    <div className="tour-card" ref={card} style={position} >
      <div className="tour-card-top"><span className="tour-spark"><Sparkles size={18}/></span><span>Quick start · {step+1} of {TOUR_STEPS.length}</span></div>
      <div key={item.id} className="tour-card-copy"><h2 id="tour-title">{item.title}</h2><p id="tour-copy">{item.description}</p></div>
      <div className="tour-progress" aria-hidden="true">{TOUR_STEPS.map((s,i)=><i key={s.id} data-active={i<=step}/>)}</div>
      <div className="tour-actions"><button type="button" className="tour-back" disabled={step===0} onClick={()=>setStep(s=>s-1)}><ArrowLeft size={16}/> Back</button><button type="button" ref={next} className="tour-next" onClick={()=>step===TOUR_STEPS.length-1?onFinish():setStep(s=>s+1)}>{step===TOUR_STEPS.length-1?<>Done <Check size={17}/></>:<>Next <ArrowRight size={17}/></>}</button></div>
    </div>
  </div>,document.body)
}
