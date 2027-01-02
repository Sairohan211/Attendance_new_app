"use client";
import { forwardRef, useRef, useSyncExternalStore, type ButtonHTMLAttributes } from 'react';

const subscribe=()=>()=>{};
function iOSNativeTap(){
  if(typeof navigator==='undefined')return false;
  // iPadOS may send a desktop Mac user agent. Preserve non-touch Macs.
  const appleTouch=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  return appleTouch&&navigator.maxTouchPoints>0;
}
type Props=ButtonHTMLAttributes<HTMLButtonElement>&{hapticLayout?:'inline'|'block'|'grid'};
/**
 * iOS 18+ WebKit has native switch tap feedback, not a general vibration API.
 * On touch Apple devices, the real tapped input sits directly over the
 * existing accessible button. Its change forwards ONE activation to the
 * real button. No scripted switch clicks, timers, or audio are used.
 * Keyboard/VoiceOver still use the normal button; its semantics remain intact.
 */
export const HapticButton=forwardRef<HTMLButtonElement,Props>(function HapticButton({hapticLayout='inline',children,...props},forwardedRef){
  const native=useSyncExternalStore(subscribe,iOSNativeTap,()=>false);
  const button=useRef<HTMLButtonElement|null>(null);
  const disabled=!!props.disabled||props['aria-disabled']===true||props['aria-disabled']==='true';
  function setButton(el:HTMLButtonElement|null){
    button.current=el;
    if(typeof forwardedRef==='function')forwardedRef(el);else if(forwardedRef)forwardedRef.current=el;
  }
  return <span className="haptic-wrap" data-native={native} data-haptic-layout={hapticLayout}>
    <button type="button" {...props} ref={setButton}>{children}</button>
    {native&&!disabled&&<input type="checkbox" ref={el=>{if(el)el.setAttribute('switch','')}} className="haptic-native-switch" tabIndex={-1} aria-hidden="true" autoComplete="off"
      onClick={e=>e.stopPropagation()} onChange={e=>{
        e.stopPropagation();
        e.currentTarget.blur();
        const b=button.current;
        if(b&&!b.disabled&&b.getAttribute('aria-disabled')!=='true')b.click();
      }}/>}
  </span>
});
