'use client';

import {useEffect,useRef} from 'react';

const n=(value:number)=>value.toLocaleString('en-IN');

export default function MapCoverage({inView,visible,area,metro,metroPins,indiaPins}:{inView:number;visible:boolean;area?:string;metro:string;metroPins:number;indiaPins:number}){
  const root=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    function closeOnOutsideClick(event:PointerEvent){
      if(root.current&&event.target instanceof Node&&!root.current.contains(event.target))root.current.open=false;
    }
    document.addEventListener('pointerdown',closeOnOutsideClick);
    return()=>document.removeEventListener('pointerdown',closeOnOutsideClick);
  },[]);
  useEffect(()=>{if(!visible&&root.current)root.current.open=false;},[visible]);

  function show(){
    if(root.current)root.current.open=true;
  }

  return <details ref={root} className="atlas-status map-coverage"
    onMouseEnter={show} onMouseLeave={()=>{if(root.current)root.current.open=false;}}
    onFocus={show} onBlur={()=>{if(root.current)root.current.open=false;}}
    onKeyDown={event=>{
      if(event.key==='Escape'&&root.current?.open){
        event.stopPropagation();
        root.current.open=false;
      }
    }}>
    <summary onClick={event=>{event.preventDefault();show();}}><strong>{n(inView)}</strong> in view</summary>
    <div className="map-coverage-panel">
      <dl className="map-coverage-metrics">
        {area&&<div><dt>{area}</dt><dd>{n(inView)}</dd></div>}
        <div><dt>{metro}</dt><dd>{n(metroPins)}</dd></div>
        <div><dt>All India</dt><dd>{n(indiaPins)}</dd></div>
      </dl>
      <ul className="map-pin-legend" aria-label="Pin key">
        <li><i className="pin-swatch" aria-hidden="true"/>Building or campus</li>
        <li><i className="pin-swatch is-approximate" aria-hidden="true"/>Locality only (approximate)</li>
        <li><i className="pin-swatch is-stack" aria-hidden="true"/>Several companies</li>
        <li><i className="pin-swatch is-periphery" aria-hidden="true"/>Edge of city</li>
      </ul>
    </div>
  </details>;
}
