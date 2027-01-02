"use client";
import { HapticButton } from './haptic-button';
import { useEffect, useState, useRef } from 'react';
import { ArrowRight, CalendarDays, ChartNoAxesCombined, ClipboardList, Sparkles } from 'lucide-react';

// Browser vibration is optional; the pressed-state animation is the universal fallback.
export function TouchFeedback() {
  useEffect(()=>{
    function onClick(event:MouseEvent){
      if(!event.isTrusted||event.detail===0||!matchMedia('(pointer: coarse)').matches)return;
      const target=event.target instanceof Element?event.target.closest('button, a.google-button'):null;
      if(!target||target.matches(':disabled, [aria-disabled="true"]')||!navigator.vibrate)return;
      try{navigator.vibrate(9)}catch{/* Unsupported or blocked by the browser. */}
    }
    document.addEventListener('click',onClick,true);
    return()=>document.removeEventListener('click',onClick,true);
  },[]);
  return null;
}

export function WelcomeIntro({name,preferredName,newUser,onFinish,onSkip}:{name:string;preferredName?:string;newUser:boolean;onFinish:()=>void;onSkip:()=>void}) {
  const dialog=useRef<HTMLDivElement>(null),finish=useRef(onFinish),skip=useRef(onSkip);
  finish.current=onFinish;skip.current=onSkip;
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.key==='Escape'){newUser?skip.current():finish.current();return}
      if(e.key==='Tab'){
        const buttons=dialog.current?.querySelectorAll<HTMLButtonElement>('button');
        if(!buttons?.length)return;
        const first=buttons[0],last=buttons[buttons.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
      }
    }
    document.addEventListener('keydown',key);
    return()=>document.removeEventListener('keydown',key);
  },[newUser]);
  const firstName=preferredName||name.trim().split(/\s+/)[0]||'there';
  return <div className="welcome-overlay" role="dialog" aria-modal="true" aria-labelledby="welcome-title" aria-describedby="welcome-description">
    <div className="welcome-card" ref={dialog}>
      <div className="welcome-brand"><span aria-hidden="true" className="welcome-brand-mark"><Sparkles size={15}/></span> slotwise<span>.</span></div>
      <div className="welcome-emblem" aria-hidden="true"><div className="welcome-orbit"/><div className="welcome-orbit orbit-outer"/><span className="welcome-smile">😊</span><Sparkles className="welcome-sparkle" size={24}/><i className="welcome-star"/></div>
      <h2 id="welcome-title">{newUser?'Hi,':'Welcome back,'} <span className="welcome-name">{firstName}!</span></h2>
      <p id="welcome-description">{newUser?'Know where you stand, plan your days off, and see where your attendance is heading — all in one place.':'Pick up your attendance plan where you left off and make your next move with confidence.'}</p>
      {newUser&&<div className="welcome-features"><span><ClipboardList size={17}/> Track slots</span><span><CalendarDays size={17}/> Plan days off</span><span><ChartNoAxesCombined size={17}/> See ahead</span></div>}
      <HapticButton hapticLayout="block" autoFocus type="button" className="welcome-continue" onClick={onFinish}>{newUser?'Start the quick tour':'Open my dashboard'} <ArrowRight size={18}/></HapticButton>
      {newUser&&<HapticButton type="button" className="welcome-skip" onClick={onSkip}>Skip tour</HapticButton>}
    </div>
  </div>
}

export function AnimatedPercentage({value,animate,from}:{value:number;animate:boolean;from:number|null}) {
  const [display,setDisplay]=useState(animate?from??0:value);
  useEffect(()=>{
    if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){setDisplay(value);return}
    let frame=0,start:number|undefined;
    const begin=from??0;
    setDisplay(begin);
    function step(now:number){
      start??=now;const t=Math.min(1,Math.max(0,(now-start-240)/1050));
      setDisplay(t===1?value:begin+(value-begin)*(1-Math.pow(1-t,3)));
      if(t<1)frame=requestAnimationFrame(step);
    }
    frame=requestAnimationFrame(step);
    return()=>cancelAnimationFrame(frame);
  },[value,animate,from]);
  return <><span aria-hidden="true" className="fr-animated-digits">{(animate?display:value).toFixed(2)}<span>%</span></span><span className="interaction-sr-only">{value.toFixed(2)}%</span></>
}
