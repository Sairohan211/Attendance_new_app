"use client";
import { useEffect, useRef, type ReactNode, type PointerEvent } from 'react';

/** A small, diffused reflection that eases behind the pointer instead of flashing across the card. */
export function GlassPanel({children,className='',tilt=false,label}:{children:ReactNode;className?:string;tilt?:boolean;label?:string}) {
  const current=useRef({x:0.5,y:0.5}),target=useRef({x:0.5,y:0.5}),frame=useRef(0),inside=useRef(false);
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
  function move(e:PointerEvent<HTMLElement>){
    if((e.pointerType!=='mouse'&&e.pointerType!=='pen')||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const el=e.currentTarget,rect=el.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    target.current={x:Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height))};
    if(!inside.current){current.current={...target.current};inside.current=true;el.dataset.reflect='true'}
    if(frame.current)return;
    function tick(){
      const c=current.current,t=target.current;
      c.x+=(t.x-c.x)*.21;c.y+=(t.y-c.y)*.21;
      el.style.setProperty('--spot-x',`${c.x*100}%`);el.style.setProperty('--spot-y',`${c.y*100}%`);
      if(tilt){el.style.setProperty('--tilt-x',`${(.5-c.y)*2}deg`);el.style.setProperty('--tilt-y',`${(c.x-.5)*2.8}deg`)}
      if(Math.abs(c.x-t.x)+Math.abs(c.y-t.y)>.001)frame.current=requestAnimationFrame(tick);else frame.current=0;
    }
    frame.current=requestAnimationFrame(tick);
  }
  function reset(e:PointerEvent<HTMLElement>){inside.current=false;cancelAnimationFrame(frame.current);frame.current=0;delete e.currentTarget.dataset.reflect;e.currentTarget.style.setProperty('--tilt-x','0deg');e.currentTarget.style.setProperty('--tilt-y','0deg')}
  return <section aria-label={label} className={`glass-panel ${tilt?'glass-tilt':''} ${className}`} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}>{children}</section>
}
