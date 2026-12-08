import type {Metadata} from 'next';
import Link from 'next/link';
import Form from 'next/form';
import {notFound} from 'next/navigation';
import SiteHeader from '../../components/site-header';
import {findInvestor,investorData,KIND_LABELS,ORIGIN_SHORT} from '@/lib/investors';
import {compactUsd,displayDate} from '@/domain/presentation';
export const dynamic='force-dynamic';
const PAGE=60;
const one=(v:string|string[]|undefined)=>typeof v==='string'?v.slice(0,120):'';
const host=(url:string|null)=>{if(!url)return null;try{return new URL(url).hostname.replace(/^www\./,'');}catch{return null;}};
const safe=(url:string|null)=>{if(!url)return null;try{const u=new URL(url);return /^https?:$/.test(u.protocol)&&!u.username?u.href:null;}catch{return null;}};
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
  const investor=findInvestor((await params).slug);
  return investor?{title:investor.name,description:`${investor.name}: ${KIND_LABELS[investor.kind].toLowerCase()}, portfolio companies and reported deals on Listed Bharat.`}:{title:'Investor'};
}
export default async function InvestorPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const investor=findInvestor((await params).slug);if(!investor)notFound();
  const raw=await searchParams,pq=one(raw.pq).trim().toLowerCase(),only=one(raw.only),page=Math.max(1,Number.parseInt(one(raw.page)||'1',10)||1);
  const {origins}=investorData(),i=investor,s=i.stats;
  const portfolio=i.portfolio.filter(p=>(!pq||[p.name,p.programme??'',p.location??''].join(' ').toLowerCase().includes(pq))&&(only!=='directory'||p.company_slug))
    .sort((a,b)=>Number(!!b.company_slug)-Number(!!a.company_slug)||a.name.localeCompare(b.name));
  const pages=Math.max(1,Math.ceil(portfolio.length/PAGE)),rows=portfolio.slice((page-1)*PAGE,page*PAGE);
  const pageHref=(p:number)=>{const q=new URLSearchParams();if(pq)q.set('pq',pq);if(only)q.set('only',only);if(p>1)q.set('page',String(p));const t=q.toString();return `/vcs/${i.slug}${t?`?${t}`:''}#portfolio`;};
  const website=safe(i.website);
  return <><SiteHeader active="vcs"/><main className="reference-page investor-page">
    <nav className="investor-crumbs" aria-label="Breadcrumb"><Link href="/vcs">Investors & incubators</Link> / <span>{i.name}</span></nav>
    <header className="investor-profile-head">
      <div>
        <p className="eyebrow">{KIND_LABELS[i.kind].toUpperCase()}</p>
        <h1>{i.name}</h1>
        <p className="investor-badges"><span className={`origin-badge origin-${i.origin}`} title={i.origin_basis}>{origins[i.origin]}</span>{i.area&&<span className="muted">Bengaluru office area: {i.area}</span>}{website&&<a href={website} target="_blank" rel="noreferrer">{host(website)} ↗</a>}</p>
        {i.description?<p className="investor-description">{i.description} <span className="muted">— supplier description{i.description_source&&<> · <Link href={'/research/'+encodeURIComponent(i.description_source.research_id)}>evidence & review flags</Link></>}</span></p>
          :<p className="muted">No description has been sourced yet.</p>}
        {!!i.focus.length&&<div className="company-tags">{i.focus.map(f=><Link key={f} href={`/vcs?focus=${encodeURIComponent(f)}`}>{f}</Link>)}</div>}
        <p className="muted investor-basis">Origin basis: {i.origin_basis}.</p>
      </div>
      <dl className="investor-tally">
        <div><dt>Portfolio captured</dt><dd>{s.portfolio.toLocaleString('en-IN')}</dd></div>
        <div><dt>Companies in directory</dt><dd>{s.companies_in_directory}</dd></div>
        <div><dt>Reported deals · led</dt><dd>{s.deals} · {s.lead_deals}</dd></div>
        <div><dt>Latest reported deal</dt><dd>{s.latest_deal?displayDate(s.latest_deal):'—'}</dd></div>
        {!!s.top_cities.length&&<div className="wide"><dt>Where its directory companies are</dt><dd>{s.top_cities.map(c=>`${c.city} ${c.count}`).join(' · ')}</dd></div>}
      </dl>
    </header>

    <section className="investor-section" aria-labelledby="deals-title">
      <div className="section-head"><h2 id="deals-title">Reported deals</h2><p className="muted">Rounds where a publisher headline names {i.name}. Not a complete record.</p></div>
      {i.deals.length?<div className="table-scroll"><table className="dense-table"><thead><tr><th>Announced</th><th>Company</th><th>City</th><th>Stage</th><th className="num">Round size</th><th>Role in headline</th><th>Source</th></tr></thead><tbody>
        {i.deals.map((d,n)=><tr key={n}><td>{displayDate(d.announced_on)}</td><td><Link href={`/company/${d.company_slug}`}>{d.company_name}</Link></td><td>{d.city??'—'}</td><td>{d.stage??'—'}</td><td className="num">{d.amount_usd?compactUsd(d.amount_usd):'Undisclosed'}</td><td>{d.role==='lead'?'Lead / co-lead':'Named investor'}</td><td>{safe(d.article_url)?<a href={d.article_url} target="_blank" rel="noreferrer">{host(d.article_url)} ↗</a>:'—'}</td></tr>)}
      </tbody></table></div>:<p className="muted">No headline in the funding archive names this firm yet.</p>}
    </section>

    <section className="investor-section" id="portfolio" aria-labelledby="portfolio-title">
      <div className="section-head"><h2 id="portfolio-title">Portfolio {i.kind==='incubator'||i.kind==='accelerator'||i.kind==='government_programme'?'and cohort companies':'companies'}</h2>
        <p className="muted">{i.portfolio_sources.length?i.portfolio_sources.map(src=><span key={src.id}>{src.count.toLocaleString('en-IN')} captured {displayDate(src.captured_on)} from <a href={src.url} target="_blank" rel="noreferrer">{host(src.url)}</a>{src.not_indian?` (worldwide list: ${src.not_indian.toLocaleString('en-IN')} companies not identified as Indian are not shown)`:src.shown<src.count?` (${(src.count-src.shown).toLocaleString('en-IN')} not shown: duplicates or entries naming a person rather than a company)`:''}. </span>):'No portfolio list has been captured from this firm’s website yet.'}</p></div>
      {!!i.portfolio.length&&<>
        <Form action={`/vcs/${i.slug}`} className="portfolio-filter" role="search"><label className="sr-only" htmlFor="pq">Search this portfolio</label><input id="pq" type="search" name="pq" defaultValue={pq} placeholder={`Search ${i.portfolio.length.toLocaleString('en-IN')} companies…`}/><label className="inline-check"><input type="checkbox" name="only" value="directory" defaultChecked={only==='directory'}/> In our directory only ({s.portfolio_in_directory})</label><button type="submit">Filter</button></Form>
        <div className="table-scroll"><table className="dense-table"><thead><tr><th>Company</th><th>Website</th>{i.portfolio.some(p=>p.programme)&&<th>Programme / batch</th>}{i.portfolio.some(p=>p.year)&&<th>Year</th>}{i.portfolio.some(p=>p.location)&&<th>Stated location</th>}{i.portfolio.some(p=>p.status)&&<th>Status</th>}<th>Directory</th></tr></thead><tbody>
          {rows.map(p=><tr key={p.name+p.source}><td>{p.company_slug?<><Link href={`/company/${p.company_slug}`}>{p.company_name??p.name}</Link>{p.company_name&&p.company_name.toLowerCase()!==p.name.toLowerCase()&&<small className="muted"> listed as “{p.name}”</small>}</>:p.name}</td><td>{safe(p.website)?<a href={p.website!} target="_blank" rel="noreferrer">{host(p.website)}</a>:'—'}</td>
            {i.portfolio.some(x=>x.programme)&&<td>{p.programme??'—'}</td>}{i.portfolio.some(x=>x.year)&&<td>{p.year??'—'}</td>}{i.portfolio.some(x=>x.location)&&<td>{p.location??'—'}</td>}{i.portfolio.some(x=>x.status)&&<td>{p.status??'—'}</td>}
            <td>{p.company_slug?<span className="in-directory" title={`Matched by ${p.matched_by}`}>Listed</span>:<span className="muted">Not yet</span>}</td></tr>)}
        </tbody></table></div>
        {!portfolio.length&&<p className="muted">No portfolio companies match.</p>}
        {pages>1&&<nav className="catalog-pagination" aria-label="Portfolio pages"><span>{(page-1)*PAGE+1}–{Math.min(page*PAGE,portfolio.length)} of {portfolio.length.toLocaleString('en-IN')}</span><div>{page>1&&<Link href={pageHref(page-1)}>Previous</Link>}{page<pages&&<Link href={pageHref(page+1)}>Next</Link>}</div></nav>}
      </>}
    </section>
    <p className="muted investor-footnote">Captured lists and headlines are leads, not verified ownership. Spot an error? The <Link href="/sources">sources page</Link> explains how records are checked.</p>
  </main></>;
}
