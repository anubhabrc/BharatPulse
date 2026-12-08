'use client';
import SearchSelect from './search-select';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import type {Map as GLMap,GeoJSONSource,ExpressionSpecification} from 'maplibre-gl';
import type {MapCompany,MapHub,StartupMapPayload} from '@/domain/startup-map';
import type {ArchiveCompany} from '@/domain/notion-archive';
import type {NewsItem} from '@/domain/news';
type CompanyDetail=ArchiveCompany&{linked_news?:NewsItem[];job_summary?:{stale:boolean;india:number|null;bengaluru:number|null;total:number|null;checked_at:string|null}};
import CompanyMark from './company-mark';
import {compactUsd,companyInitials,companyColor,displayDate} from '@/domain/presentation';
import {officeKindLabel,officeAccuracyLabel,officePrecisionLabel} from '@/domain/office-labels';
import {sectorStyle} from '@/domain/map-presentation';
import {formatUsd} from '@/domain/money';
import {loadMapLibrary} from './map-resources';
import {FixedDistanceScale,hoverMapCredits} from './map-controls';
import {localBasemapRequest} from '@/domain/basemap';
import {automaticBasemap,streetRoadColor} from '@/domain/map-palette';
import {Icon} from './icons';
import ViewEye from './view-eye';
import MapCoverage from './map-coverage';
import AreaExplorer from './area-explorer';
import type {CompanyFilters} from '@/domain/archive-queries';
import type {AreaSummary} from '@/domain/area-summary';
import {SATELLITE_MAX_ZOOM} from '@/domain/satellite';
import {BENGALURU_VIEW_BOUNDS,BENGALURU_MIN_ZOOM,OFFICE_CLUSTER_OPTIONS,spreadCompanyBubbles,selectedOfficeGroup,bubbleSpreadRadius} from '@/domain/map-interaction';
import 'maplibre-gl/dist/maplibre-gl.css';

interface Props {visible?:boolean;areaReset:number;filters:CompanyFilters;onAreaSummary:(summary:AreaSummary|null)=>void;data:StartupMapPayload;selectedCompany:MapCompany|null;onSelectCompany:(company:MapCompany)=>void;onCloseCompany:()=>void}
const STYLES={streets:{name:'Streets',url:'/api/basemap/styles/liberty'},light:{name:'Light',url:'/api/basemap/styles/positron'},dark:{name:'Night',url:'/api/basemap/styles/dark'},satellite:{name:'Satellite',url:'/api/basemap/styles/satellite'}};
type Basemap=keyof typeof STYLES;
const areas=[{name:'Indiranagar',match:/indiranagar/i},{name:'Koramangala',match:/koramangala/i},{name:'HSR Layout',match:/\bhsr\b/i},{name:'Bellandur / ORR',match:/bellandur|kadubeesanahalli|devarabeesanahalli|marathahalli/i},{name:'Whitefield',match:/whitefield|itpl|hoodi|mahadevapura/i}];
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const duration=(value=650)=>reduced()?0:value;
function fitOffices(instance:GLMap,companies:MapCompany[],animate=true){
  const points=companies.flatMap(c=>c.office?[[c.office.longitude,c.office.latitude]]:[]);if(!points.length)return;
  const short=instance.getContainer().clientHeight<450;
  instance.fitBounds([Math.min(...points.map(p=>p[0]))-.006,Math.min(...points.map(p=>p[1]))-.006,Math.max(...points.map(p=>p[0]))+.006,Math.max(...points.map(p=>p[1]))+.006],{absolutePadding:true,padding:{top:short?105:95,bottom:short?110:115,left:45,right:65},maxZoom:14,bearing:0,pitch:0,duration:animate?duration():0});
}
function startView(instance:GLMap,payload:StartupMapPayload,animate=false){
  if(payload.hubs.length===1&&payload.offices.length){
    if(payload.matched_companies<10){fitOffices(instance,payload.offices,animate);return;}
    instance.easeTo({center:[77.637,12.971],zoom:instance.getContainer().clientWidth<550?10.9:11.65,bearing:0,pitch:0,padding:{top:0,bottom:0,left:0,right:0},duration:animate?duration():0});return;
  }
  if(payload.hubs.length===1){const h=payload.hubs[0];instance.easeTo({center:[h.longitude,h.latitude],zoom:10,padding:{top:0,bottom:0,left:0,right:0},bearing:0,pitch:0,duration:animate?duration():0});return;}
  const hubs=payload.hubs;
  instance.fitBounds(hubs.length?[Math.min(...hubs.map(h=>h.longitude))-1,Math.min(...hubs.map(h=>h.latitude))-.7,Math.max(...hubs.map(h=>h.longitude))+1,Math.max(...hubs.map(h=>h.latitude))+.7]:[68,7,97,35],{absolutePadding:true,padding:{top:80,bottom:110,left:35,right:60},maxZoom:5,bearing:0,pitch:0,duration:animate?duration():0});
}
const MAX_SPREAD_COMPANIES=8;
function displayedSelection(companies:MapCompany[],selected:MapCompany|null){
  const group=selectedOfficeGroup(companies,selected);
  return group.length>MAX_SPREAD_COMPANIES?group.slice(0,1):group;
}
function unselectedFeatures(payload:StartupMapPayload,selected:MapCompany|null){
  const shown=new Set(displayedSelection(payload.offices,selected).map(company=>company.slug));
  return payload.office_features.filter(feature=>!shown.has(feature.properties?.slug));
}
function focusOffice(instance:GLMap,company:MapCompany,group:MapCompany[],animate=true){
  const office=company.office;if(!office)return;
  const compact=instance.getContainer().clientWidth<=680,height=instance.getContainer().clientHeight;
  const anchorY=110+(group.length>1?bubbleSpreadRadius(group.length):0);
  instance.flyTo({center:[office.longitude,office.latitude],zoom:Math.min(instance.getMaxZoom(),Math.max(14,Math.min(instance.getZoom(),17))),padding:{top:60,bottom:compact?Math.max(60,height+60-2*anchorY):70,left:35,right:compact?35:345},duration:animate?duration(750):0,essential:false});
}
function sourceKey(payload:StartupMapPayload){return JSON.stringify([payload.features.map(f=>[f.id,f.geometry.coordinates,f.properties?.company_count]).sort(),payload.office_features.map(f=>[f.id,f.geometry.coordinates,f.properties]).sort()]);}
export default function StartupMap({data,selectedCompany,onSelectCompany,onCloseCompany,filters,onAreaSummary,areaReset,visible=true}:Props){
  const outer=useRef<HTMLDivElement>(null),container=useRef<HTMLDivElement>(null),map=useRef<GLMap|null>(null),body=useRef<HTMLDivElement>(null);
  const latest=useRef(data);latest.current=data;
  const selectedRef=useRef(selectedCompany);selectedRef.current=selectedCompany;
  const selectionGroup=displayedSelection(data.offices,selectedCompany);
  const callbacks=useRef({onCloseCompany,onSelectCompany});callbacks.current={onCloseCompany,onSelectCompany};
  const lastFit=useRef(''),key=sourceKey(data);
  const [ready,setReady]=useState(false),[loaded,setLoaded]=useState(false),[error,setError]=useState('');
  const [basemap,setBasemap]=useState<Basemap>('streets'),styleRef=useRef<Basemap>('streets');
  const [view,setView]=useState({zoom:11.65,offices:0,street:true}),[tilted,setTilted]=useState(false),[help,setHelp]=useState(false),[area,setArea]=useState('');
  const appearance=useRef<HTMLDetailsElement>(null);
  const [launcherTarget,setLauncherTarget]=useState<HTMLDivElement|null>(null);
  const [hub,setHub]=useState<MapHub|null>(null),[place,setPlace]=useState<MapCompany[]>([]);
  const [spread,setSpread]=useState<{companies:MapCompany[];anchor:[number,number]}|null>(null);
  const [hover,setHover]=useState<{name:string;label:string;x:number;y:number}|null>(null);
  const [shareMessage,setShareMessage]=useState('');
  const [details,setDetails]=useState<CompanyDetail|null>(null),[detailError,setDetailError]=useState(false);
  const selectedSlug=selectedCompany?.slug;
  const drawing=useRef(false);
  useEffect(()=>{
    let disposed=false,instance:GLMap|undefined,observer:ResizeObserver|undefined,removeKeys:(()=>void)|undefined,removeClock:(()=>void)|undefined,removeCredits:(()=>void)|undefined;
    let clockStyle=automaticBasemap();styleRef.current=clockStyle;setBasemap(clockStyle);
    loadMapLibrary().then(gl=>{
      if(disposed||!container.current)return;
      const currentClock=automaticBasemap();if(currentClock!==clockStyle){clockStyle=currentClock;styleRef.current=currentClock;setBasemap(currentClock);}
      instance=new gl.Map({container:container.current,style:STYLES[styleRef.current].url,transformRequest:url=>({url:localBasemapRequest(url)}),center:[77.637,12.971],zoom:11.65,minZoom:BENGALURU_MIN_ZOOM,maxBounds:BENGALURU_VIEW_BOUNDS,renderWorldCopies:false,maxZoom:styleRef.current==='satellite'?SATELLITE_MAX_ZOOM:19,maxPitch:styleRef.current==='satellite'?0:60,cooperativeGestures:false,keyboard:true,dragPan:{linearity:.3,deceleration:2500,maxSpeed:1400},fadeDuration:180,pixelRatio:Math.min(window.devicePixelRatio,2),maxTileCacheZoomLevels:4,attributionControl:{compact:true}});
      map.current=instance;instance.scrollZoom.setWheelZoomRate(1/450);instance.scrollZoom.setZoomRate(1/85);
      instance.addControl(new gl.NavigationControl({showCompass:true,visualizePitch:true}),'top-right');
      if(outer.current)instance.addControl(new gl.FullscreenControl({container:outer.current}),'top-right');
      instance.addControl(new FixedDistanceScale(),'bottom-right');
      const credits=container.current.querySelector<HTMLDetailsElement>('.maplibregl-ctrl-attrib');if(credits)removeCredits=hoverMapCredits(credits);
      const canvas=instance.getCanvas();canvas.dataset.mapInstance=crypto.randomUUID();canvas.setAttribute('aria-label','Startup map. Arrow keys pan; plus and minus zoom. Press question mark for all controls.');canvas.setAttribute('aria-describedby','map-keyboard-help');
      const keys=(event:KeyboardEvent)=>{if(drawing.current)return;if(event.key==='Home'){event.preventDefault();startView(instance!,latest.current,true);}else if(event.key==='0'){event.preventDefault();instance!.easeTo({bearing:0,pitch:0,duration:duration(350)});}else if(event.key==='?'){event.preventDefault();setHelp(value=>!value);}};
      canvas.addEventListener('keydown',keys);removeKeys=()=>canvas.removeEventListener('keydown',keys);
      startView(instance,latest.current);lastFit.current=sourceKey(latest.current);
      const updateView=()=>{if(disposed||!instance)return;const n=latest.current.offices.filter(c=>c.office&&instance!.getBounds().contains([c.office.longitude,c.office.latitude])).length;setView({zoom:Number(instance.getZoom().toFixed(1)),offices:n,street:instance.getZoom()>=9&&n>0});setTilted(instance.getPitch()>15);};
      instance.on('moveend',updateView);instance.on('movestart',()=>{setHover(null);setSpread(null);});updateView();
      let layoutSize={width:container.current.clientWidth,height:container.current.clientHeight};
      instance.on('resize',()=>{
        if(!instance||outer.current?.closest('[hidden]'))return;
        const width=instance.getContainer().clientWidth,height=instance.getContainer().clientHeight;
        if(!width||!height)return;
        const changed=width!==layoutSize.width||height!==layoutSize.height;layoutSize={width,height};
        const selected=selectedRef.current;
        if(changed&&!drawing.current&&selected?.office)focusOffice(instance,selected,displayedSelection(latest.current.offices,selected),false);
      });
      observer=new ResizeObserver(()=>instance?.resize());observer.observe(container.current);
      instance.on('error',()=>{if(!disposed&&!instance?.isStyleLoaded())setError('Some map details could not load. Your company directory is still available.');});
      instance.on('load',()=>{if(!disposed){const credits=container.current?.querySelector<HTMLDetailsElement>('.maplibregl-ctrl-attrib');if(credits){credits.open=false;credits.classList.remove('maplibregl-compact-show');}setLoaded(true);setError('');}});
      instance.on('idle',()=>{if(!disposed&&instance?.isStyleLoaded()){setLoaded(true);setError('');}});
      instance.on('style.load',()=>{
        if(disposed||!instance)return;
        // Keep roads, parks, water, POIs and building detail from the actual basemap.
        const dark=styleRef.current==='dark',highContrast=dark||styleRef.current==='satellite';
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
        instance.addSource('offices',{type:'geojson',attribution:'Office points: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> and company-published sources',data:{type:'FeatureCollection',features:unselectedFeatures(latest.current,selectedRef.current)},...OFFICE_CLUSTER_OPTIONS});
        instance.addLayer({id:'office-clusters',type:'circle',source:'offices',filter:['has','point_count'],minzoom:8,paint:{'circle-color':'#ffe277','circle-stroke-color':'#17191e','circle-stroke-width':2,'circle-radius':['step',['get','point_count'],18,10,23,30,27]}});
        instance.addLayer({id:'office-cluster-counts',type:'symbol',source:'offices',filter:['has','point_count'],minzoom:8,layout:{'text-field':['to-string',['get','point_count']],'text-font':['Noto Sans Bold'],'text-size':13,'text-allow-overlap':true},paint:{'text-color':'#17191e'}});
        instance.addLayer({id:'office-pins',type:'circle',source:'offices',filter:['!', ['has','point_count']],minzoom:8,paint:{'circle-color':['get','color'],'circle-radius':['interpolate',['linear'],['zoom'],9,9,12,13],'circle-stroke-color':'#ffffff','circle-stroke-width':2.5,'circle-opacity':['case',['boolean',['get','approximate'],false],0.65,1]}});
        instance.addLayer({id:'office-initials',type:'symbol',source:'offices',filter:['!', ['has','point_count']],minzoom:10,layout:{'text-field':['get','initials'],'text-font':['Noto Sans Bold'],'text-size':10,'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':'#ffffff'}});
        instance.addLayer({id:'office-labels',type:'symbol',source:'offices',filter:['!', ['has','point_count']],minzoom:12,layout:{'text-field':['get','name'],'text-font':['Noto Sans Bold'],'text-size':12,'text-anchor':'top','text-offset':[0,1.35],'text-variable-anchor':['top','bottom','left','right'],'text-radial-offset':1.4},paint:{'text-color':highContrast?'#ffffff':'#202127','text-halo-color':highContrast?'#171924':'#ffffff','text-halo-width':2}});
        instance.addSource('selected-office',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
        instance.addLayer({id:'selected-office-ring',type:'circle',source:'selected-office',paint:{'circle-radius':21,'circle-color':'#ffe277','circle-opacity':.12,'circle-stroke-color':highContrast?'#ffe277':'#17191e','circle-stroke-width':3}});
        setReady(true);setError('');updateView();
      });
      const interactive=['office-pins','office-initials','office-labels','office-clusters','office-cluster-counts','hubs'];
      for(const layer of interactive){instance.on('mouseenter',layer,event=>{instance!.getCanvas().style.cursor='pointer';const f=event.features?.[0];if(f?.geometry.type!=='Point')return;const p=instance!.project(f.geometry.coordinates as [number,number]),company=latest.current.offices.find(c=>c.slug===f.properties.slug);setHover({name:company?.name??(f.properties.city?`${f.properties.city} · ${f.properties.company_count}`:`${f.properties.point_count??f.properties.company_count} companies`),label:company?.office?.precision==='locality'?`Approximate · ${company.office.place_name}`:company?.office?.place_name??(f.properties.hub_id?'Approximate city centre':'Click to explore this cluster'),x:p.x,y:p.y});});instance.on('mouseleave',layer,()=>{instance!.getCanvas().style.cursor='';setHover(null);});}
      instance.on('click',['office-pins','office-initials','office-labels'],event=>{
        if(!instance||drawing.current)return;setHover(null);setHub(null);
        const rendered=instance.queryRenderedFeatures([[event.point.x-8,event.point.y-8],[event.point.x+8,event.point.y+8]],{layers:['office-pins']});
        const slugs=new Set(rendered.map(f=>f.properties.slug));if(event.features?.[0])slugs.add(event.features[0].properties.slug);
        const companies=latest.current.offices.filter(c=>slugs.has(c.slug));
        if(companies.length>MAX_SPREAD_COMPANIES){callbacks.current.onCloseCompany();setSpread(null);setPlace(companies);}else if(companies.length>1){callbacks.current.onCloseCompany();setPlace([]);const office=companies[0].office!;setSpread({companies,anchor:[office.longitude,office.latitude]});}else if(companies[0]){setPlace([]);callbacks.current.onSelectCompany(companies[0]);}
      });
      instance.on('click','office-clusters',async event=>{
        const f=event.features?.[0];if(!f||!instance||drawing.current)return;
        try{
          const source=instance.getSource('offices') as GeoJSONSource,leaves=await source.getClusterLeaves(Number(f.properties.cluster_id),100,0);
          if(disposed)return;const positions=new Set(leaves.map(leaf=>JSON.stringify(leaf.geometry)));
          const slugs=new Set(leaves.map(leaf=>leaf.properties?.slug)),companies=latest.current.offices.filter(c=>slugs.has(c.slug));
          const zoom=await source.getClusterExpansionZoom(Number(f.properties.cluster_id));
          if(disposed||f.geometry.type!=='Point')return;
          // Shared buildings and inseparable points stay a cluster at every zoom.
          // One click fans them out in screen space, without fabricating office points.
          if((positions.size===1||zoom>=instance.getMaxZoom())&&companies.length===Number(f.properties.point_count)){
            callbacks.current.onCloseCompany();setHub(null);
            if(companies.length>MAX_SPREAD_COMPANIES){setSpread(null);setPlace(companies);}
            else{setPlace([]);setSpread({companies,anchor:f.geometry.coordinates as [number,number]});}
            return;
          }
          if(styleRef.current==='satellite'&&zoom>SATELLITE_MAX_ZOOM)changeStyle('streets');
          if(leaves.length<=8){
            const points=leaves.flatMap(leaf=>leaf.geometry.type==='Point'?[leaf.geometry.coordinates]:[]);
            instance.fitBounds([Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],{absolutePadding:true,padding:85,maxZoom:19,pitch:0,bearing:0,duration:duration(500)});
          }else instance.easeTo({center:f.geometry.coordinates as [number,number],zoom:Math.min(zoom+.65,19),padding:{top:0,bottom:0,left:0,right:0},duration:duration(500)});
        }catch{/* A navigation can remove a source during expansion. */}
      });
      instance.on('click','hubs',async event=>{
        const f=event.features?.[0];if(!f||!instance||drawing.current)return;
        if(f.properties.cluster){try{const zoom=await(instance.getSource('startups') as GeoJSONSource).getClusterExpansionZoom(Number(f.properties.cluster_id));if(!disposed&&f.geometry.type==='Point')instance.easeTo({center:f.geometry.coordinates as [number,number],zoom,duration:duration(500)});}catch{}return;}
        const city=latest.current.hubs.find(h=>h.id===f.properties.hub_id);if(!city||instance.getZoom()>=9&&f.properties.has_offices)return;
        callbacks.current.onCloseCompany();setPlace([]);const located=latest.current.offices.filter(c=>c.hub_id===city.id);if(located.length){setHub(null);fitOffices(instance,located);}else setHub(city);
      });
      // Manual choices last until the next day/night boundary.
      const syncClock=()=>{const next=automaticBasemap();if(disposed||!instance||drawing.current||next===clockStyle)return;clockStyle=next;styleRef.current=next;setBasemap(next);instance.setMaxZoom(19);instance.setMaxPitch(60);setReady(false);setLoaded(false);instance.setStyle(STYLES[next].url,{diff:false});};
      const timer=setInterval(syncClock,60000);document.addEventListener('visibilitychange',syncClock);window.addEventListener('focus',syncClock);
      removeClock=()=>{clearInterval(timer);document.removeEventListener('visibilitychange',syncClock);window.removeEventListener('focus',syncClock);};
    }).catch(()=>{if(!disposed)setError('The interactive map could not start. Company profiles remain available in the directory.');});
    return()=>{disposed=true;removeClock?.();removeCredits?.();removeKeys?.();observer?.disconnect();map.current=null;instance?.remove();};
  },[]);
  useEffect(()=>{
    const instance=map.current;if(!ready||!instance)return;
    (instance.getSource('startups') as GeoJSONSource|undefined)?.setData({type:'FeatureCollection',features:data.features});
    (instance.getSource('offices') as GeoJSONSource|undefined)?.setData({type:'FeatureCollection',features:unselectedFeatures(data,selectedCompany)});
    if(lastFit.current!==key){setHub(null);setPlace([]);setSpread(null);setArea('');startView(instance,data,true);lastFit.current=key;}
  },[key,ready,selectedSlug]);
  useEffect(()=>{
    const instance=map.current;if(!ready||!instance)return;
    const office=selectedCompany?.office;if(selectedCompany){setHub(null);setPlace([]);setSpread(null);}
    (instance.getSource('selected-office') as GeoJSONSource|undefined)?.setData({type:'FeatureCollection',features:office?[{type:'Feature',geometry:{type:'Point',coordinates:[office.longitude,office.latitude]},properties:{}}]:[]});
    if(office)focusOffice(instance,selectedCompany!,displayedSelection(data.offices,selectedCompany));
  },[selectedCompany,ready]);
  useEffect(()=>{
    setShareMessage('');setDetails(null);setDetailError(false);if(!selectedSlug)return;
    const controller=new AbortController();fetch(`/api/companies/${encodeURIComponent(selectedSlug)}`,{signal:controller.signal}).then(async response=>{if(!response.ok)throw new Error();const payload=await response.json();if(!controller.signal.aborted)setDetails({...payload.company,linked_news:payload.news,job_summary:payload.jobs});}).catch(()=>{if(!controller.signal.aborted)setDetailError(true);});return()=>controller.abort();
  },[selectedSlug]);
  useEffect(()=>{if(body.current)body.current.scrollTop=0;},[selectedSlug,place,hub?.id]);
  function dismiss(){onCloseCompany();setHub(null);setPlace([]);setSpread(null);setHover(null);}
  useEffect(()=>{if(!visible)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape'){dismiss();setHelp(false);if(appearance.current)appearance.current.open=false;}};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close);},[onCloseCompany,visible]);
  function changeStyle(next:Basemap){if(next===styleRef.current)return;setBasemap(next);styleRef.current=next;setReady(false);setLoaded(false);const instance=map.current;if(instance){instance.setMaxZoom(next==='satellite'?SATELLITE_MAX_ZOOM:19);instance.setMaxPitch(next==='satellite'?0:60);instance.setStyle(STYLES[next].url,{diff:false});}}
  function areaView(name:string){dismiss();setArea(name);if(!map.current)return;const chosen=areas.find(a=>a.name===name);if(chosen)fitOffices(map.current,data.offices.filter(c=>c.office&&chosen.match.test(c.office.address)));else startView(map.current,data,true);}
  const officeMode=view.street&&data.offices.length>0;
  const availableAreas=areas.filter(a=>data.offices.some(c=>c.office&&a.match.test(c.office.address)));
  const spotlight=selectedCompany||hub||place.length>0;
  return <div ref={outer} className="startup-atlas atlas-v2" data-map-ready={loaded} data-map-zoom={view.zoom} data-office-view={officeMode} data-basemap={basemap}>
    <div ref={container} className="map-canvas"/>
    {!loaded&&!error&&<div className="map-boot" role="status"><span className="boot-mark"><Icon name="globe" size={32}/></span><strong>Opening your city guide.</strong><span>Streets, neighbourhoods and the companies building here.</span></div>}
    <div className="atlas-toolbar"><div className="atlas-location-tools">{availableAreas.length>0&&<label className="neighbourhood-control" htmlFor="map-area"><span>Explore the city</span><SearchSelect><select aria-label="Bengaluru neighbourhoods" id="map-area" value={area} onChange={e=>areaView(e.target.value)}><option value="">Bengaluru neighbourhoods</option>{availableAreas.map(a=><option key={a.name}>{a.name}</option>)}</select></SearchSelect></label>}</div></div>
    <div className="atlas-action-stack"><button className="map-tool" aria-label="Fit all office locations" title="Fit all office locations" onClick={()=>{dismiss();setArea('');if(map.current){if(data.offices.length)fitOffices(map.current,data.offices);else startView(map.current,data,true);}}}><Icon name="reset" size={18}/><span>Fit</span></button><button className={`map-tool${tilted?' is-active':''}`} aria-label="Toggle 3D map view" disabled={basemap==='satellite'} aria-pressed={tilted} onClick={()=>map.current?.easeTo({pitch:tilted?0:45,duration:duration(450)})}><span className="map-tool-text">3D</span></button><button className={`map-tool${help?' is-active':''}`} aria-label="Map keyboard controls" aria-expanded={help} onClick={()=>setHelp(!help)}><span className="map-tool-text">?</span></button></div>
    {hover&&!spotlight&&!spread&&<div className="map-hover-card" style={{left:Math.max(12,Math.min(hover.x-90,(container.current?.clientWidth??400)-215)),top:Math.max(75,hover.y-80)}}><strong>{hover.name}</strong><span>{hover.label}</span></div>}
    {selectionGroup.length>0&&map.current&&loaded&&<SelectedOfficeBubbles instance={map.current} companies={selectionGroup} selectedSlug={selectedCompany!.slug} onSelect={onSelectCompany} onClose={dismiss}/>}
    {spread&&!selectedCompany&&map.current&&<CompanyBubbleSpread companies={spread.companies} anchor={map.current.project(spread.anchor)} width={container.current?.clientWidth??400} height={container.current?.clientHeight??400} onClose={()=>setSpread(null)} onSelect={company=>{setSpread(null);onSelectCompany(company);}}/>}
    {error&&<div role="status" className="map-error"><p>{error}</p><button onClick={()=>{setError('');setReady(false);setLoaded(false);map.current?.setStyle(STYLES[basemap].url,{diff:false});}}>Retry basemap</button></div>}
    {spotlight&&<section className="map-inspector" tabIndex={-1} aria-label={selectedCompany?`${selectedCompany.name} company details`:place.length?'Companies at this location':`${hub!.name} city hub`}><div className="inspector-heading"><span>{selectedCompany?'ON THE MAP':place.length?'SHARED OFFICE LOCATION':'CITY OVERVIEW'}</span><button className="icon-button" aria-label="Close map details" onClick={dismiss}><Icon name="close" size={16}/></button></div><div ref={body} className="inspector-content">{selectedCompany?<><div className="inspector-company"><CompanyMark slug={selectedCompany.slug} name={selectedCompany.name}/><div><h2>{selectedCompany.name}</h2><p><Icon name="pin" size={14}/>{selectedCompany.office?.city??selectedCompany.city}</p></div></div><span className="sector-badge" style={{borderColor:sectorStyle(selectedCompany.sector).color}}>{selectedCompany.sector??'Sector not reported'}</span>
      {selectedCompany.description&&<p className="inspector-description">{selectedCompany.description}</p>}{selectedCompany.founders.length>0&&<div className="inspector-founders"><span>FOUNDERS</span><p>{selectedCompany.founders.join(' · ')}</p></div>}<InspectorSignals details={details?.slug===selectedCompany.slug?details:null}/>{selectedCompany.office?<div className="office-evidence"><span className="office-badge">{officeKindLabel[selectedCompany.office.kind]} · {officePrecisionLabel[selectedCompany.office.precision]}</span><h3>{selectedCompany.office.place_name}</h3><details className="inspector-office-details"><summary>Office address & sources</summary><p>{selectedCompany.office.address}</p><small>Source identifies {selectedCompany.office.entity_name}</small><small>Source checked {displayDate(selectedCompany.office.checked_on)}</small><p className="office-context">{officeAccuracyLabel(selectedCompany.office)}</p><div><a href={selectedCompany.office.address_source_url} target="_blank" rel="noreferrer">Address source</a><a href={selectedCompany.office.coordinate_source_url} target="_blank" rel="noreferrer">Location source</a></div>{selectedCompany.reported_city&&selectedCompany.reported_city!==selectedCompany.office.city&&<small>Funding archive HQ label: {selectedCompany.reported_city}. The office above is sourced separately.</small>}</details></div>:<p className="accuracy-note"><Icon name="pin" size={14}/>Office address not located yet. This record has a city label only and is not placed at a guessed street location.</p>}
      {details?.slug===selectedCompany.slug?<>{details.directory_profile&&<div className="inspector-directory"><div className="company-tags">{details.directory_profile.tags.map(t=><a key={t.label} href={t.source_url} target="_blank" rel="noreferrer">{t.label}</a>)}</div>{details.directory_profile.headquarters&&<p>Global HQ: {details.directory_profile.headquarters.city}, {details.directory_profile.headquarters.country}</p>}{details.directory_profile.careers&&<a href={details.directory_profile.careers.url} target="_blank" rel="noreferrer">Explore careers</a>}</div>}{details.rounds.length?<><div className="inspector-funding"><div><span>Tracked funding</span><strong title={details.tracked_amount_usd?formatUsd(details.tracked_amount_usd):'Undisclosed'}>{compactUsd(details.tracked_amount_usd)}</strong></div><div><span>Events</span><strong>{details.rounds.length}</strong></div></div><p className="inspector-date">Latest announcement · {displayDate(details.latest_announced_on)}</p></>:<p className="inspector-date">Funding history is not tracked yet. This company was reviewed independently of funding.</p>}</>:<p className="inspector-date" role="status">{detailError?'Company summary unavailable. Open the profile for sources.':'Loading company details…'}</p>}</>:<><h2 className="city-inspector-title">{place.length?place[0].office?.place_name:hub!.name}</h2><p className="city-inspector-count"><strong>{place.length||hub!.company_count}</strong> companies{place.length?' at this location':' in this cohort'}</p><div className="hub-companies">{(place.length?place:hub!.companies).map(c=><button key={c.slug} onClick={()=>{setPlace([]);onSelectCompany(c);}}><span className="mini-monogram" style={{background:companyColor(c.name)}}>{companyInitials(c.name)}</span><span>{c.name}<small>{c.office?officeKindLabel[c.office.kind]:c.sector??'City-level record'}</small></span><Icon name="pin" size={15}/></button>)}</div><p className="inspector-date">{place.length?'Companies share this map point. Check each location’s precision and sources.':'City totals describe the source cohort; they do not establish exact offices.'}</p></>}</div>{selectedCompany&&<div className="inspector-actions"><button type="button" className="map-share-link" onClick={async()=>{try{await navigator.clipboard.writeText(window.location.href);setShareMessage('Map link copied');}catch{setShareMessage('Copy the browser address to share');}}}>Share this view</button>{shareMessage&&<small role="status">{shareMessage}</small>}<Link href={`/company/${selectedCompany.slug}`} className="button-link">Company profile & sources</Link></div>}</section>}
    {basemap==='satellite'&&<div className="satellite-vintage"><Link href="/sources#satellite-imagery">2016 imagery · Not live</Link>{view.zoom>=SATELLITE_MAX_ZOOM-.1&&<button onClick={()=>{changeStyle('streets');map.current?.easeTo({zoom:15,duration:duration(400)});}}>Detail limit · Open Streets</button>}</div>}
    <AreaExplorer launcherTarget={launcherTarget} active={visible} resetToken={areaReset} instance={ready&&loaded?map.current:null} filters={filters} obscured={Boolean(spotlight)} onOpen={()=>{dismiss();setHelp(false);if(appearance.current)appearance.current.open=false;}} onDrawing={value=>{drawing.current=value;}} onSummary={onAreaSummary}/>
    <div className="map-footer-actions"><details ref={appearance} className="map-appearance"><summary aria-label="Map appearance"><ViewEye active={visible}/><span>{STYLES[basemap].name}</span><Icon name="chevron" size={13}/></summary><div className="appearance-options" role="group" aria-label="Map appearance">{(Object.keys(STYLES) as Basemap[]).map(style=><button key={style} className={basemap===style?'is-active':''} aria-pressed={basemap===style} onClick={()=>{changeStyle(style);if(appearance.current)appearance.current.open=false;}}><i className={`style-swatch ${style}`} aria-hidden="true"/>{STYLES[style].name}{basemap===style&&<Icon name="check" size={14}/>}</button>)}</div></details><div className="area-launch-slot" ref={setLauncherTarget}/></div>
    <MapCoverage directoryHref={"/directory?"+new URLSearchParams(Object.entries({...filters,offset:0}).filter(([,v])=>v!=='').map(([k,v])=>[k,String(v)]))} inView={view.offices} approximate={data.offices.filter(company=>company.office?.precision==='locality').length} offices={data.offices.length} records={data.matched_companies} visible={visible} onFit={()=>{dismiss();setArea('');if(map.current&&data.offices.length)fitOffices(map.current,data.offices);}}/>
    <div id="map-keyboard-help" className={help?'map-keyboard-panel':'sr-only'}><strong>Make yourself at home.</strong><p>Click the map to focus it, then use:</p><dl><div><dt><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd></dt><dd>Pan</dd></div><div><dt><kbd>+</kbd><kbd>−</kbd></dt><dd>Zoom</dd></div><div><dt><kbd>Shift</kbd> + arrows</dt><dd>Rotate / tilt</dd></div><div><dt><kbd>Home</kbd></dt><dd>City view</dd></div><div><dt><kbd>0</kbd></dt><dd>North up, flat</dd></div><div><dt><kbd>Esc</kbd></dt><dd>Close details</dd></div></dl>{help&&<button onClick={()=>{setHelp(false);map.current?.getCanvas().focus();}}>Explore the map</button>}</div>
  </div>;
}

function InspectorSignals({details}:{details:CompanyDetail|null}){
  if(!details)return null;const jobs=details.job_summary;
  return <div className="inspector-signals">{jobs&&!jobs.stale&&jobs.india!==null&&jobs.india>0&&<Link className="inspector-jobs-link" href={`/company/${details.slug}#jobs`}>{jobs.india} India job postings · {jobs.bengaluru} include Bengaluru<small>Last checked {displayDate(jobs.checked_at)}</small></Link>}{!!details.linked_news?.length&&<div className="inspector-news"><span>LATEST COVERAGE</span>{details.linked_news.slice(0,2).map(item=><a key={item.id} href={item.url} target="_blank" rel="noreferrer"><small>{item.source_name} · {displayDate(item.published_at)}</small><strong>{item.title}</strong></a>)}</div>}</div>;
}

function CompanyBubbleSpread({companies,anchor,width,height,onClose,onSelect,selectedSlug}:{companies:MapCompany[];anchor:{x:number;y:number};width:number;height:number;onClose:()=>void;onSelect:(company:MapCompany)=>void;selectedSlug?:string}){
  const positions=companies.length===1?[anchor]:spreadCompanyBubbles(anchor,companies.length,width,height);
  return <div className={`company-bubble-spread${selectedSlug?' is-selection':''}`} role="group" aria-label={selectedSlug?'Selected office companies':'Companies in this cluster'}><svg className="bubble-legs" width={width} height={height} aria-hidden="true">{positions.map((p,i)=><line key={companies[i].slug} x1={anchor.x} y1={anchor.y} x2={p.x} y2={p.y}/>)}</svg>{companies.map((company,i)=><button key={company.slug} data-sound="interaction.tap" className={`spread-company${selectedSlug===company.slug?' is-selected':''}`} aria-pressed={selectedSlug===company.slug} aria-label={`Explore ${company.name}`} title={company.name} style={{left:positions[i].x,top:positions[i].y}} onClick={()=>onSelect(company)}><span style={{background:companyColor(company.name)}}>{companyInitials(company.name)}</span><strong>{company.name}</strong></button>)}{!selectedSlug&&<div className="spread-caption"><span>Separate companies · sourced locations unchanged</span><button aria-label="Close company cluster" onClick={onClose}><Icon name="close" size={14}/></button></div>}</div>;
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
