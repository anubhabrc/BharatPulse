'use client';
import MapNeighbourhoodPicker from './map-neighbourhood-picker';
import MapCityPicker,{type PickerMetro,type DirectoryCity} from './map-city-picker';
import {useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import type {Map as GLMap,GeoJSONSource,ExpressionSpecification} from 'maplibre-gl';
import type {MapCompany,MapHub,StartupMapPayload} from '@/domain/startup-map';
import type {ArchiveCompany} from '@/domain/notion-archive';
import type {NewsItem} from '@/domain/news';
type CompanyDetail=ArchiveCompany&{linked_news?:NewsItem[];job_summary?:{stale:boolean;india:number|null;bengaluru:number|null;total:number|null;checked_at:string|null}};
import CompanyMark from './company-mark';
import {compactUsd,displayDate} from '@/domain/presentation';
import {officeKindLabel,officeAccuracyLabel,officePrecisionLabel} from '@/domain/office-labels';
import {sectorStyle} from '@/domain/map-presentation';
import {formatUsd} from '@/domain/money';
import {loadMapLibrary} from './map-resources';
import {FixedDistanceScale,hoverMapCredits} from './map-controls';
import {localBasemapRequest} from '@/domain/basemap';
import {automaticBasemap,streetRoadColor} from '@/domain/map-palette';
import {Icon} from './icons';
import MapCoverage from './map-coverage';
import AreaExplorer from './area-explorer';
import OfficeMarkers from './office-markers';
import type {OfficeStack} from '@/domain/office-markers';
import type {CompanyFilters} from '@/domain/archive-queries';
import type {AreaSummary} from '@/domain/area-summary';
import {METROS,metroByName,type Metro} from '@/domain/metros';
import {spreadCompanyBubbles,selectedOfficeGroup,bubbleSpreadRadius} from '@/domain/map-interaction';
import 'maplibre-gl/dist/maplibre-gl.css';

interface Props {metros?:readonly PickerMetro[];directoryCities?:readonly DirectoryCity[];onChooseMetro?:(metroId:string,area?:string)=>void;panelInset?:number;coverage?:{metro:string;metroPins:number;indiaPins:number};visible?:boolean;areaReset:number;filters:CompanyFilters;onAreaSummary:(summary:AreaSummary|null)=>void;data:StartupMapPayload;selectedCompany:MapCompany|null;onSelectCompany:(company:MapCompany)=>void;onCloseCompany:()=>void}
const STYLES={streets:'/api/basemap/styles/liberty',dark:'/api/basemap/styles/dark'};
type Basemap=keyof typeof STYLES;
// Area camera presets live with each metro (src/domain/metros.ts). They do not change the selected companies or their office points.
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const duration=(value=650)=>reduced()?0:value;
function fitOffices(instance:GLMap,companies:MapCompany[],animate=true){
  const points=companies.flatMap(c=>c.office?[[c.office.longitude,c.office.latitude]]:[]);if(!points.length)return;
  const short=instance.getContainer().clientHeight<450;
  instance.fitBounds([Math.min(...points.map(p=>p[0]))-.006,Math.min(...points.map(p=>p[1]))-.006,Math.max(...points.map(p=>p[0]))+.006,Math.max(...points.map(p=>p[1]))+.006],{absolutePadding:true,padding:{top:short?105:95,bottom:short?110:115,left:45+leftInset,right:65},maxZoom:14,bearing:0,pitch:0,duration:animate?duration():0});
}
// The metro being shown (Bengaluru unless the filters select another supported metro, #88).
let activeView:Metro['view']=METROS[0].view;
// Width of the search panel covering the map's left edge (desktop overlay); 0 when closed or on phones.
let leftInset=0;
function startView(instance:GLMap,payload:StartupMapPayload,animate=false){
  if(payload.hubs.length===1&&payload.offices.length){
    if(payload.matched_companies<10){fitOffices(instance,payload.offices,animate);return;}
    // Owner-approved landing frame (12 Dec 2026): the same area shows on every screen size.
    const frame=landingFrame(instance);if(frame){instance.fitBounds(frame,{padding:{top:0,bottom:0,left:leftInset,right:0},bearing:0,pitch:0,duration:animate?duration():0});return;}
    instance.easeTo({center:activeView.center,zoom:instance.getContainer().clientWidth<550?activeView.zoom-.25:activeView.zoom,bearing:0,pitch:0,padding:{top:0,bottom:0,left:leftInset,right:0},duration:animate?duration():0});return;
  }
  if(payload.hubs.length===1){const h=payload.hubs[0];instance.easeTo({center:[h.longitude,h.latitude],zoom:10,padding:{top:0,bottom:0,left:leftInset,right:0},bearing:0,pitch:0,duration:animate?duration():0});return;}
  const hubs=payload.hubs;
  instance.fitBounds(hubs.length?[Math.min(...hubs.map(h=>h.longitude))-1,Math.min(...hubs.map(h=>h.latitude))-.7,Math.max(...hubs.map(h=>h.longitude))+1,Math.max(...hubs.map(h=>h.latitude))+.7]:[68,7,97,35],{absolutePadding:true,padding:{top:80,bottom:110,left:35+leftInset,right:60},maxZoom:5,bearing:0,pitch:0,duration:animate?duration():0});
}
function landingFrame(instance:GLMap):[number,number,number,number]|null{
  if(!activeView.landing)return null;
  const [w,s,e,n]=activeView.landing,narrow=instance.getContainer().clientWidth-leftInset<550,mid=narrow&&activeView.narrowCenter?activeView.narrowCenter:(w+e)/2,half=narrow?Math.min((e-w)/2,(e-w)*.27):(e-w)/2;
  return [mid-half,s,mid+half,n];
}
/** Changing city (#108): lift the old city's zoom-out lock, fly to the new city's landing frame, then lock the new city.
 * There is no free zoom-out: the flight is the only time the camera leaves a city's bounds. */
let flying=false;
function flyToMetro(instance:GLMap,view:Metro['view'],then:()=>void){
  instance.stop();flying=true;instance.setMaxBounds(null);instance.setMinZoom(0);
  const frame=landingFrame(instance),padding={top:0,bottom:0,left:leftInset,right:0};
  const lock=()=>{flying=false;instance.setMinZoom(view.minZoom);instance.setMaxBounds(view.bounds);then();};
  instance.once('moveend',lock);
  // fitBounds with linear:false is a flyTo: zoom out, travel, zoom in. Reduced motion jumps straight there.
  if(frame)instance.fitBounds(frame,{padding,bearing:0,pitch:0,linear:false,speed:1.2,curve:1.5,maxDuration:2400,essential:true,duration:reduced()?0:undefined});
  else instance.flyTo({center:view.center,zoom:view.zoom,bearing:0,pitch:0,padding,speed:1.2,curve:1.5,maxDuration:2400,essential:true,duration:reduced()?0:undefined});
}
const MAX_SPREAD_COMPANIES=8;
function focusOffice(instance:GLMap,company:MapCompany,group:MapCompany[],animate=true){
  const office=company.office;if(!office)return;
  const compact=instance.getContainer().clientWidth<=680,height=instance.getContainer().clientHeight;
  const anchorY=110+(group.length>1?bubbleSpreadRadius(group.length):0);
  instance.flyTo({center:[office.longitude,office.latitude],zoom:Math.min(instance.getMaxZoom(),Math.max(14,Math.min(instance.getZoom(),17))),padding:{top:60,bottom:compact?Math.max(60,height+60-2*anchorY):70,left:35+leftInset,right:compact?35:345},duration:animate?duration(750):0,essential:false});
}
function sourceKey(payload:StartupMapPayload){return JSON.stringify([payload.features.map(f=>[f.id,f.geometry.coordinates,f.properties?.company_count]).sort(),payload.office_features.map(f=>[f.id,f.geometry.coordinates,f.properties]).sort()]);}
export default function StartupMap({metros,directoryCities,onChooseMetro,panelInset=0,coverage,data,selectedCompany,onSelectCompany,onCloseCompany,filters,onAreaSummary,areaReset,visible=true}:Props){
  const activeMetro:Metro=metroByName(filters.city)??METROS[0];
  activeView=activeMetro.view;
  const areas=activeMetro.areas;
  // The metro whose bounds the camera is locked to, and an area to open once a city change lands (?area= or the city search).
  const lockedMetro=useRef(activeMetro.id),pendingArea=useRef<string|null>(null),cameraHandled=useRef(false);
  const firstInset=useRef(true);if(firstInset.current){leftInset=panelInset;}
  const outer=useRef<HTMLDivElement>(null),container=useRef<HTMLDivElement>(null),map=useRef<GLMap|null>(null),body=useRef<HTMLDivElement>(null);
  const latest=useRef(data);latest.current=data;
  const selectedFromMap=useRef<string|null>(null),previousSelection=useRef<MapCompany|null>(null);
  const selectionGroup=useMemo(()=>selectedOfficeGroup(data.offices,selectedCompany),[data.offices,selectedCompany]);
  const selectionBubbles=selectionGroup.length>MAX_SPREAD_COMPANIES?selectionGroup.slice(0,1):selectionGroup;
  const callbacks=useRef({onCloseCompany,onSelectCompany});callbacks.current={onCloseCompany,onSelectCompany};
  const lastFit=useRef(''),key=useMemo(()=>sourceKey(data),[data]);
  const [ready,setReady]=useState(false),[loaded,setLoaded]=useState(false),[error,setError]=useState('');
  const [basemap,setBasemap]=useState<Basemap>('streets'),styleRef=useRef<Basemap>('streets');
  const [view,setView]=useState({zoom:activeView.zoom,offices:0,street:true}),[tilted,setTilted]=useState(false),[help,setHelp]=useState(false),[area,setArea]=useState('');
  const [launcherTarget,setLauncherTarget]=useState<HTMLDivElement|null>(null);
  const [hub,setHub]=useState<MapHub|null>(null),[place,setPlace]=useState<MapCompany[]>([]);
  const [spread,setSpread]=useState<{companies:MapCompany[];anchor:[number,number]}|null>(null);
  const [hover,setHover]=useState<{name:string;label:string;x:number;y:number}|null>(null);
  const [shareMessage,setShareMessage]=useState('');
  const [details,setDetails]=useState<CompanyDetail|null>(null),[detailError,setDetailError]=useState(false);
  const selectedSlug=selectedCompany?.slug;
  const drawing=useRef(false);
  const [drawingActive,setDrawingActive]=useState(false);
  const excluded=useMemo(()=>new Set((spread?.companies??selectionGroup).map(company=>company.slug)),[spread,selectionGroup]);
  useEffect(()=>{
    let disposed=false,removePinch:(()=>void)|undefined,instance:GLMap|undefined,observer:ResizeObserver|undefined,removeKeys:(()=>void)|undefined,removeClock:(()=>void)|undefined,removeCredits:(()=>void)|undefined;
    let clockStyle=automaticBasemap();styleRef.current=clockStyle;setBasemap(clockStyle);
    loadMapLibrary().then(gl=>{
      if(disposed||!container.current)return;
      const currentClock=automaticBasemap();if(currentClock!==clockStyle){clockStyle=currentClock;styleRef.current=currentClock;setBasemap(currentClock);}
      instance=new gl.Map({container:container.current,style:STYLES[styleRef.current],transformRequest:url=>({url:localBasemapRequest(url)}),center:activeView.center,zoom:activeView.zoom,minZoom:activeView.minZoom,maxBounds:activeView.bounds,renderWorldCopies:false,maxZoom:19,maxPitch:60,cooperativeGestures:false,keyboard:true,dragPan:{linearity:.3,deceleration:2500,maxSpeed:1400},fadeDuration:180,pixelRatio:Math.min(window.devicePixelRatio,2),maxTileCacheZoomLevels:4,attributionControl:{compact:true,customAttribution:'<a href="https://maplibre.org/" target="_blank">MapLibre</a> · Office points: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> , company-published sources and Google Maps office markers'}});
      map.current=instance;instance.scrollZoom.setWheelZoomRate(1/320);instance.scrollZoom.setZoomRate(1/85);
      instance.addControl(new gl.NavigationControl({showCompass:true,visualizePitch:true}),'top-right');
      if(outer.current)instance.addControl(new gl.FullscreenControl({container:outer.current}),'top-right');
      instance.addControl(new FixedDistanceScale(),'bottom-right');
      const credits=container.current.querySelector<HTMLDetailsElement>('.maplibregl-ctrl-attrib');if(credits)removeCredits=hoverMapCredits(credits);
      // Trackpad pinch arrives as ctrl+wheel. Over overlays that sit outside MapLibre's own layer (fanned-out bubbles, hover card),
      // the browser would zoom the whole page and leave the user stuck; send those gestures to the map instead, and never let a
      // pinch over panels or controls zoom the page. Safari's gesture events get the same treatment.
      const canvasBox=instance.getCanvasContainer(),atlas=outer.current;
      const forwardWheel=(event:WheelEvent)=>{
        if(!(event.target instanceof Element)||canvasBox.contains(event.target))return;
        if(event.target.closest('.company-bubble-spread,.map-hover-card')){
          event.preventDefault();
          canvasBox.dispatchEvent(new WheelEvent('wheel',{deltaX:event.deltaX,deltaY:event.deltaY,deltaZ:event.deltaZ,deltaMode:event.deltaMode,clientX:event.clientX,clientY:event.clientY,screenX:event.screenX,screenY:event.screenY,ctrlKey:event.ctrlKey,shiftKey:event.shiftKey,altKey:event.altKey,metaKey:event.metaKey,bubbles:true,cancelable:true}));
          return;
        }
        if(event.ctrlKey)event.preventDefault();
      };
      const stopGesture=(event:Event)=>event.preventDefault();
      atlas?.addEventListener('wheel',forwardWheel,{passive:false});
      for(const type of ['gesturestart','gesturechange'])atlas?.addEventListener(type,stopGesture,{passive:false});
      removePinch=()=>{atlas?.removeEventListener('wheel',forwardWheel);for(const type of ['gesturestart','gesturechange'])atlas?.removeEventListener(type,stopGesture);};
      const canvas=instance.getCanvas();canvas.dataset.mapInstance=crypto.randomUUID();canvas.setAttribute('aria-label','Startup map. Arrow keys pan; plus and minus zoom. Press question mark for all controls.');canvas.setAttribute('aria-describedby','map-keyboard-help');
      const keys=(event:KeyboardEvent)=>{if(drawing.current)return;if(event.key==='Home'){event.preventDefault();setArea('');startView(instance!,latest.current,true);}else if(event.key==='0'){event.preventDefault();instance!.easeTo({bearing:0,pitch:0,duration:duration(350)});}else if(event.key==='?'){event.preventDefault();setHelp(value=>!value);}};
      canvas.addEventListener('keydown',keys);removeKeys=()=>canvas.removeEventListener('keydown',keys);
      startView(instance,latest.current);lastFit.current=sourceKey(latest.current);
      const linkedArea=new URLSearchParams(window.location.search).get('area');
      if(linkedArea)instance.once('load',()=>{if(!disposed)openAreaRef.current(linkedArea);});
      const updateView=()=>{if(disposed||!instance)return;const n=latest.current.offices.filter(c=>c.office&&instance!.getBounds().contains([c.office.longitude,c.office.latitude])).length;setView({zoom:Number(instance.getZoom().toFixed(1)),offices:n,street:instance.getZoom()>=9&&n>0});setTilted(instance.getPitch()>15);};
      instance.on('moveend',updateView);instance.on('dragstart',()=>setArea(''));instance.on('movestart',()=>{setHover(null);setSpread(null);});updateView();
      observer=new ResizeObserver(()=>{
        if(container.current?.clientWidth&&container.current.clientHeight)instance?.resize();
      });observer.observe(container.current);
      instance.on('error',()=>{if(!disposed&&!instance?.isStyleLoaded())setError('Some map details could not load. Your company directory is still available.');});
      instance.on('load',()=>{if(!disposed){const credits=container.current?.querySelector<HTMLDetailsElement>('.maplibregl-ctrl-attrib');if(credits){credits.open=false;credits.classList.remove('maplibregl-compact-show');}setLoaded(true);setError('');}});
      instance.on('idle',()=>{if(!disposed&&instance?.isStyleLoaded()){setLoaded(true);setError('');}});
      instance.on('style.load',()=>{
        if(disposed||!instance)return;
        // Keep roads, parks, water, POIs and building detail from the actual basemap.
        const dark=styleRef.current==='dark',highContrast=dark;
        if(styleRef.current==='streets')for(const layer of instance.getStyle().layers){const color=layer.type==='line'?streetRoadColor(layer.id):null;if(color)instance.setPaintProperty(layer.id,'line-color',color);}
        if(dark)for(const layer of instance.getStyle().layers){
          if(layer.type==='background')instance.setPaintProperty(layer.id,'background-color','#111827');
          if(layer.type==='fill')instance.setPaintProperty(layer.id,'fill-color',layer.id==='water'?'#182e4b':/park|wood/.test(layer.id)?'#183631':layer.id==='building'?'#26344b':'#172236');
          if(layer.type==='line'&&/highway|road/.test(layer.id))instance.setPaintProperty(layer.id,'line-color',/casing|subtle/.test(layer.id)?'#1d2b42':/major|motorway/.test(layer.id)?'#425574':'#293b54');
          if(layer.type==='symbol'&&layer.layout?.['text-field']){instance.setPaintProperty(layer.id,'text-color','#bfcbe2');instance.setPaintProperty(layer.id,'text-halo-color','#111827');instance.setPaintProperty(layer.id,'text-halo-width',1.2);}
        }
        const count:ExpressionSpecification=['coalesce',['get','companies'],['get','company_count']];
        instance.addSource('startups',{type:'geojson',data:{type:'FeatureCollection',features:latest.current.features},cluster:true,clusterRadius:40,clusterMaxZoom:6,clusterProperties:{companies:['+',['get','company_count']]}});
        instance.addLayer({id:'hubs',type:'circle',source:'startups',paint:{'circle-color':'#e6def5','circle-stroke-color':'#17191e','circle-stroke-width':2,'circle-radius':['interpolate',['linear'],count,1,15,100,24,1000,32],'circle-opacity':['step',['zoom'],1,9,['case',['boolean',['get','has_offices'],false],0,1]],'circle-stroke-opacity':['step',['zoom'],1,9,['case',['boolean',['get','has_offices'],false],0,1]]}});
        instance.addLayer({id:'hub-counts',type:'symbol',source:'startups',layout:{'text-field':['to-string',count],'text-font':['Noto Sans Bold'],'text-size':13,'text-allow-overlap':true},paint:{'text-color':'#17191e','text-opacity':['step',['zoom'],1,9,['case',['boolean',['get','has_offices'],false],0,1]]}});
        instance.addSource('selected-office',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
        instance.addLayer({id:'selected-office-ring',type:'circle',source:'selected-office',paint:{'circle-radius':21,'circle-color':'#ffe277','circle-opacity':.12,'circle-stroke-color':highContrast?'#ffe277':'#17191e','circle-stroke-width':3}});
        setReady(true);setError('');updateView();
      });
      instance.on('mouseenter','hubs',event=>{
        const feature=event.features?.[0];
        if(!instance||feature?.geometry.type!=='Point'||instance.getZoom()>=9&&feature.properties.has_offices)return;
        instance.getCanvas().style.cursor='pointer';
        const point=instance.project(feature.geometry.coordinates as [number,number]);
        setHover({name:feature.properties.city??'City hubs',label:'Approximate city centre',x:point.x,y:point.y});
      });
      instance.on('mouseleave','hubs',()=>{instance!.getCanvas().style.cursor='';setHover(null);});
      instance.on('click','hubs',async event=>{
        const f=event.features?.[0];if(!f||!instance||drawing.current)return;
        if(f.properties.cluster){try{const zoom=await(instance.getSource('startups') as GeoJSONSource).getClusterExpansionZoom(Number(f.properties.cluster_id));if(!disposed&&f.geometry.type==='Point')instance.easeTo({center:f.geometry.coordinates as [number,number],zoom,duration:duration(500)});}catch{}return;}
        const city=latest.current.hubs.find(h=>h.id===f.properties.hub_id);if(!city||instance.getZoom()>=9&&f.properties.has_offices)return;
        callbacks.current.onCloseCompany();setPlace([]);const located=latest.current.offices.filter(c=>c.hub_id===city.id);if(located.length){setHub(null);fitOffices(instance,located);}else setHub(city);
      });
      // Manual choices last until the next day/night boundary.
      const syncClock=()=>{const next=automaticBasemap();if(disposed||!instance||drawing.current||next===clockStyle)return;clockStyle=next;styleRef.current=next;setBasemap(next);instance.setMaxZoom(19);instance.setMaxPitch(60);setReady(false);setLoaded(false);instance.setStyle(STYLES[next],{diff:false});};
      const timer=setInterval(syncClock,60000);document.addEventListener('visibilitychange',syncClock);window.addEventListener('focus',syncClock);
      removeClock=()=>{clearInterval(timer);document.removeEventListener('visibilitychange',syncClock);window.removeEventListener('focus',syncClock);};
    }).catch(()=>{if(!disposed)setError('The interactive map could not start. Company profiles remain available in the directory.');});
    return()=>{disposed=true;removePinch?.();removeClock?.();removeCredits?.();removeKeys?.();observer?.disconnect();map.current=null;instance?.remove();};
  },[]);
  useEffect(()=>{
    const instance=map.current,previous=leftInset;leftInset=panelInset;
    if(firstInset.current){firstInset.current=false;return;}
    if(!instance||previous===panelInset)return;
    const pad=instance.getPadding();
    instance.easeTo({padding:{...pad,left:Math.max(0,(pad.left??0)+panelInset-previous)},duration:duration(320),easing:t=>1-Math.pow(1-t,3)});
  },[panelInset]);
  useEffect(()=>{
    const instance=map.current;if(!ready||!instance)return;
    (instance.getSource('startups') as GeoJSONSource|undefined)?.setData({type:'FeatureCollection',features:data.features});
    if(lastFit.current!==key){
      setHub(null);setPlace([]);setSpread(null);lastFit.current=key;
      // A city chosen on the map already flew the camera (and maybe opened an area); the data that follows must not move it.
      if(cameraHandled.current&&lockedMetro.current===activeMetro.id){cameraHandled.current=false;return;}
      setArea('');
      if(lockedMetro.current!==activeMetro.id){
        lockedMetro.current=activeMetro.id;
        flyToMetro(instance,activeMetro.view,()=>{const name=pendingArea.current;pendingArea.current=null;if(name)openAreaRef.current(name);});
      }else if(!flying)startView(instance,data,true);
    }
  },[key,ready,data]);
  useEffect(()=>{
    const instance=map.current;if(!ready||!instance)return;
    const office=selectedCompany?.office;if(selectedCompany){setHub(null);setPlace([]);setSpread(null);}
    (instance.getSource('selected-office') as GeoJSONSource|undefined)?.setData({type:'FeatureCollection',features:office&&selectionBubbles.length!==1?[{type:'Feature',geometry:{type:'Point',coordinates:[office.longitude,office.latitude]},properties:{}}]:[]});
    if(selectedCompany&&previousSelection.current!==selectedCompany){
      setArea('');
      if(office&&selectedFromMap.current!==selectedCompany.slug)focusOffice(instance,selectedCompany,selectionBubbles);
    }
    previousSelection.current=selectedCompany;
    selectedFromMap.current=null;
  },[selectedCompany,ready]);
  useEffect(()=>{
    setShareMessage('');setDetails(null);setDetailError(false);if(!selectedSlug)return;
    const controller=new AbortController();fetch(`/api/companies/${encodeURIComponent(selectedSlug)}`,{signal:controller.signal}).then(async response=>{if(!response.ok)throw new Error();const payload=await response.json();if(!controller.signal.aborted)setDetails({...payload.company,linked_news:payload.news,job_summary:payload.jobs});}).catch(()=>{if(!controller.signal.aborted)setDetailError(true);});return()=>controller.abort();
  },[selectedSlug]);
  useEffect(()=>{if(body.current)body.current.scrollTop=0;},[selectedSlug,place,hub?.id]);
  function selectVisibleOffice(company:MapCompany){
    selectedFromMap.current=company.slug;
    onSelectCompany(company);
  }
  function openStack(stack:OfficeStack){
    if(drawing.current)return;
    setHover(null);setHub(null);
    if(stack.companies.length===1){setPlace([]);selectVisibleOffice(stack.companies[0]);return;}
    onCloseCompany();
    if(stack.companies.length>MAX_SPREAD_COMPANIES){setSpread(null);setPlace(stack.companies);}
    else{setPlace([]);setSpread({companies:stack.companies,anchor:stack.coordinates});}
  }
  function dismiss(){onCloseCompany();setHub(null);setPlace([]);setSpread(null);setHover(null);}
  useEffect(()=>{if(!visible)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape'){dismiss();setHelp(false);}};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close);},[onCloseCompany,visible]);
  function toggleBasemap(){
    const instance=map.current;if(!instance)return;
    const next=styleRef.current==='dark'?'streets':'dark';
    styleRef.current=next;
    setBasemap(next);setReady(false);setLoaded(false);
    instance.setStyle(STYLES[next],{diff:false});
  }
  function areaView(name:string){
    dismiss();
    const instance=map.current;
    const metroAreas=(METROS as readonly Metro[]).find(metro=>metro.id===lockedMetro.current)?.areas??areas;
    const chosen=metroAreas.find(area=>area.name===name);
    setArea(chosen?name:'');
    if(visible&&window.location.pathname==='/'){
      const url=new URL(window.location.href);if(chosen)url.searchParams.set('area',name);else url.searchParams.delete('area');
      window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);
    }
    if(!instance)return;
    if(!chosen){startView(instance,data,true);return;}
    const compact=instance.getContainer().clientWidth<550;
    instance.easeTo({
      center:chosen.center,zoom:chosen.zoom-(compact?0.35:0),bearing:0,pitch:0,
      padding:{top:0,bottom:0,left:leftInset,right:0},duration:duration(),
    });
  }
  const openAreaRef=useRef(areaView);openAreaRef.current=areaView;
  function chooseCity(metroId:string,name?:string){
    if(metroId===activeMetro.id){if(name)areaView(name);else areaView('');return;}
    dismiss();pendingArea.current=name??null;onChooseMetro?.(metroId,name);
    // Fly at once; the new city's companies arrive while the camera travels and the city's lock applies on landing.
    const target=(METROS as readonly Metro[]).find(metro=>metro.id===metroId),instance=map.current;
    if(target&&instance){lockedMetro.current=target.id;cameraHandled.current=true;activeView=target.view;flyToMetro(instance,target.view,()=>{const area=pendingArea.current;pendingArea.current=null;if(area)openAreaRef.current(area);});}
  }
  const officeMode=view.street&&data.offices.length>0;
  const spotlight=selectedCompany||hub||place.length>0;
  return <div ref={outer} className="startup-atlas atlas-v2" data-map-ready={loaded} data-map-zoom={view.zoom} data-office-view={officeMode} data-basemap={basemap}>
    <div ref={container} className="map-canvas"/>
    {ready&&map.current&&<OfficeMarkers instance={map.current} companies={data.offices} excluded={excluded} visible={visible&&!drawingActive} onActivate={openStack} onHover={setHover}/>}
    {!ready&&!error&&<div className="map-boot" role="status"><span className="boot-mark"><Icon name="globe" size={32}/></span><strong>Opening your city guide.</strong><span>Streets, neighbourhoods and the companies building here.</span></div>}
    <div className="atlas-toolbar"><div className="atlas-pickers">
      {metros&&onChooseMetro&&<MapCityPicker metros={metros} cities={directoryCities??[]} current={activeMetro} onChoose={chooseCity} active={visible&&!drawingActive}/>}
      <MapNeighbourhoodPicker metro={activeMetro.name} areas={areas} value={area} onChange={areaView} active={visible&&!drawingActive}/>
    </div></div>
    <div className="atlas-action-stack">
      <button type="button" className="map-tool" aria-label="Fit all office locations" title="Fit all office locations" onClick={()=>{dismiss();setArea('');if(map.current){if(data.offices.length)fitOffices(map.current,data.offices);else startView(map.current,data,true);}}}><Icon name="reset" size={18}/><span>Fit</span></button>
      <button type="button" className={`map-tool${tilted?' is-active':''}`} aria-label="Toggle 3D map view" aria-pressed={tilted} onClick={()=>map.current?.easeTo({pitch:tilted?0:45,duration:duration(450)})}><span className="map-tool-text">3D</span></button>
      <button type="button" className={`map-tool${basemap==='dark'?' is-active':''}`} aria-label="Night map" aria-pressed={basemap==='dark'} title={basemap==='dark'?'Switch to Streets':'Switch to Night'} disabled={!map.current||drawingActive} onClick={toggleBasemap}>
        <Icon name={basemap==='dark'?'moon':'sun'} size={18}/>
      </button>
      <button type="button" className={`map-tool${help?' is-active':''}`} aria-label="Map keyboard controls" aria-expanded={help} onClick={()=>setHelp(!help)}><span className="map-tool-text">?</span></button>
    </div>
    {hover&&!spotlight&&!spread&&<div className="map-hover-card" style={{left:Math.max(12,Math.min(hover.x-90,(container.current?.clientWidth??400)-215)),top:Math.max(75,hover.y-80)}}><strong>{hover.name}</strong><span>{hover.label}</span></div>}
    {selectionBubbles.length>0&&map.current&&ready&&<SelectedOfficeBubbles instance={map.current} companies={selectionBubbles} selectedSlug={selectedCompany!.slug} onSelect={selectVisibleOffice} onClose={dismiss}/>}
    {spread&&!selectedCompany&&map.current&&<CompanyBubbleSpread companies={spread.companies} anchor={map.current.project(spread.anchor)} width={container.current?.clientWidth??400} height={container.current?.clientHeight??400} onClose={()=>setSpread(null)} onSelect={company=>{setSpread(null);selectVisibleOffice(company);}}/>}
    {error&&<div role="status" className="map-error"><p>{error}</p><button onClick={()=>{setError('');setReady(false);setLoaded(false);map.current?.setStyle(STYLES[basemap],{diff:false});}}>Retry basemap</button></div>}
    {spotlight&&<section className="map-inspector" tabIndex={-1} aria-label={selectedCompany?`${selectedCompany.name} company details`:place.length?'Companies at this location':`${hub!.name} city hub`}><div className="inspector-heading"><span>{selectedCompany?'ON THE MAP':place.length?'SHARED MAP LOCATION':'CITY OVERVIEW'}</span><button className="icon-button" aria-label="Close map details" onClick={dismiss}><Icon name="close" size={16}/></button></div><div ref={body} className="inspector-content">{selectedCompany?<><div className="inspector-company"><CompanyMark slug={selectedCompany.slug} name={selectedCompany.name}/><div><h2>{selectedCompany.name}</h2><p><Icon name="pin" size={14}/>{selectedCompany.office?.city??selectedCompany.city}</p></div></div><span className="sector-badge" style={{borderColor:sectorStyle(selectedCompany.sector).color}}>{selectedCompany.sector??'Sector not reported'}</span>
      {selectedCompany.description&&<p className="inspector-description">{selectedCompany.description}</p>}{selectedCompany.founders.length>0&&<div className="inspector-founders"><span>FOUNDERS</span><p>{selectedCompany.founders.join(' · ')}</p></div>}<InspectorSignals details={details?.slug===selectedCompany.slug?details:null}/>{selectedCompany.office?<div className="office-evidence"><span className="office-badge">{officeKindLabel[selectedCompany.office.kind]} · {officePrecisionLabel[selectedCompany.office.precision]}</span><h3>{selectedCompany.office.place_name}</h3><details className="inspector-office-details"><summary>Office address & sources</summary><p>{selectedCompany.office.address}</p><small>Source identifies {selectedCompany.office.entity_name}</small><small>Source checked {displayDate(selectedCompany.office.checked_on)}</small><p className="office-context">{officeAccuracyLabel(selectedCompany.office)}</p><div className="inspector-office-links"><a href={selectedCompany.office.address_source_url} target="_blank" rel="noreferrer">Address source</a><a href={selectedCompany.office.coordinate_source_url} target="_blank" rel="noreferrer">Location source</a></div>{selectedCompany.reported_city&&selectedCompany.reported_city!==selectedCompany.office.city&&<small>Funding archive HQ label: {selectedCompany.reported_city}. The office above is sourced separately.</small>}</details></div>:<p className="accuracy-note"><Icon name="pin" size={14}/>Office address not located yet. This record has a city label only and is not placed at a guessed street location.</p>}
      {details?.slug===selectedCompany.slug?<>{details.directory_profile&&<div className="inspector-directory"><div className="company-tags">{details.directory_profile.tags.map(t=><a key={t.label} href={t.source_url} target="_blank" rel="noreferrer">{t.label}</a>)}</div>{details.directory_profile.headquarters&&<p>Global HQ: {details.directory_profile.headquarters.city}, {details.directory_profile.headquarters.country}</p>}{details.directory_profile.careers&&<a href={details.directory_profile.careers.url} target="_blank" rel="noreferrer">Explore careers</a>}</div>}{details.rounds.length?<><div className="inspector-funding"><div><span>Tracked funding</span><strong title={details.tracked_amount_usd?formatUsd(details.tracked_amount_usd):'Undisclosed'}>{compactUsd(details.tracked_amount_usd)}</strong></div><div><span>Events</span><strong>{details.rounds.length}</strong></div></div><p className="inspector-date">Latest announcement · {displayDate(details.latest_announced_on)}</p></>:<p className="inspector-date">Funding history is not tracked yet. This company was reviewed independently of funding.</p>}</>:<p className="inspector-date" role="status">{detailError?'Company summary unavailable. Open the profile for sources.':'Loading company details…'}</p>}</>:<><h2 className="city-inspector-title">{place.length?place[0].office?.place_name:hub!.name}</h2><p className="city-inspector-count"><strong>{place.length||hub!.company_count}</strong> companies{place.length?' at this location':' in this cohort'}</p><div className="hub-companies">{(place.length?place:hub!.companies).map(c=><button key={c.slug} onClick={()=>{setPlace([]);selectVisibleOffice(c);}}><CompanyMark slug={c.slug} name={c.name} className="mini-monogram"/><span>{c.name}<small>{c.office?officeKindLabel[c.office.kind]:c.sector??'City-level record'}</small></span><Icon name="pin" size={15}/></button>)}</div><p className="inspector-date">{place.length?'Companies share this map point. Check each location’s precision and sources.':'City totals describe the source cohort; they do not establish exact offices.'}</p></>}</div>{selectedCompany&&<div className="inspector-actions"><button type="button" className="map-share-link" aria-label="Share this view" onClick={async()=>{try{await navigator.clipboard.writeText(window.location.href);setShareMessage('Map link copied');}catch{setShareMessage('Copy the browser address to share');}}}><Icon name="share" size={15}/>Share</button>{shareMessage&&<small role="status">{shareMessage}</small>}<Link href={`/company/${selectedCompany.slug}`} className="button-link">Company profile</Link></div>}</section>}
    <AreaExplorer launcherTarget={launcherTarget} active={visible} resetToken={areaReset} instance={ready&&loaded?map.current:null} filters={filters} obscured={Boolean(spotlight)} onOpen={()=>{dismiss();setHelp(false);}} onDrawing={value=>{drawing.current=value;setDrawingActive(value);}} onSummary={onAreaSummary}/>
    <div className="map-footer-actions"><div className="area-launch-slot" ref={setLauncherTarget}/></div>
    <MapCoverage inView={view.offices} visible={visible} area={area} metro={coverage?.metro??activeMetro.name} metroPins={coverage?.metroPins??data.offices.length} indiaPins={coverage?.indiaPins??data.offices.length}/>
    <div id="map-keyboard-help" className={help?'map-keyboard-panel':'sr-only'}><strong>Make yourself at home.</strong><p>Click the map to focus it, then use:</p><dl><div><dt><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd></dt><dd>Pan</dd></div><div><dt><kbd>+</kbd><kbd>−</kbd></dt><dd>Zoom</dd></div><div><dt><kbd>Shift</kbd> + arrows</dt><dd>Rotate / tilt</dd></div><div><dt><kbd>Home</kbd></dt><dd>City view</dd></div><div><dt><kbd>0</kbd></dt><dd>North up, flat</dd></div><div><dt><kbd>Esc</kbd></dt><dd>Close details</dd></div></dl>{help&&<button onClick={()=>{setHelp(false);map.current?.getCanvas().focus();}}>Explore the map</button>}</div>
  </div>;
}

function InspectorSignals({details}:{details:CompanyDetail|null}){
  if(!details)return null;const jobs=details.job_summary;
  return <div className="inspector-signals">{jobs&&!jobs.stale&&jobs.india!==null&&jobs.india>0&&<Link className="inspector-jobs-link" href={`/company/${details.slug}#jobs`}>{jobs.india} India job postings · {jobs.bengaluru} include Bengaluru<small>Last checked {displayDate(jobs.checked_at)}</small></Link>}{!!details.linked_news?.length&&<div className="inspector-news"><span>LATEST COVERAGE</span>{details.linked_news.slice(0,2).map(item=><a key={item.id} href={item.url} target="_blank" rel="noreferrer"><small>{item.source_name} · {displayDate(item.published_at)}</small><strong>{item.title}</strong></a>)}</div>}</div>;
}

/** Put a fanned-out company's name on the side facing away from the shared point, so labels never cover the anchor or each other. */
function labelSide(p:{x:number;y:number},anchor:{x:number;y:number},count:number){
  if(count===1)return p.y<70?'below':'above';
  const dx=p.x-anchor.x,dy=p.y-anchor.y;
  if(dy<-Math.abs(dx)*.6)return p.y<70?'below':'above';
  return 'below';
}
function CompanyBubbleSpread({companies,anchor,width,height,onClose,onSelect,selectedSlug}:{companies:MapCompany[];anchor:{x:number;y:number};width:number;height:number;onClose:()=>void;onSelect:(company:MapCompany)=>void;selectedSlug?:string}){
  const positions=companies.length===1?[anchor]:spreadCompanyBubbles(anchor,companies.length,width,height);
  const centre=positions.length>1?{x:positions.reduce((t,p)=>t+p.x,0)/positions.length,y:positions.reduce((t,p)=>t+p.y,0)/positions.length}:anchor;
  return <div className={`company-bubble-spread${selectedSlug?' is-selection':''}`} role="group" aria-label={selectedSlug?'Selected office companies':'Companies in this cluster'}><svg className="bubble-legs" width={width} height={height} aria-hidden="true">{positions.map((p,i)=><line key={companies[i].slug} x1={anchor.x} y1={anchor.y} x2={p.x} y2={p.y}/>)}</svg>{companies.map((company,i)=><button key={company.slug} data-sound="interaction.tap" className={`spread-company${selectedSlug===company.slug?' is-selected':''}`} aria-pressed={selectedSlug===company.slug} aria-label={`Explore ${company.name}`} title={company.name} data-label={labelSide(positions[i],centre,companies.length)} style={{left:positions[i].x,top:positions[i].y}} onClick={()=>onSelect(company)}><CompanyMark slug={company.slug} name={company.name} className="spread-company-mark"/><strong>{company.name}</strong></button>)}{!selectedSlug&&<div className="spread-caption"><span>{companies.length} companies at this point</span><button aria-label="Close company cluster" onClick={onClose}><Icon name="close" size={14}/></button></div>}</div>;
}

function SelectedOfficeBubbles({instance,companies,selectedSlug,onSelect,onClose}:{instance:GLMap;companies:MapCompany[];selectedSlug:string;onSelect:(company:MapCompany)=>void;onClose:()=>void}){
  const [,render]=useState(0);
  useEffect(()=>{
    let frame=0;
    const update=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;render(value=>value+1);});};
    instance.on('move',update);instance.on('resize',update);
    return()=>{instance.off('move',update);instance.off('resize',update);cancelAnimationFrame(frame);};
  },[instance]);
  const office=companies[0].office!;
  return <CompanyBubbleSpread companies={companies} selectedSlug={selectedSlug} anchor={instance.project([office.longitude,office.latitude])} width={instance.getContainer().clientWidth} height={instance.getContainer().clientHeight} onSelect={onSelect} onClose={onClose}/>;
}
