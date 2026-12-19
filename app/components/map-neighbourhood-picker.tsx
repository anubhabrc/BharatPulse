'use client';

import {Fragment,useEffect,useId,useRef,useState,type KeyboardEvent} from 'react';
import {Icon} from './icons';

import type {MetroArea} from '@/domain/metros';

// Areas of the selected metro: member cities first, then business districts or neighbourhoods (#108).
export default function MapNeighbourhoodPicker({metro,areas,value,onChange,active}:{
  metro:string;
  areas:readonly MetroArea[];
  value:string;
  onChange:(area:string)=>void;
  active:boolean;
}){
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const id=useId();
  const [open,setOpen]=useState(false);
  const expanded=active&&open;
  const hasCities=areas.some(area=>area.kind==='city');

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
      aria-label={value?`${metro} areas: ${value}`:`${metro} areas`}
      aria-expanded={expanded} aria-controls={id} onClick={()=>setOpen(!open)}>
      <Icon name="pin" size={15}/><span>{value||(hasCities?'Areas':'Neighbourhoods')}</span><Icon name="chevron" size={15}/>
    </button>
    <div id={id} className="map-neighbourhood-options" role="group" aria-label={`${metro} areas`} hidden={!expanded}>
      {[undefined,...areas].map((area,index)=><Fragment key={area?.name??''}>
        {hasCities&&area&&(index===1||areas[index-2]?.kind!==area.kind)&&<p className="map-area-group">{area.kind==='city'?'Cities':'Business districts'}</p>}
        <button type="button" aria-current={(area?.name??'')===value?'true':undefined} onClick={()=>{
          close();
          onChange(area?.name??'');
        }}>
          <span>{area?area.name:`All ${metro}`}{area?.edge&&<small> · edge</small>}</span>{(area?.name??'')===value&&<Icon name="check" size={15}/>}
        </button>
      </Fragment>)}
    </div>
  </div>;
}
