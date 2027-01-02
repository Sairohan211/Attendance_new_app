"use client";
import { useEffect, useState, useRef } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';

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

export function WelcomeIntro({name,onFinish}:{name:string;onFinish:()=>void}) {
  const done=useRef(onFinish);done.current=onFinish;
  useEffect(()=>{
    const timer=window.setTimeout(()=>done.current(),matchMedia('(prefers-reduced-motion: reduce)').matches?1800:3000);
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')done.current()};
    document.addEventListener('keydown',key);
    return()=>{clearTimeout(timer);document.removeEventListener('keydown',key)};
  },[]);
  return <div className="welcome-overlay" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
    <div className="welcome-card">
      <div className="welcome-emblem" aria-hidden="true"><div className="welcome-orbit"/><span><Check size={31} strokeWidth={3}/></span><Sparkles className="welcome-sparkle" size={21}/></div>
      <p className="welcome-kicker">YOU'RE IN</p>
      <h2 id="welcome-title">Hi, {name.trim().split(/\s+/)[0]||'there'}! <span aria-hidden="true">👋</span></h2>
      <p>Your attendance, your game plan.</p>
      <button autoFocus type="button" className="welcome-continue" onClick={onFinish}>Let's go <ArrowRight size={17}/></button>
      <span className="welcome-progress" aria-hidden="true"/>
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
