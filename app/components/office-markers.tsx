'use client';
import {useEffect,useMemo,useRef,type KeyboardEvent} from 'react';
import {createPortal} from 'react-dom';
import type {Map as GLMap} from 'maplibre-gl';
import {buildOfficeStacks,layoutOfficeMarkers,type OfficeStack} from '@/domain/office-markers';
import type {MapCompany} from '@/domain/startup-map';
import type {ScreenPoint} from '@/domain/map-interaction';
import CompanyMark from './company-mark';

interface Props{
  instance:GLMap;
  companies:MapCompany[];
  excluded:ReadonlySet<string>;
  visible:boolean;
  onActivate:(stack:OfficeStack)=>void;
  onHover:(value:{name:string;label:string;x:number;y:number}|null)=>void;
}

export default function OfficeMarkers({instance,companies,excluded,visible,onActivate,onHover}:Props){
  const stacks=useMemo(()=>buildOfficeStacks(companies.filter(company=>!excluded.has(company.slug))),[companies,excluded]);
  const panel=useRef<HTMLDivElement>(null);
  const positions=useRef<(ScreenPoint|undefined)[]>([]);
  const focused=useRef<string|null>(null);

  useEffect(()=>{
    const root=panel.current;if(!root||!visible)return;
    const buttons=Array.from(root.querySelectorAll<HTMLButtonElement>('.office-coin'));
    let frame=0;
    const render=()=>{
      frame=0;
      const {clientWidth:width,clientHeight:height}=root;
      if(!width||!height)return;
      const points=layoutOfficeMarkers(stacks.map(stack=>instance.project(stack.coordinates)),width,height);
      positions.current=points;
      const current=buttons.findIndex((button,i)=>button.dataset.key===focused.current&&points[i]);
      const tabbable=current>=0?current:points.findIndex(Boolean);
      for(const [i,button] of buttons.entries()){
        const point=points[i];
        button.hidden=!point;
        button.tabIndex=i===tabbable?0:-1;
        if(point)button.style.transform=`translate3d(${point.x.toFixed(1)}px,${point.y.toFixed(1)}px,0) translate(-50%,-50%)`;
      }
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(render);};
    render();
    instance.on('move',schedule);instance.on('resize',schedule);
    return()=>{instance.off('move',schedule);instance.off('resize',schedule);cancelAnimationFrame(frame);};
  },[instance,stacks,visible]);

  function moveFocus(event:KeyboardEvent<HTMLDivElement>){
    const direction=event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:event.key==='ArrowRight'||event.key==='ArrowDown'?1:0;
    if(!direction||!(event.target instanceof HTMLButtonElement))return;
    const buttons=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('.office-coin:not([hidden])'));
    const origin=buttons.indexOf(event.target);
    if(origin<0)return;
    event.preventDefault();
    const next=buttons[(origin+direction+buttons.length)%buttons.length];
    event.target.tabIndex=-1;next.tabIndex=0;next.focus({preventScroll:true});
  }

  return createPortal(<div ref={panel} className="office-coins" role="group" aria-label="Company locations" hidden={!visible} onKeyDown={moveFocus}>
    {stacks.map((stack,index)=>{
      const [lead]=stack.companies,count=stack.companies.length,place=lead.office!;
      const labels=count>1?`${lead.name} and ${count-1} more companies`:lead.name;
      const periphery=stack.companies.some(company=>company.map_display==='periphery_highlight');
      const approximate=stack.companies.every(company=>company.office?.precision==='locality');
      const describe=()=>{
        const point=positions.current[index];
        if(point)onHover({name:labels,label:[periphery?'Edge of city':null,approximate?'Approximate':null,place.place_name].filter(Boolean).join(' · '),...point});
      };
      return <button type="button" className="office-coin" key={stack.key} data-key={stack.key}
        data-company={lead.slug} data-count={count} data-approximate={approximate} data-map-display={periphery?'periphery_highlight':undefined}
        aria-label={(count>1?`Show ${count} companies at ${place.place_name}, led by ${lead.name}`:`Explore ${lead.name}`)+(periphery?' · Edge of city':'')}
        title={labels} style={{zIndex:stacks.length-index}} tabIndex={-1} hidden
        onClick={event=>{event.stopPropagation();onActivate(stack);}} onMouseEnter={describe} onMouseLeave={()=>onHover(null)}
        onFocus={()=>{focused.current=stack.key;describe();}} onBlur={()=>onHover(null)}>
        {count>1&&<span className="office-coin-back" aria-hidden="true"/>}
        <CompanyMark slug={lead.slug} name={lead.name} className="office-coin-face"/>
        {count>1&&<span className="office-coin-count" aria-hidden="true">{count}</span>}
      </button>;
    })}
  </div>,instance.getCanvasContainer());
}
