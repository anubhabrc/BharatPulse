import type {IControl,Map as GLMap} from 'maplibre-gl';

/** A fixed screen-space ruler. Its label measures that exact pixel span at map centre. */
export class FixedDistanceScale implements IControl {
  private map:GLMap|null=null;
  private element:HTMLDivElement|null=null;
  private label:HTMLSpanElement|null=null;
  private line:HTMLSpanElement|null=null;
  onAdd(map:GLMap){
    this.map=map;
    this.element=document.createElement('div');
    this.element.className='maplibregl-ctrl maplibregl-ctrl-scale fixed-distance-scale';
    this.element.title='Ground distance across this fixed-width scale at the map centre';
    this.label=document.createElement('span');this.label.className='distance-scale-label';
    this.line=document.createElement('span');this.line.className='distance-scale-line';this.line.setAttribute('aria-hidden','true');
    this.element.append(this.label,this.line);
    map.on('move',this.update);map.on('resize',this.update);map.on('projectiontransition',this.update);
    this.update();return this.element;
  }
  private update=()=>{
    if(!this.map||!this.element||!this.label||!this.line)return;
    const canvas=this.map.getCanvas(),x=canvas.clientWidth/2,y=canvas.clientHeight/2;
    const width=this.line.getBoundingClientRect().width||58;
    const left=this.map.unproject([x-width/2,y]),right=this.map.unproject([x+width/2,y]);
    if(!left||!right)return;
    const metres=left.distanceTo(right);
    if(!Number.isFinite(metres)||metres<=0)return;
    const text=metres>=1000?`${Number((metres/1000).toFixed(1))} km`:`${Math.max(1,Math.round(metres))} m`;
    if(this.label.textContent!==text)this.label.textContent=text;
    this.element.setAttribute('aria-label',`Map scale: ${text}`);
  };
  onRemove(){
    this.map?.off('move',this.update);this.map?.off('resize',this.update);this.map?.off('projectiontransition',this.update);
    this.element?.remove();this.map=null;this.element=null;this.label=null;this.line=null;
  }
}

/** Preserve MapLibre's click behaviour for touch while adding hover and focus access. */
export function hoverMapCredits(credits:HTMLDetailsElement){
  const open=()=>{credits.open=true;credits.classList.add('maplibregl-compact-show');};
  const close=()=>{if(credits.contains(document.activeElement)||credits.matches(':hover'))return;credits.open=false;credits.classList.remove('maplibregl-compact-show');};
  credits.addEventListener('mouseenter',open);credits.addEventListener('mouseleave',close);
  credits.addEventListener('focusin',open);credits.addEventListener('focusout',close);
  return()=>{credits.removeEventListener('mouseenter',open);credits.removeEventListener('mouseleave',close);credits.removeEventListener('focusin',open);credits.removeEventListener('focusout',close);};
}
