'use client';

import {useEffect,useRef} from 'react';

export default function MapCoverage({inView,visible}:{inView:number;visible:boolean}){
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
    <summary onClick={event=>{event.preventDefault();show();}}>{inView.toLocaleString('en-IN')} in view</summary>
    <p className="map-coverage-panel">Office pins in this view. Zoom in to separate groups.</p>
  </details>;
}
