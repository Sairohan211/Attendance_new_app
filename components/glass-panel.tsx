"use client";
import type { ReactNode, PointerEvent } from 'react';
/** A non-intercepting light reflection and gentle perspective motion, no animation library. */
export function GlassPanel({children,className='',tilt=false,label}:{children:ReactNode;className?:string;tilt?:boolean;label?:string}) {
  function move(e:PointerEvent<HTMLElement>){
    if(e.pointerType!=='mouse'&&e.pointerType!=='pen')return;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const el=e.currentTarget,rect=el.getBoundingClientRect();
    const x=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)),y=Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height));
    el.style.setProperty('--spot-x',`${x*100}%`);el.style.setProperty('--spot-y',`${y*100}%`);
    if(tilt){el.style.setProperty('--tilt-x',`${(0.5-y)*3}deg`);el.style.setProperty('--tilt-y',`${(x-0.5)*4}deg`)}
  }
  function reset(e:PointerEvent<HTMLElement>){e.currentTarget.style.setProperty('--tilt-x','0deg');e.currentTarget.style.setProperty('--tilt-y','0deg');}
  return <section aria-label={label} className={`glass-panel ${tilt?'glass-tilt':''} ${className}`} onPointerMove={move} onPointerLeave={reset}>{children}</section>
}
