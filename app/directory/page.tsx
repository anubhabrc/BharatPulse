import Link from 'next/link';
import Form from 'next/form';
import type {Metadata} from 'next';
import SiteHeader from '../components/site-header';
import CompanyMark from '../components/company-mark';
import {Icon} from '../components/icons';
import {catalog,directoryEntries} from '@/lib/catalog';
import {offices} from '@/lib/offices';
import {enrichDirectoryRows} from '@/lib/directory-signals';
import {archiveOptions,companyFiltersSchema,filterArchiveRows} from '@/domain/archive-queries';
import {directoryResults,type DirectoryView} from '@/domain/directory-query';
import {compactUsd,displayDate} from '@/domain/presentation';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Company Directory · Bengaluru listed',description:'Search companies, sourced profiles and funding history, with or without a mapped office.'};
export default async function DirectoryPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const raw=await searchParams;
  const input=Object.fromEntries(Object.entries(raw).map(([key,value])=>[key,Array.isArray(value)?value[0]:value]));
  const parsed=companyFiltersSchema.safeParse({...input,city:input.city??'Bengaluru',limit:24});
  const filters=parsed.success?parsed.data:companyFiltersSchema.parse({city:'Bengaluru',limit:24});
  const view:DirectoryView=input.view==='mapped'||input.view==='reviewed'?input.view:'all';
  const options=archiveOptions(catalog),mapped=new Set(offices.map(office=>office.company_slug));
  const aliases=new Map(catalog.companies.map(company=>[company.slug,company.reported_names.join(' ')]));
  const rows=enrichDirectoryRows(filterArchiveRows(catalog,{...filters,q:''},offices));
  const results=directoryResults(rows,filters.q,view,mapped,filters.offset,filters.limit,aliases);
  const pageUrl=(offset:number)=>{const params=new URLSearchParams();for(const [key,value] of Object.entries({...filters,view,offset}))if(value!==''||key==='city')params.set(key,String(value));return `/directory?${params}`;};
  return <><SiteHeader active="directory"/><main className="catalog-page">
    <section className="catalog-intro"><div><p className="eyebrow">THE COMPANY FIELD GUIDE</p><h1>Companies, in detail.</h1><p>Search names, founders and what companies do. Explore the records beyond their place on the map.</p></div><div className="catalog-tally"><strong>{catalog.companies.length.toLocaleString('en-IN')}</strong><span>company records</span><small>{directoryEntries.length} reviewed directory admissions</small></div></section>
    <Form key={JSON.stringify({...filters,view})} className="catalog-filters" action="/directory" role="search">
      <div className="catalog-search"><label htmlFor="catalog-query">Search companies</label><div><Icon name="search" size={20}/><input id="catalog-query" name="q" type="search" placeholder="Name, founder or product…" defaultValue={filters.q}/><button type="submit">Search</button></div></div>
      <div className="catalog-filter-grid">
        <label>Location<select name="city" defaultValue={filters.city}><option value="">All locations</option>{options.cities.map(city=><option key={city}>{city}</option>)}</select></label>
        <label>Sector<select name="sector" defaultValue={filters.sector}><option value="">All sectors</option>{options.sectors.map(sector=><option key={sector}>{sector}</option>)}</select></label>
        <label>Coverage<select name="view" defaultValue={view}><option value="all">All records</option><option value="reviewed">Reviewed</option><option value="mapped">Office mapped</option></select></label>
        <label>Sort by<select name="sort" defaultValue={filters.sort}><option value="name">Name · A–Z</option><option value="recent">Latest funding</option><option value="funding">Tracked funding amount</option></select></label>
      </div>
      <details className="catalog-more-filters" open={!!(filters.stage||filters.tag||filters.from||filters.to)}><summary>More filters</summary><div className="catalog-filter-grid">
        <label>Company signal<select name="tag" defaultValue={filters.tag}><option value="">Any signal</option><option value="careers">Sourced careers link</option><option value="bootstrapped">Bootstrapped · sourced</option><option value="profile">Reviewed admission</option></select></label>
        <label>Funding stage<select name="stage" defaultValue={filters.stage}><option value="">Any tracked stage</option>{options.stages.map(stage=><option key={stage}>{stage}</option>)}</select></label>
        <label>Announced from<input type="date" name="from" defaultValue={filters.from}/></label><label>Announced until<input type="date" name="to" defaultValue={filters.to}/></label>
      </div><p>Funding filters select tracked events. Missing history remains unknown.</p></details>
      <div className="catalog-filter-actions"><Link href="/directory">Reset filters</Link><button type="submit">Apply filters</button></div>
    </Form>
    <div className="catalog-results-heading"><h2>{results.total.toLocaleString('en-IN')} {results.total===1?'company':'companies'}{filters.city?` · ${filters.city}`:''}</h2><p>Historical funding records + separately reviewed directory admissions. Coverage is partial.</p></div>
    {!parsed.success&&<p className="inline-notice" role="alert">Some filters were invalid. Showing the Bengaluru directory.</p>}
    <section className="catalog-grid" aria-label="Company results">{results.companies.map(company=><article className="catalog-card" key={company.slug}>
      <div className="catalog-card-heading"><CompanyMark slug={company.slug} name={company.brand_name}/><div><h3><Link href={`/company/${company.slug}`}>{company.brand_name}</Link></h3><p>{company.sector??'Sector not reported'}</p></div></div>
      <p className={`catalog-description${company.description?'':' is-unknown'}`}>{company.description??'A sourced company description has not been reviewed yet. Open the profile for available records.'}</p>
      {!!company.founders?.length&&<p className="catalog-founders"><span>Founders</span> {company.founders.slice(0,3).join(' · ')}{company.founders.length>3?' · more in profile':''}</p>}
      <div className="catalog-card-location"><span><Icon name="pin" size={14}/>{company.city??'Location not reported'}</span>{mapped.has(company.slug)&&<span>Office mapped</span>}</div>
      <div className="company-tags catalog-tags"><span>{company.coverage==='reviewed_directory'?'Reviewed admission':'Funding archive'}</span>{company.tags?.slice(0,2).map(tag=><span key={tag}>{tag}</span>)}</div>
      <div className="catalog-card-bottom"><p>{company.tracked_event_count?<><strong>{compactUsd(company.tracked_amount_usd)}</strong> tracked · {company.tracked_event_count} {company.tracked_event_count===1?'event':'events'}<small>Latest · {displayDate(company.latest_announced_on)}</small></>:<>Funding history not tracked<small>Unknown funding total</small></>}</p><Link href={`/company/${company.slug}`}>View profile</Link></div>
    </article>)}</section>
    {!results.total&&<section className="catalog-empty"><Icon name="search" size={32}/><h2>No companies match these filters.</h2><p>Try another search or include a wider location and coverage.</p><Link className="button-link" href="/directory?city=">Browse all locations</Link></section>}
    {!!results.total&&<nav className="catalog-pagination" aria-label="Directory pages"><span>{results.offset+1}–{Math.min(results.offset+filters.limit,results.total)} of {results.total.toLocaleString('en-IN')}</span><div>{results.offset>0&&<Link href={pageUrl(Math.max(0,results.offset-filters.limit))}>Previous</Link>}{results.offset+filters.limit<results.total&&<Link href={pageUrl(results.offset+filters.limit)}>Next</Link>}</div></nav>}
  </main></>;
}
