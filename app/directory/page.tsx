import SearchSelect from '../components/search-select';
import MetroScopeInfo from '../components/metro-scope-info';
import Link from 'next/link';
import Form from 'next/form';
import type {Metadata} from 'next';
import SiteHeader from '../components/site-header';
import DirectoryCards from '../components/directory-cards';
import {Icon} from '../components/icons';
import {catalog,universeSummary} from '@/lib/universe';
import {factOptions} from '@/domain/discovery-filters';
import {summarizeRows} from '@/domain/company-facts';
import AdvancedFilters from '../components/advanced-filters';
import SearchTools from '../components/search-tools';
import DirectoryFeedback from '../components/directory-feedback';
import {operatingStatuses,operatingStatusLabels} from '@/domain/company-lifecycle';
import {offices} from '@/lib/offices';
import {enrichDirectoryRows} from '@/lib/directory-signals';
import {archiveOptions,companyFiltersSchema,filterArchiveRows} from '@/domain/archive-queries';
import {directoryResults} from '@/domain/directory-query';
import {companyFieldLabels} from '@/domain/company-field-options';
import {compactUsd,displayDate} from '@/domain/presentation';
import {inCity,metroOf} from '@/domain/metros';
import {cityLabel} from '@/domain/city-names';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Company directory',description:'Search companies, sourced profiles and funding history, with or without a mapped office.'};
export default async function DirectoryPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const raw=await searchParams;
  const input=Object.fromEntries(Object.entries(raw).map(([key,value])=>[key,Array.isArray(value)?value[0]:value]));
  // The directory is national by default (#114); the map stays one metro at a time.
  const parsed=companyFiltersSchema.safeParse({...input,city:input.city??'',limit:24});
  const filters=parsed.success?parsed.data:companyFiltersSchema.parse({city:'',limit:24});
  const options=archiveOptions(catalog),mapped=new Set(offices.map(office=>office.company_slug));
  const rows=enrichDirectoryRows(filterArchiveRows(catalog,filters,offices));
  // Offices are stored per metro, so a city inside a metro (Gurugram) counts its companies' offices in that metro.
  const filterMetro=metroOf(filters.city);
  const cityOffices=filters.city?offices.filter(office=>inCity(office.city,filters.city)||(!!filterMetro&&office.city===filterMetro.name)):offices;
  const summary=summarizeRows(rows,cityOffices);
  const query=new URLSearchParams(Object.entries({...filters,offset:0}).filter(([key,value])=>value!==''||key==='city').map(([key,value])=>[key,String(value)])).toString();
  const results=directoryResults(rows,filters.offset,filters.limit);
  const pageUrl=(offset:number)=>{const params=new URLSearchParams();for(const [key,value] of Object.entries({...filters,offset}))if(value!==''||key==='city')params.set(key,String(value));return `/directory?${params}`;};
  const metro=metroOf(filters.city);
  const mapHref='/?'+new URLSearchParams([...new URLSearchParams(query)].filter(([key])=>key!=='city'&&key!=='offset').concat(metro?[['metro',metro.id]]:[])).toString();
  const pageCount=Math.ceil(results.total/filters.limit),current=Math.floor(results.offset/filters.limit);
  const pages=[...new Set([0,current-2,current-1,current,current+1,current+2,pageCount-1])].filter(n=>n>=0&&n<pageCount).sort((a,b)=>a-b);
  return <><SiteHeader active="directory"/><main className="catalog-page">
    <section className="catalog-intro"><div><p className="eyebrow">THE COMPANY FIELD GUIDE</p><h1>Companies, in detail.</h1><p>Search names, founders and what companies do. Explore the records beyond their place on the map.</p><p><DirectoryFeedback/> <small>via public GitHub issue</small></p></div><div className="catalog-tally"><strong>{results.total.toLocaleString('en-IN')}</strong><span>matching company records</span><small>{universeSummary.companies.toLocaleString('en-IN')} across all locations</small></div></section>
    <Form key={JSON.stringify(filters)} className="catalog-filters" action="/directory" role="search">
      <div className="catalog-search"><label htmlFor="catalog-query">Search companies</label><div><Icon name="search" size={20}/><input id="catalog-query" name="q" type="search" placeholder="Name, founder or product…" defaultValue={filters.q}/><button type="submit">Search</button></div></div>
      <div className="catalog-filter-grid">
        <label><span className="label-with-info">Location<MetroScopeInfo/></span><SearchSelect><select name="city" defaultValue={filters.city}><option value="">All locations</option>{options.cities.map(city=><option key={city}>{city}</option>)}</select></SearchSelect></label>
        <label>Sector<SearchSelect><select name="sector" defaultValue={filters.sector}><option value="">All sectors</option>{options.sectors.map(sector=><option key={sector}>{sector}</option>)}</select></SearchSelect></label>
        <label>Has information<SearchSelect><select name="has" defaultValue={filters.has}><option value="">Any field</option>{Object.entries(companyFieldLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></SearchSelect></label>
        <label>Sort by<SearchSelect><select name="sort" defaultValue={filters.sort}><option value="name">Name · A–Z</option><option value="recent">Latest funding</option><option value="funding">Tracked funding amount</option></select></SearchSelect></label>
        <label>Operating status<SearchSelect><select name="status" defaultValue={filters.status}><option value="">All statuses</option>{operatingStatuses.map(status=><option key={status} value={status}>{operatingStatusLabels[status]}</option>)}</select></SearchSelect></label>
        {(filters.city==='Bengaluru'||filters.geo_scope)&&<label className="directory-scope-toggle"><input type="checkbox" name="geo_scope" value="bengaluru_metro_periphery" defaultChecked={Boolean(filters.geo_scope)}/> Edge of city only</label>}
      </div>
      {filters.status==='active'&&<p className="muted">Includes records with no documented operating change. Current operations may be unconfirmed.</p>}
      {filters.status==='shut_down'&&<p className="muted">Includes companies listed as inactive by their accelerator.</p>}
      <details className="catalog-more-filters" open={!!(filters.stage||filters.tag||filters.from||filters.to||filters.pin_precision)}><summary>More filters</summary><div className="catalog-filter-grid">
        <label>Map location precision<SearchSelect><select name="pin_precision" defaultValue={filters.pin_precision}><option value="">Any precision</option><option value="precise">Building and campus points</option><option value="approximate">Approximate localities</option></select></SearchSelect></label>
        <label>Company signal<SearchSelect><select name="tag" defaultValue={filters.tag}><option value="">Any signal</option><option value="careers">Sourced careers link</option><option value="bootstrapped">Bootstrapped · sourced</option></select></SearchSelect></label>
        <label>Funding stage<SearchSelect><select name="stage" defaultValue={filters.stage}><option value="">Any tracked stage</option>{options.stages.map(stage=><option key={stage}>{stage}</option>)}</select></SearchSelect></label>
        <label>Announced from<input type="date" name="from" defaultValue={filters.from}/></label><label>Announced until<input type="date" name="to" defaultValue={filters.to}/></label>
      </div><p>Stage/date filters narrow the events in displayed sums. Detailed funding conditions use the company’s full captured history. Missing history remains unknown.</p></details>
      <AdvancedFilters initial={filters.rules} options={factOptions(catalog.companies.map(c=>c.facts))}/><div className="catalog-filter-actions"><Link href="/directory">Reset filters</Link><button type="submit">Apply filters</button></div>
    </Form>
    <SearchTools query={query} mapHref={mapHref} mapLabel={metro?`View on ${metro.name} map`:'View on the map'}/><div className="catalog-results-heading"><h2>{results.total.toLocaleString('en-IN')} {results.total===1?'company':'companies'}{filters.city?` · ${metro&&(filters.city===metro.name||cityLabel(metro.name)===filters.city)?metro.name:filters.city}`:' · All India'}</h2><p>{summary.offices.toLocaleString('en-IN')} with a mapped office{filters.city?' here':''} · {summary.events.toLocaleString('en-IN')} captured {summary.events===1?'event':'events'} · {compactUsd(summary.funding_usd)} tracked.</p></div>
    {!parsed.success&&<p className="inline-notice" role="alert">Some filters were invalid. Showing every company.</p>}
    <DirectoryCards key={query} companies={results.companies} mappedSlugs={[...mapped]}/>
    {!results.total&&<section className="catalog-empty"><Icon name="search" size={32}/><h2>No companies match these filters.</h2><p>Try another search or broaden your filters.</p><Link className="button-link" href="/directory?city=">Browse all locations</Link></section>}
    {!!results.total&&<nav className="catalog-pagination" aria-label="Directory pages"><span>{(results.offset+1).toLocaleString('en-IN')}–{Math.min(results.offset+filters.limit,results.total).toLocaleString('en-IN')} of {results.total.toLocaleString('en-IN')} · page {current+1} of {pageCount}</span><div>{results.offset>0&&<Link href={pageUrl(Math.max(0,results.offset-filters.limit))} rel="prev">Previous</Link>}{pages.map((n,i)=><span key={n} className="catalog-page-number">{i>0&&n-pages[i-1]>1&&<span className="catalog-page-gap" aria-hidden="true">…</span>}{n===current?<b aria-current="page">{n+1}</b>:<Link href={pageUrl(n*filters.limit)} aria-label={`Page ${n+1}`}>{n+1}</Link>}</span>)}{results.offset+filters.limit<results.total&&<Link href={pageUrl(results.offset+filters.limit)} rel="next">Next</Link>}</div></nav>}
  </main></>;
}
