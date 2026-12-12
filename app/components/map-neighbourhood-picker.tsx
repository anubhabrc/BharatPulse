'use client';

import {useEffect,useId,useRef,useState,type KeyboardEvent} from 'react';
import {Icon} from './icons';

export default function MapNeighbourhoodPicker({areas,value,onChange,active}:{
  areas:readonly string[];
  value:string;
  onChange:(area:string)=>void;
  active:boolean;
}){
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const id=useId();
  const [open,setOpen]=useState(false);
  const expanded=active&&open;

  useEffect(()=>{if(!active)setOpen(false);},[active]);
  useEffect(()=>{
    if(!expanded)return;
    function closeOnOutsideClick(event:PointerEvent){
      if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false);
    }
    document.addEventListener('pointerdown',closeOnOutsideClick,true);
    root.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')?.focus({preventScroll:true});
    return()=>document.removeEventListener('pointerdown',closeOnOutsideClick,true);
  },[expanded]);

  function close(){
    setOpen(false);
    trigger.current?.focus({preventScroll:true});
  }

  function handleKey(event:KeyboardEvent<HTMLDivElement>){
    if(!expanded)return;
    if(event.key==='Escape'){
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    const keys=['ArrowDown','ArrowUp','Home','End'];
    if(!keys.includes(event.key))return;
    const items=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('.map-neighbourhood-options button'));
    const current=items.indexOf(document.activeElement as HTMLButtonElement);
    const next=event.key==='Home'?0:event.key==='End'?items.length-1:
      current<0?(event.key==='ArrowDown'?0:items.length-1):
      (current+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;
    event.preventDefault();
    items[next]?.focus({preventScroll:true});
  }

  return <div ref={root} className="map-neighbourhood-picker" onKeyDown={handleKey} onBlur={event=>{
    if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);
  }}>
    <button ref={trigger} type="button" className="map-neighbourhood-trigger"
      aria-label={value?`Bengaluru neighbourhoods: ${value}`:'Bengaluru neighbourhoods'}
      aria-expanded={expanded} aria-controls={id} onClick={()=>setOpen(!open)}>
      <Icon name="pin" size={15}/><span>{value||'Neighbourhoods'}</span><Icon name="chevron" size={15}/>
    </button>
    <div id={id} className="map-neighbourhood-options" role="group" aria-label="Bengaluru neighbourhoods" hidden={!expanded}>
      {['',...areas].map(area=><button key={area} type="button" aria-current={area===value?'true':undefined} onClick={()=>{
        close();
        onChange(area);
      }}>
        <span>{area||'All Bengaluru'}</span>{area===value&&<Icon name="check" size={15}/>}
      </button>)}
    </div>
  </div>;
}
