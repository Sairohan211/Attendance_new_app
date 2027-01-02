"use client";
import { useEffect, useRef } from 'react';

export const DATE_HOVER_DELAY_MS=1000;
/** Schedule one preview per pointer dwell; moving to another date cancels it. */
export function useDateHover() {
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const cancel=()=>{if(timer.current!==null){clearTimeout(timer.current);timer.current=null}};
  const start=(callback:()=>void)=>{cancel();timer.current=setTimeout(()=>{timer.current=null;callback()},DATE_HOVER_DELAY_MS)};
  useEffect(()=>()=>{if(timer.current!==null)clearTimeout(timer.current)},[]);
  return {start,cancel};
}
