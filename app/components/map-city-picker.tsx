'use client';

import {useEffect,useId,useMemo,useRef,useState,type KeyboardEvent} from 'react';
import Link from 'next/link';
import {Icon} from './icons';
import type {Metro} from '@/domain/metros';
import {searchPlaces,type PlaceChoice as Choice,type PickerMetro,type DirectoryCity} from '@/domain/place-search';
export type {PickerMetro,DirectoryCity};

export default function MapCityPicker({metros,cities,current,onChoose,active}:{
  metros:readonly PickerMetro[];
  cities:readonly DirectoryCity[];
  current:Metro;
  onChoose:(metroId:string,area?:string)=>void;
  active:boolean;
}){
  const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),input=useRef<HTMLInputElement>(null);
  const id=useId();
  const [open,setOpen]=useState(false),[query,setQuery]=useState('');
  const expanded=active&&open;
  const choices=useMemo(()=>searchPlaces(query,metros,cities),[query,metros,cities]);
  useEffect(()=>{if(!active)setOpen(false);},[active]);
  useEffect(()=>{
    if(!expanded){setQuery('');return;}
    function closeOnOutsideClick(event:PointerEvent){if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false);}
    document.addEventListener('pointerdown',closeOnOutsideClick,true);
    input.current?.focus({preventScroll:true});
    return()=>document.removeEventListener('pointerdown',closeOnOutsideClick,true);
  },[expanded]);
  function close(){setOpen(false);trigger.current?.focus({preventScroll:true});}
  function choose(choice:Choice){
    if(choice.kind==='directory')return;
    close();
    onChoose(choice.metro.id,choice.kind==='area'?choice.area:undefined);
  }
  function handleKey(event:KeyboardEvent<HTMLDivElement>){
    if(!expanded)return;
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return;}
    const items=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('.map-city-options :is(button,a)'));
    if(event.key==='Enter'&&document.activeElement===input.current&&items[0]){event.preventDefault();items[0].click();return;}
    if(!['ArrowDown','ArrowUp'].includes(event.key))return;
    const index=items.indexOf(document.activeElement as HTMLElement);
    const next=index<0?(event.key==='ArrowDown'?0:items.length-1):index+(event.key==='ArrowDown'?1:-1);
    event.preventDefault();
    if(next<0||next>=items.length){input.current?.focus({preventScroll:true});return;}
    items[next]?.focus({preventScroll:true});
  }
  const onMap=choices.filter(c=>c.kind!=='directory'),directoryOnly=choices.filter(c=>c.kind==='directory');
  return <div ref={root} className="map-city-picker" onKeyDown={handleKey} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}}>
    <button ref={trigger} type="button" className="map-city-trigger" aria-label={`City: ${current.name}. Change city`} aria-expanded={expanded} aria-controls={id} onClick={()=>setOpen(!open)}>
      <Icon name="globe" size={15}/><span>{current.name}</span><Icon name="chevron" size={15}/>
    </button>
    <div id={id} className="map-city-options" role="dialog" aria-label="Choose a city" hidden={!expanded}>
      <label className="map-city-search"><Icon name="search" size={14}/><input ref={input} type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search a city or area" aria-label="Search a city or area" autoComplete="off"/></label>
      {onMap.length>0&&<div role="group" aria-label="On the map">
        {query&&<p className="map-city-group">On the map</p>}
        {onMap.map(choice=>choice.kind==='metro'?
          <button key={choice.key} type="button" aria-current={choice.metro.id===current.id?'true':undefined} onClick={()=>choose(choice)}>
            <span className="map-city-name"><strong>{choice.metro.name}</strong><small>{choice.metro.covers}</small></span>
            <span className="map-city-count">{choice.offices.toLocaleString('en-IN')}<small>pins</small></span>
            {choice.metro.id===current.id&&<Icon name="check" size={15}/>}
          </button>:
          choice.kind==='area'?<button key={choice.key} type="button" onClick={()=>choose(choice)}>
            <span className="map-city-name"><strong>{choice.area}{choice.matched?<em> · {choice.matched}</em>:null}</strong><small>{choice.metro.name}{choice.edge?' · edge of the metro':''}</small></span>
            <Icon name="pin" size={15}/>
          </button>:null)}
      </div>}
      {directoryOnly.length>0&&<div role="group" aria-label="In the directory only">
        <p className="map-city-group">Not on the map yet</p>
        {directoryOnly.map(choice=>choice.kind==='directory'&&<Link key={choice.key} prefetch={false} href={`/directory?city=${encodeURIComponent(choice.city)}`} onClick={()=>setOpen(false)}>
          <span className="map-city-name"><strong>{choice.city}</strong><small>{choice.count.toLocaleString('en-IN')} {choice.count===1?'company':'companies'} in the directory</small></span>
          <Icon name="external" size={14}/>
        </Link>)}
      </div>}
      {!choices.length&&<p className="map-city-empty">No city or area matches “{query}”. The map covers Bengaluru, Delhi NCR and Mumbai for now.</p>}
    </div>
  </div>;
}
