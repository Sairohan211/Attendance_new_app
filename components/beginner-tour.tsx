"use client";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, CalendarDays, CalendarMinus, Cloud, Flag, Gauge, ListChecks, TrendingUp, X } from 'lucide-react';
import { TOUR_STEPS, canScrollTourContent, compactTour, compactTourMaxHeight, mobileTourFocus, spotlightRect, tourCardPosition, type TourRect } from '../lib/dashboard-tour';
import { TourVisual } from './tour-visuals';
import { HapticButton } from './haptic-button';

const STEP_ICONS={totals:ListChecks,current:Gauge,leaves:CalendarMinus,end:Flag,prediction:TrendingUp,save:Cloud,calendar:CalendarDays};
type Viewport={width:number;height:number;left:number;top:number};
function readViewport():Viewport{
  const vv=window.visualViewport;
  return {width:Math.floor(vv?.width??document.documentElement.clientWidth),height:Math.floor(vv?.height??window.innerHeight),left:vv?.offsetLeft??0,top:vv?.offsetTop??0};
}
const sameViewport=(a:Viewport,b:Viewport)=>a.width===b.width&&a.height===b.height&&Math.abs(a.left-b.left)<.5&&Math.abs(a.top-b.top)<.5;
const sameRect=(a:TourRect|null,b:TourRect)=>a&&Object.keys(b).every(k=>Math.abs(a[k as keyof TourRect]-b[k as keyof TourRect])<.5);
function localRect(rect:DOMRect,origin:DOMRect):TourRect{
  return {left:rect.left-origin.left,right:rect.right-origin.left,top:rect.top-origin.top,bottom:rect.bottom-origin.top};
}

type Props={theme:'light'|'dark';onFinish:()=>void;onStep:(step:string)=>void;restoreScroll?:boolean};
export function BeginnerTour({theme,onFinish,onStep,restoreScroll=false}:Props){
  const [step,setStep]=useState(0),[rect,setRect]=useState<TourRect|null>(null);
  const [viewport,setViewport]=useState(readViewport);
  const [cardSize,setCardSize]=useState({width:370,height:350});
  const dialog=useRef<HTMLDivElement>(null),card=useRef<HTMLDivElement>(null),next=useRef<HTMLButtonElement>(null);
  const scene=useRef<HTMLElement|null>(null);
  const callbacks=useRef({onFinish,onStep});callbacks.current={onFinish,onStep};
  const item=TOUR_STEPS[step],StepIcon=STEP_ICONS[item.id];

  // Mobile Safari can scroll the root document even with a fixed backdrop.
  // Freeze it completely and use a separate, programmatically positioned
  // dashboard scroll box. Nothing in that box receives touch/scroll input.
  useLayoutEffect(()=>{
    const root=document.querySelector<HTMLElement>('.forecast-shell');
    if(!root)return;
    const startingScroll=window.scrollY,startingX=window.scrollX;
    scene.current=root;
    document.documentElement.classList.add('slotwise-tour-locked');
    root.setAttribute('data-tour-scroll','true');
    const applyViewport=()=>{
      const v=readViewport();
      for(const [key,value] of Object.entries({vh:v.height,vw:v.width,top:v.top,left:v.left}))root.style.setProperty('--tour-'+key,value+'px');
    };
    applyViewport();
    root.scrollTop=startingScroll;
    // Non-passive handlers also cover old iOS rubber-band and scroll chaining.
    let lastY=0;
    function touchStart(e:TouchEvent){lastY=e.touches[0]?.clientY??0}
    function touchMove(e:TouchEvent){
      const y=e.touches[0]?.clientY??lastY,delta=lastY-y;lastY=y;
      const element=e.target instanceof Element?e.target:null;
      const copy=element?.closest<HTMLElement>('.tour-card-copy');
      const fullCard=element?.closest<HTMLElement>('.tour-card[data-scrollable="true"]');
      const canMove=[copy,fullCard].some(scroller=>scroller&&dialog.current?.contains(scroller)&&canScrollTourContent(scroller.scrollTop,scroller.clientHeight,scroller.scrollHeight,delta));
      if(!canMove&&e.cancelable)e.preventDefault();
    }
    function wheel(e:WheelEvent){
      const element=e.target instanceof Element?e.target:null;
      if(!element?.closest('.tour-card')&&e.cancelable)e.preventDefault();
    }
    document.addEventListener('touchstart',touchStart,{capture:true,passive:true});
    document.addEventListener('touchmove',touchMove,{capture:true,passive:false});
    document.addEventListener('wheel',wheel,{capture:true,passive:false});
    window.addEventListener('resize',applyViewport);
    window.visualViewport?.addEventListener('resize',applyViewport);
    window.visualViewport?.addEventListener('scroll',applyViewport);
    return()=>{
      document.removeEventListener('touchstart',touchStart,true);document.removeEventListener('touchmove',touchMove,true);document.removeEventListener('wheel',wheel,true);
      window.removeEventListener('resize',applyViewport);window.visualViewport?.removeEventListener('resize',applyViewport);window.visualViewport?.removeEventListener('scroll',applyViewport);
      root.removeAttribute('data-tour-scroll');
      for(const key of ['vh','vw','top','left'])root.style.removeProperty('--tour-'+key);
      scene.current=null;
      document.documentElement.classList.remove('slotwise-tour-locked');
      // Read before restoring scroll to ensure the normal page layout is back.
      void root.offsetHeight;
      window.scrollTo({left:startingX,top:restoreScroll?startingScroll:0,behavior:'instant'});
    }
  },[restoreScroll]);

  useEffect(()=>{
    const previous=document.activeElement as HTMLElement|null;
    next.current?.focus({preventScroll:true});
    function key(e:KeyboardEvent){
      if(e.key==='Escape'){e.preventDefault();callbacks.current.onFinish()}
      if(e.key==='Tab'){
        const buttons=Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[]);
        if(!buttons.length)return;
        if(!dialog.current?.contains(document.activeElement)){e.preventDefault();buttons[0]?.focus({preventScroll:true})}
        else if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1)?.focus({preventScroll:true})}
        else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0].focus({preventScroll:true})}
      }
    }
    document.addEventListener('keydown',key);
    return()=>{document.removeEventListener('keydown',key);if(previous&&document.contains(previous))previous.focus({preventScroll:true})}
  },[]);

  useLayoutEffect(()=>{
    callbacks.current.onStep(item.id);
    let frame=0,until=performance.now()+500;
    let lastDockTop=-1,lastViewport:Viewport|null=null,lastOrigin:{left:number;top:number}|null=null;
    const el=document.querySelector<HTMLElement>(`[data-tour="${item.id}"]`);
    function measure(force=false){
      const shell=scene.current,overlay=dialog.current,dock=card.current;
      if(!el||!shell||!overlay||!dock){setRect(null);return}
      const v=readViewport(),compact=compactTour(v);
      // Use the measured overlay origin instead of mixing layout-viewport and
      // visual-viewport coordinates; iOS's browser bars can change the offsets.
      const origin=overlay.getBoundingClientRect();
      const dockTop=compact?dock.offsetTop:v.height;
      const changed=!lastViewport||!sameViewport(v,lastViewport)||Math.abs(dockTop-lastDockTop)>2||!lastOrigin||Math.abs(origin.left-lastOrigin.left)>1||Math.abs(origin.top-lastOrigin.top)>1;
      let target=localRect(el.getBoundingClientRect(),origin);
      if(force||changed){
        const delta=compact?mobileTourFocus(target,dockTop).scrollBy:
          (target.top+target.bottom-v.height)/2;
        if(Math.abs(delta)>1)shell.scrollTop=Math.max(0,shell.scrollTop+delta);
        target=localRect(el.getBoundingClientRect(),origin);
      }
      lastViewport=v;lastDockTop=dockTop;lastOrigin={left:origin.left,top:origin.top};
      const visibleHeight=compact?mobileTourFocus(target,dockTop).spotlightHeight:v.height;
      const r=spotlightRect(target,v.width,visibleHeight,compact?5:9);
      setViewport(old=>sameViewport(old,v)?old:v);
      setRect(old=>sameRect(old,r)?old:r);
      const width=dock.offsetWidth,height=dock.offsetHeight;
      setCardSize(old=>old.width===width&&old.height===height?old:{width,height});
    }
    measure(true);
    function track(){measure();if(performance.now()<until)frame=requestAnimationFrame(track)}
    function change(){measure()}
    frame=requestAnimationFrame(track);
    window.addEventListener('resize',change);window.visualViewport?.addEventListener('resize',change);window.visualViewport?.addEventListener('scroll',change);
    const observer=new ResizeObserver(change);if(el)observer.observe(el);if(card.current)observer.observe(card.current);if(dialog.current)observer.observe(dialog.current);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('resize',change);window.visualViewport?.removeEventListener('resize',change);window.visualViewport?.removeEventListener('scroll',change)}
  },[item.id]);

  const width=viewport.width,height=viewport.height,compact=compactTour(viewport);
  const position=rect?tourCardPosition(rect,viewport,cardSize):{top:Math.max(60,(height-cardSize.height)/2),left:Math.max(12,(width-cardSize.width)/2)};
  const r=rect&&rect.right>rect.left&&rect.bottom>rect.top?rect:null;
  return createPortal(<div className="dashboard-tour" data-theme={theme} data-accent={item.accent} data-layout={compact?"compact":"desktop"} style={{height,width,left:viewport.left,top:viewport.top,right:'auto',bottom:'auto'}} ref={dialog} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-copy">
    {r?<><div className="tour-shade" style={{inset:`0 0 ${height-r.top}px 0`}}/><div className="tour-shade" style={{top:r.bottom,left:0,right:0,bottom:0}}/><div className="tour-shade" style={{top:r.top,left:0,width:r.left,height:r.bottom-r.top}}/><div className="tour-shade" style={{top:r.top,left:r.right,right:0,height:r.bottom-r.top}}/><div className="tour-focus-ring" style={{top:r.top,left:r.left,width:r.right-r.left,height:r.bottom-r.top}}/></>:<div className="tour-shade" style={{inset:0}}/>}
    {!compact&&<button type="button" className="tour-skip" onClick={onFinish}>Skip tour <X size={16}/></button>}
    <div className="tour-card" ref={card} data-scrollable={!compact} style={compact?{maxHeight:compactTourMaxHeight(viewport)}:position}>
      <div className="tour-card-top"><span className="tour-spark" key={item.id}><StepIcon size={21}/></span><div><span>Quick start</span><strong>{step+1} of {TOUR_STEPS.length}</strong></div><div className="tour-progress" aria-label={`Step ${step+1} of ${TOUR_STEPS.length}`}>{TOUR_STEPS.map((s,i)=><i key={s.id} data-active={i<=step} data-current={i===step}/>)}</div>{compact&&<HapticButton className="tour-skip-inline" onClick={onFinish} aria-label="Skip tour">Skip <X size={14}/></HapticButton>}</div>
      <div key={item.id} className="tour-card-copy"><div aria-live="polite" aria-atomic="true"><h2 id="tour-title">{item.title}</h2><p id="tour-copy">{item.description}</p></div><TourVisual id={item.id}/></div>
      <div className="tour-actions"><HapticButton className="tour-back" disabled={step===0} onClick={()=>setStep(s=>s-1)}><ArrowLeft size={16}/> Back</HapticButton><HapticButton ref={next} className="tour-next" onClick={()=>step===TOUR_STEPS.length-1?onFinish():setStep(s=>s+1)}>{step===TOUR_STEPS.length-1?<>Done <Check size={17}/></>:<>Next <ArrowRight size={17}/></>}</HapticButton></div>
    </div>
  </div>,document.body)
}
