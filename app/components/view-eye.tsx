'use client';
import {useEffect,useRef} from 'react';
import {AnimatedEye} from './icons';

export default function ViewEye({active=true}:{active?:boolean}){
  const host=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const element=host.current,summary=element?.closest('summary'),lid=element?.querySelector<SVGGElement>('.eye-open');
    if(!element||!summary||!lid||!active)return;
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer:ReturnType<typeof setTimeout>|undefined,running=false,lastHover=-Infinity,disposed=false;
    const pending=new Set<ReturnType<typeof setTimeout>>(),animations=new Set<Animation>();
    const later=(callback:()=>void,delay:number)=>{const id=setTimeout(()=>{pending.delete(id);callback();},delay);pending.add(id);return id;};
    const allowed=()=>!disposed&&!preference.matches&&!document.hidden&&!element.closest('[hidden],[data-drawing-active="true"]');
    const stop=()=>{clearTimeout(timer);pending.forEach(clearTimeout);pending.clear();animations.forEach(animation=>animation.cancel());animations.clear();running=false;delete element.dataset.blinking;};
    const schedule=()=>{clearTimeout(timer);if(!allowed()){if(!disposed&&!document.hidden&&!preference.matches)timer=setTimeout(schedule,5000);return;}timer=setTimeout(()=>{if(allowed())blink(false);else schedule();},9000+Math.random()*15000);};
    const blink=(hover:boolean)=>{
      if(!allowed()||running)return;
      if(hover&&performance.now()-lastHover<3000)return;
      if(hover)lastHover=performance.now();
      clearTimeout(timer);running=true;
      const random=Math.random(),count=hover?(random<.8?2:3):(random<.45?1:random<.87?2:3);
      element.dataset.blinking='true';element.dataset.blinkCount=String(count);
      let elapsed=0;
      for(let i=0;i<count;i++){
        const duration=115+Math.random()*40;
        later(()=>{
          if(!allowed())return;
          const animation=lid.animate([{transform:'scaleY(1)',offset:0},{transform:'scaleY(.06)',offset:.42},{transform:'scaleY(.06)',offset:.52},{transform:'scaleY(1)',offset:1}],{duration,easing:'cubic-bezier(.25,.1,.4,1)'});
          animations.add(animation);animation.finished.then(()=>animations.delete(animation),()=>animations.delete(animation));
        },elapsed);
        elapsed+=duration+100+Math.random()*100;
      }
      later(()=>{running=false;delete element.dataset.blinking;schedule();},elapsed);
    };
    const hover=()=>blink(true),visibility=()=>{stop();schedule();};
    summary.addEventListener('mouseenter',hover);summary.addEventListener('focus',hover);
    document.addEventListener('visibilitychange',visibility);preference.addEventListener('change',visibility);
    if(!preference.matches&&!document.hidden)timer=setTimeout(()=>{if(allowed())blink(false);else schedule();},5000+Math.random()*5000);
    return()=>{disposed=true;stop();summary.removeEventListener('mouseenter',hover);summary.removeEventListener('focus',hover);document.removeEventListener('visibilitychange',visibility);preference.removeEventListener('change',visibility);};
  },[active]);
  return <span className="view-eye" ref={host}><AnimatedEye/></span>;
}
