'use client';
import {useEffect,useRef} from 'react';
import Link from 'next/link';

/** Keep the compact counts visible; explain their different scopes on demand. */
export default function MapCoverage({inView,offices,approximate,records,visible,onFit,directoryHref}:{inView:number;offices:number;approximate:number;records:number;visible:boolean;onFit:()=>void;directoryHref:string}){
  const root=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    const outside=(event:PointerEvent)=>{if(root.current&&event.target instanceof Node&&!root.current.contains(event.target))root.current.open=false;};
    document.addEventListener('pointerdown',outside);
    return()=>document.removeEventListener('pointerdown',outside);
  },[]);
  useEffect(()=>{if(!visible&&root.current)root.current.open=false;},[visible]);
  const open=()=>{if(root.current)root.current.open=true;};
  const leave=()=>{if(root.current&&!root.current.contains(document.activeElement))root.current.open=false;};
  const number=(value:number)=>value.toLocaleString('en-IN');
  return <details ref={root} className="atlas-status map-coverage" onMouseEnter={open} onMouseLeave={leave} onFocus={open} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))event.currentTarget.open=false;}} onKeyDown={event=>{if(event.key==='Escape'&&root.current){event.stopPropagation();root.current.querySelector('summary')?.focus();root.current.open=false;}}}>
    <summary aria-label={`${number(inView)} offices in view, ${number(records)} records. About map coverage`} onClick={event=>{event.preventDefault();open();}}><span>{number(inView)} in view</span><span className="footer-count-divider" aria-hidden="true"> · </span><span>{number(records)} {records===1?'record':'records'}</span></summary>
    <div className="map-coverage-panel"><strong>What’s on the map?</strong><p><b>{number(offices)} sourced {offices===1?'office':'offices'}</b> {offices===1?'matches':'match'} your filters; {number(inView)} {inView===1?'is':'are'} inside this view. Numbered circles group nearby offices. Click a circle or zoom in to reveal the companies.</p>{approximate>0&&<p>{number(approximate)} approximate {approximate===1?'pin marks':'pins mark'} a locality. Use Map location precision in Filters to hide them.</p>}<p>{number(Math.max(0,records-offices))} {records-offices===1?'record has':'records have'} no accepted office point yet. They’re searchable in the Directory; city labels alone don’t establish an office.</p><div><button onClick={()=>{if(root.current)root.current.open=false;onFit();}}>Fit offices</button><Link href={directoryHref}>Open Directory</Link></div></div>
  </details>;
}
