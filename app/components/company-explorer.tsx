'use client';
import SearchSelect from './search-select';
import {companyFieldLabels} from '@/domain/company-field-options';
import {useEffect,useMemo,useRef,useState,useSyncExternalStore,useTransition,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import StartupMap from './startup-map';
import NewsTicker from './news-ticker';
import CompanySearch from './company-search';
import AdvancedFilters from './advanced-filters';
import CompanyMark from './company-mark';
import CompanyRecordBadges from './company-record-badges';
import type {SearchCompany} from '@/domain/company-search';
import type {CompanyFilters,CompanyRow} from '@/domain/archive-queries';
import type {MapCompany,StartupMapPayload} from '@/domain/startup-map';
import type {NewsItem} from '@/domain/news';
import {officePrecisionLabel} from '@/domain/office-labels';
import {mapCompanyRow} from '@/domain/map-directory';
import {compactUsd,displayDate} from '@/domain/presentation';
import {formatUsd} from '@/domain/money';
import {Icon} from './icons';
import {selectedCompanySlug,companySelectionUrl} from '@/domain/selection-url';
import type {AreaSummary} from '@/domain/area-summary';

const mobileSearchLayout='(max-width:760px)';
function subscribeToMobileLayout(update:()=>void){
  const query=window.matchMedia(mobileSearchLayout);
  query.addEventListener('change',update);
  return ()=>query.removeEventListener('change',update);
}

export interface ExplorerProps {metro?:{id:string;name:string;short:string};metros?:{id:string;name:string;short:string;offices:number}[];directoryCities?:{name:string;count:number}[];companies:CompanyRow[];total:number;filters:CompanyFilters;options:{cities:string[];sectors:string[];stages:string[];facts?:Record<string,{value:string;count:number}[]>};mapData:StartupMapPayload|null;indiaPins?:number;headlines:NewsItem[];searchCompanies:SearchCompany[];mode:string;error:string|null}
// URL of the full page load that mounted the workspace (see chooseMetro).
let documentUrl:string|null=null;
export default function CompanyExplorer({directoryCities,indiaPins,companies,total,filters,options,mapData,headlines,searchCompanies,mode,error,metro,metros,active=true}:ExplorerProps & {active?:boolean}) {
  const metroInfo=metro??{id:'bengaluru',name:'Bengaluru',short:'BLR'};
  const filterDialog=useRef<HTMLDialogElement>(null);
  const mobile=useSyncExternalStore(subscribeToMobileLayout,()=>window.matchMedia(mobileSearchLayout).matches,()=>false);
  const [searchOpen,setSearchOpen]=useState<boolean|null>(null);
  const panelOpen=searchOpen??!mobile;
  const searchToggle=useRef<HTMLButtonElement>(null);
  // On wider screens the search panel slides over the map instead of resizing it, so the map never re-lays out mid-animation.
  const searchPanel=useRef<HTMLElement>(null),[panelWidth,setPanelWidth]=useState(0);
  useEffect(()=>{const panel=searchPanel.current;if(!panel)return;const measure=()=>setPanelWidth(panel.offsetWidth);measure();const observer=new ResizeObserver(measure);observer.observe(panel);return()=>observer.disconnect();},[]);
  const panelInset=panelOpen&&!mobile?panelWidth:0;
  const router=useRouter(),[pending,startTransition]=useTransition();
  useEffect(()=>{if(documentUrl===null)documentUrl=window.location.pathname+window.location.search;},[]);
  const [selected,setSelected]=useState<MapCompany|null>(null);
  const [areaSummary,setAreaSummary]=useState<AreaSummary|null>(null),[areaReset,setAreaReset]=useState(0);
  function clearArea(){setAreaSummary(null);setAreaReset(value=>value+1);}
  const [locatedOnly,setLocatedOnly]=useState(Boolean(mapData)&&!filters.q&&!filters.tag&&!filters.rules&&!filters.geo_scope&&!filters.has);
  const officeLookup=useMemo(()=>new Map(mapData?.offices.map(company=>[company.slug,company])??[]),[mapData]);
  const officeRows=useMemo(()=>mapData?.offices.flatMap(company=>{const row=mapCompanyRow(company);return row?[row]:[];})??[],[mapData]);
  const areaSlugs=areaSummary?new Set(areaSummary.companies.map(c=>c.slug)):null;
  const visibleCompanies=areaSlugs?officeRows.filter(c=>areaSlugs.has(c.slug)):locatedOnly&&mapData?officeRows:companies,visibleTotal=areaSummary?areaSummary.companies.length:locatedOnly&&mapData?officeRows.length:total;
  const list=useRef<HTMLDivElement>(null),form=useRef<HTMLFormElement>(null);
  const filterKey=JSON.stringify(filters);
  useEffect(()=>{if(!active)filterDialog.current?.close();},[active]);
  useEffect(()=>{setSelected(null);setAreaSummary(null);if(filters.q||filters.tag||filters.rules||filters.geo_scope||filters.has)setLocatedOnly(false);if(list.current)list.current.scrollTop=0;},[filterKey]);
  function selectCompany(company:MapCompany|null){setSelected(company);if(active&&window.location.pathname==='/'){const url=companySelectionUrl(window.location.href,company?.slug??null);if(url!==window.location.pathname+window.location.search+window.location.hash){if(company)window.history.pushState(null,'',url);else window.history.replaceState(null,'',url);}}}
  useEffect(()=>{if(!active)return;const restore=()=>{const slug=selectedCompanySlug(window.location.hash),known=mapData?.offices.find(c=>c.slug===slug)??mapData?.featured.find(c=>c.slug===slug),row=companies.find(c=>c.slug===slug);setSelected(known??(row?{slug:row.slug,name:row.brand_name,city:row.city??'Location not reported',sector:row.sector,hub_id:'',founders:row.founders??[],description:row.description??null}:null));};restore();window.addEventListener('popstate',restore);window.addEventListener('hashchange',restore);return()=>{window.removeEventListener('popstate',restore);window.removeEventListener('hashchange',restore);};},[active,filterKey,mapData,companies]);
  const params=(patch:Partial<CompanyFilters>)=>{const query=new URLSearchParams();for(const [key,value] of Object.entries({...filters,...patch}))if(value!==''||key==='city')query.set(key,String(value));return `/?${query}`;};
  function search(form:HTMLFormElement,name?:string){const query=new URLSearchParams();for(const [key,value] of new FormData(form))if(String(value).trim()||key==='city')query.set(key,String(value).trim());if(name!==undefined){if(name)query.set('q',name);else query.delete('q');}startTransition(()=>router.push(`/?${query}`,{scroll:false}));}
  // The city dropdown on the map is the only way to change city (#108). The camera flies there; filters start fresh.
  function chooseMetro(metroId:string,area?:string){
    const query=new URLSearchParams({metro:metroId});if(area)query.set('area',area);
    // The first page load's URL keeps an empty page payload in the router cache (its data came with the document), so a
    // city switch must never land on exactly that URL: add the (server-ignored) city label to make it distinct.
    if(`/?${query}`===documentUrl||(metroId==='bengaluru'&&!area&&documentUrl==='/'))query.set('city',metros?.find(m=>m.id===metroId)?.name??metroId);
    clearArea();setLocatedOnly(true);
    startTransition(()=>router.push(`/?${query}`,{scroll:false}));
  }
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();filterDialog.current?.close();search(event.currentTarget);}
  function explore(row:CompanyRow){if(mobile)setSearchOpen(false);const known=officeLookup.get(row.slug)??mapData?.featured.find(c=>c.slug===row.slug),hub=mapData?.hubs.find(h=>!!row.city&&h.reported_cities.includes(row.city));selectCompany(known??{slug:row.slug,name:row.brand_name,city:row.city??'Location not reported',sector:row.sector,hub_id:hub?.id??'',founders:row.founders??[],description:row.description??null});}
  useEffect(()=>{if(!active||!selected||selectedCompanySlug(window.location.hash)!==selected.slug||!window.matchMedia('(max-width:760px)').matches)return;requestAnimationFrame(()=>{
    const panel=document.querySelector<HTMLElement>('.home-workspace:not([hidden]) .atlas-panel');
    if(!panel)return;
    const header=document.querySelector('.home-workspace .site-header')?.getBoundingClientRect().height??84;
    window.scrollTo({top:Math.max(0,window.scrollY+panel.getBoundingClientRect().top-header),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    panel.querySelector<HTMLElement>('.map-inspector')?.focus({preventScroll:true});
  });},[active,selected?.slug]);
  const advanced=[filters.stage,filters.from,filters.to,filters.tag,filters.rules,filters.pin_precision,filters.geo_scope,filters.has];
  return <><main className="discovery-workspace" data-search-panel={panelOpen?'open':'closed'} onKeyDown={event=>{
    if(event.key==='Escape'&&panelOpen&&mobile&&event.currentTarget.querySelector('#map-company-search')?.contains(document.activeElement)&&!filterDialog.current?.open){
      setSearchOpen(false);searchToggle.current?.focus();
    }
  }}>
    <section ref={searchPanel} id="map-company-search" className="directory-panel" aria-label="Startup directory" inert={!panelOpen}>
      <div className="directory-heading">
        <p className="directory-count" aria-hidden="true"><span>{metroInfo.name}</span><span>{visibleTotal.toLocaleString('en-IN')} {areaSummary?'in area':locatedOnly&&mapData?'on the map':visibleTotal===1?'company':'companies'}</span></p>
        <h1>Explore companies</h1>
      </div>
      <form key={filterKey} ref={form} onSubmit={submit} role="search" className="directory-filters">
        <CompanySearch companies={searchCompanies} initialQuery={filters.q} filterCount={[filters.sector,...advanced].filter(Boolean).length} onOpenFilters={()=>filterDialog.current?.showModal()} onChoose={name=>{if(form.current)search(form.current,name);}}/>
        {metroInfo.id!=='bengaluru'&&<input type="hidden" name="metro" value={metroInfo.id}/>}{filters.status&&<input type="hidden" name="status" value={filters.status}/>}
        <dialog ref={filterDialog} className="filter-dialog" aria-labelledby="filters-title" onClick={event=>{if(event.target===event.currentTarget){const box=event.currentTarget.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)event.currentTarget.close();}}}>
          <div className="filter-dialog-heading"><div><span className="eyebrow">LISTED BHARAT · {metroInfo.name.toLocaleUpperCase('en')}</span><h2 id="filters-title">Find your companies</h2></div><button type="button" className="icon-button" aria-label="Close filters" onClick={()=>filterDialog.current?.close()}><Icon name="close" size={18}/></button></div>
          <div className="filter-dialog-grid">
            <div className="wide-field"><label htmlFor="office-view">Show</label><SearchSelect><select id="office-view" value={locatedOnly?'offices':'all'} onChange={event=>{clearArea();setLocatedOnly(event.target.value==='offices');}}><option value="offices">Sourced office locations</option><option value="all">All company records</option></select></SearchSelect></div>
            {metroInfo.id==='bengaluru'&&<label className="wide-field directory-scope-toggle"><input type="checkbox" name="geo_scope" value="bengaluru_metro_periphery" defaultChecked={Boolean(filters.geo_scope)}/> Edge of city only</label>}
            <div className="wide-field"><label htmlFor="pin-precision">Map location precision</label><SearchSelect><select id="pin-precision" name="pin_precision" defaultValue={filters.pin_precision}><option value="">All sourced locations</option><option value="precise">Building and campus points</option><option value="approximate">Approximate localities</option></select></SearchSelect></div>
            <div><label htmlFor="sector">Sector</label><SearchSelect><select id="sector" name="sector" defaultValue={filters.sector}><option value="">All sectors</option>{options.sectors.map(sector=><option key={sector}>{sector}</option>)}</select></SearchSelect></div>
            <div><label htmlFor="directory-sort">Sort companies</label><SearchSelect><select id="directory-sort" name="sort" defaultValue={filters.sort}><option value="name">A–Z</option><option value="recent">Latest funding</option><option value="funding">Most funded</option></select></SearchSelect></div>
            <div className="wide-field"><label htmlFor="map-company-field">Has information</label><SearchSelect><select id="map-company-field" name="has" defaultValue={filters.has}><option value="">Any field</option>{Object.entries(companyFieldLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></SearchSelect></div>
            <div className="wide-field"><label htmlFor="tag">Company signals</label><SearchSelect><select id="tag" name="tag" defaultValue={filters.tag}><option value="">All company records</option><option value="bootstrapped">Bootstrapped · sourced</option><option value="careers">Careers link available</option></select></SearchSelect></div>
            <div className="wide-field"><label htmlFor="stage">Funding stage</label><SearchSelect><select id="stage" name="stage" defaultValue={filters.stage}><option value="">All stages</option>{options.stages.map(stage=><option key={stage}>{stage}</option>)}</select></SearchSelect></div>
            <div><label htmlFor="from">Announced from</label><input id="from" name="from" type="date" defaultValue={filters.from}/></div><div><label htmlFor="to">Announced until</label><input id="to" name="to" type="date" defaultValue={filters.to}/></div>
            <p className="wide-field filter-help">Funding filters require matching events. Missing history remains unknown. City-only records have no office pin.</p>
          </div>
          <AdvancedFilters initial={filters.rules} options={options.facts??{}}/><div className="filter-dialog-actions"><Link href="/" onClick={()=>{setLocatedOnly(true);filterDialog.current?.close();}}>Reset filters</Link><button type="submit">Show companies</button></div>
        </dialog>
      </form>
      <span className="sr-only" role="status">{pending?'Updating companies':`${visibleTotal} companies`}</span>
      {(filters.q||filters.sector||filters.status||advanced.some(Boolean))&&<div className="active-filter-line"><span>Filtered results</span><Link href="/" scroll={false}>Clear</Link></div>}
      <>{areaSummary&&<div className="active-filter-line"><span>Selected map area</span><button className="clear-area-link" onClick={clearArea}>Clear area</button></div>}</>
      <div ref={list} className={`directory-scroll${pending?' is-pending':''}`} aria-busy={pending}>
        {error&&<div role="alert" className="inline-notice">{error}</div>}{mode==='demo'&&<div className="inline-notice">Synthetic test mode · fictional companies</div>}
        {visibleCompanies.map(company=><article key={company.slug} className={`directory-card${selected?.slug===company.slug?' is-selected':''}`}>
          <button className="company-card-select" type="button" data-sound="interaction.tap" aria-label={`Explore ${company.brand_name}`} aria-pressed={selected?.slug===company.slug} onClick={()=>explore(company)}>
            <div className="company-card-top"><CompanyMark slug={company.slug} name={company.brand_name}/><div><h2>{company.brand_name}</h2>{company.matched_name&&<p className="matched-name">Matched “{company.matched_name}”</p>}<p>{company.sector??'Sector not reported'}</p></div><span className="card-locate"><Icon name="pin" size={17}/></span></div>
            {company.description&&<p className="directory-description">{company.description}</p>}
            {!!company.founders?.length&&<p className="directory-founders"><span>Founded by</span> {company.founders.slice(0,2).join(' · ')}{company.founders.length>2?` +${company.founders.length-2}`:''}</p>}
            {!!company.tags?.length&&<div className="company-tags">{company.tags.map(tag=><span key={tag}>{tag}</span>)}</div>}
            <CompanyRecordBadges company={company}/>
            <div className="company-card-facts"><span><Icon name="pin" size={13}/>{officeLookup.get(company.slug)?.office?.city??company.city??'Location not reported'}<em hidden={locatedOnly} className={`office-badge${officeLookup.has(company.slug)?'':' is-city-only'}`}>{officeLookup.has(company.slug)?'Office located':'City only'}</em></span>{company.tracked_event_count>0&&<strong title={company.tracked_amount_usd?formatUsd(company.tracked_amount_usd):'Amount undisclosed'}>{compactUsd(company.tracked_amount_usd)}<span> tracked</span></strong>}</div>
            {locatedOnly&&officeLookup.get(company.slug)?.office&&<p className="directory-office-address">{officeLookup.get(company.slug)!.office!.place_name}<span>{officePrecisionLabel[officeLookup.get(company.slug)!.office!.precision]}</span></p>}
          </button>{company.jobs&&company.jobs.india>0&&<Link prefetch={false} className="card-job-signal" href={`/company/${company.slug}#jobs`}>{company.jobs.india} India job postings <span>{company.jobs.bengaluru} include Bengaluru</span></Link>}{company.latest_news&&<a className="card-news-update" href={company.latest_news.url} target="_blank" rel="noreferrer"><small>{company.latest_news.source_name} · {displayDate(company.latest_news.published_at)}</small><span>{company.latest_news.title}</span></a>}<div className="company-card-footer"><span>{company.tracked_event_count?`${company.tracked_event_count} funding ${company.tracked_event_count===1?'event':'events'} · ${displayDate(company.latest_announced_on)}`:'Funding history not tracked'}</span><div>{company.careers_url&&<a className="card-careers" href={company.careers_url} target="_blank" rel="noreferrer">Careers</a>}<Link prefetch={false} href={`/company/${company.slug}`} aria-label={`${company.brand_name} full profile`}><Icon name="external" size={14}/></Link></div></div>
        </article>)}
        {!pending&&!visibleCompanies.length&&<div className="directory-empty"><Icon name="search" size={34}/><h2>{locatedOnly?'No sourced offices here yet':'No startups found'}</h2><p>{locatedOnly?'Company records may still be available. Their addresses have not been resolved for this view.':'Try another name or broaden your filters.'}</p>{locatedOnly?<button onClick={()=>{clearArea();setLocatedOnly(false);}}>Browse all company records</button>:<Link className="button-link" href="/">Reset filters</Link>}</div>}
        {!areaSummary&&!locatedOnly&&total>0&&<nav className="directory-pagination" aria-label="Company pages"><span>{Math.min(filters.offset+1,total)}–{Math.min(filters.offset+filters.limit,total)} of {total.toLocaleString('en-IN')}</span><div>{filters.offset>0&&<Link href={params({offset:Math.max(0,filters.offset-filters.limit)})} scroll={false}>Previous</Link>}{filters.offset+filters.limit<total&&<Link href={params({offset:filters.offset+filters.limit})} scroll={false}>Next</Link>}</div></nav>}
      </div>
    </section>
    <section className="atlas-panel" aria-label={`${metroInfo.name} startup map`}><button
      type="button" ref={searchToggle} className="map-search-toggle"
      aria-expanded={panelOpen} aria-controls="map-company-search"
      aria-label={panelOpen?'Collapse company search':'Expand company search'}
      title={panelOpen?'Collapse company search':'Expand company search'}
      onClick={()=>{filterDialog.current?.close();setSearchOpen(!panelOpen);}}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 5v14"/><path className="search-toggle-arrow" d="m16 9-3 3 3 3"/>
      </svg>
    </button>{mapData?<StartupMap metros={metros} directoryCities={directoryCities} onChooseMetro={chooseMetro} panelInset={panelInset} coverage={{metro:metroInfo.name,metroPins:metros?.find(m=>m.id===metroInfo.id)?.offices??mapData.offices.length,indiaPins:indiaPins??mapData.offices.length}} visible={active} areaReset={areaReset} filters={filters} onAreaSummary={setAreaSummary} data={mapData} selectedCompany={selected} onSelectCompany={company=>selectCompany(officeLookup.get(company.slug)??company)} onCloseCompany={()=>selectCompany(null)}/>:<div className="map-boot"><Icon name="globe" size={40}/><h2>Map unavailable</h2><p>The company map is unavailable. The selected repository remains available in the directory.</p></div>}</section>
  </main>
  <NewsTicker items={headlines}/>
  </>;
}
