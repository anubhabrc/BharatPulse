import type {Metadata} from 'next';
import Link from 'next/link';
import Form from 'next/form';
import SiteHeader from '../components/site-header';
import SearchSelect from '../components/search-select';
import {investorData,KIND_LABELS,ORIGIN_SHORT,type Investor,type InvestorKind,type InvestorOrigin} from '@/lib/investors';
import {displayDate} from '@/domain/presentation';
import {rankSearch} from '@/domain/search';
import {investorSearchDoc} from '@/lib/investor-search';
export const metadata:Metadata={title:'Investors & incubators',description:'Indian and foreign investors, accelerators and incubators, with the Indian companies they back.'};
export const dynamic='force-dynamic';
const PAGE=40;
const one=(v:string|string[]|undefined)=>typeof v==='string'?v.slice(0,120):'';
const SORTS={activity:'Most companies in directory',deals:'Most reported deals',portfolio:'Largest captured portfolio',recent:'Latest reported deal',name:'Name · A–Z'} as const;
type Sort=keyof typeof SORTS;
const GROUPS:{id:string;label:string;kinds:InvestorKind[]}[]=[
  {id:'investors',label:'Investors (VC, CVC, angels, debt, family offices)',kinds:['vc','corporate_vc','family_office','venture_debt','angel_platform','growth_equity','dfi','other','unclassified']},
  {id:'programmes',label:'Accelerators, incubators & programmes',kinds:['accelerator','incubator','government_programme']},
];
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const raw=await searchParams,q=one(raw.q).trim(),kind=one(raw.kind),origin=one(raw.origin),focus=one(raw.focus),group=one(raw.group),sort=(one(raw.sort) in SORTS?one(raw.sort):'activity') as Sort;
  const page=Math.max(1,Number.parseInt(one(raw.page)||'1',10)||1);
  const {investors,coverage,origins}=investorData();
  const filtered=investors.filter(i=>(!kind||i.kind===kind)&&(!origin||i.origin===origin)&&(!focus||i.focus.includes(focus))&&(!group||GROUPS.find(g=>g.id===group)?.kinds.includes(i.kind)));
  const bySort=(a:Investor,b:Investor)=>sort==='name'?a.name.localeCompare(b.name):sort==='deals'?b.stats.deals-a.stats.deals||a.name.localeCompare(b.name):sort==='portfolio'?b.stats.portfolio-a.stats.portfolio||a.name.localeCompare(b.name)
      :sort==='recent'?(b.stats.latest_deal??'').localeCompare(a.stats.latest_deal??'')||a.name.localeCompare(b.name):b.stats.companies_in_directory-a.stats.companies_in_directory||b.stats.deals-a.stats.deals||a.name.localeCompare(b.name);
  // A search ranks by relevance (firm name, focus, then portfolio companies by name, brand, sector or what they do) unless a sort is chosen.
  const ranked=q?rankSearch(filtered,investorSearchDoc,q):null;
  const rows=ranked?(one(raw.sort)?ranked.map(r=>r.item).sort(bySort):ranked.map(r=>r.item)):filtered.sort(bySort);
  const pages=Math.max(1,Math.ceil(rows.length/PAGE)),shown=rows.slice((page-1)*PAGE,page*PAGE);
  const counts=(key:(i:Investor)=>string)=>investors.reduce((m,i)=>m.set(key(i),(m.get(key(i))??0)+1),new Map<string,number>());
  const kinds=counts(i=>i.kind),originCounts=counts(i=>i.origin);
  const focuses=[...investors.flatMap(i=>i.focus).reduce((m,f)=>m.set(f,(m.get(f)??0)+1),new Map<string,number>())].filter(([,n])=>n>1).sort((a,b)=>a[0].localeCompare(b[0]));
  const href=(p:number)=>{const s=new URLSearchParams();for(const [k,v] of Object.entries({q,kind,origin,focus,group,sort:sort==='activity'?'':sort}))if(v)s.set(k,v);if(p>1)s.set('page',String(p));const t=s.toString();return t?`/vcs?${t}`:'/vcs';};
  return <><SiteHeader active="vcs"/><main className="reference-page investors-page">
    <header className="investors-head">
      <div><p className="eyebrow">INVESTORS, ACCELERATORS & INCUBATORS</p><h1>Who backs Indian startups</h1>
        <p className="reference-lead">{investors.length} firms and programmes. Portfolios are captured from each firm’s own website; deals are lead or participating investors named in publisher headlines linked from the funding archive. Neither is a complete cap table.</p></div>
      <dl className="investor-tally">
        <div><dt>Portfolio rows</dt><dd>{coverage.portfolio_rows.toLocaleString('en-IN')}</dd></div>
        <div><dt>In our directory</dt><dd>{coverage.portfolio_rows_in_directory.toLocaleString('en-IN')}</dd></div>
        <div><dt>Headline deals</dt><dd>{coverage.headline_deals.toLocaleString('en-IN')}</dd></div>
        <div><dt>Rounds with a named investor</dt><dd>{Math.round(coverage.rounds_with_named_investor/coverage.rounds*100)}%</dd></div>
      </dl>
    </header>
    <Form action="/vcs" className="investor-filters" role="search">
      <label className="investor-search">Search<input type="search" name="q" defaultValue={q} placeholder="Firm, focus, sector or a portfolio company or brand…"/></label>
      <label>Type<SearchSelect><select name="kind" defaultValue={kind}><option value="">All types</option>{Object.entries(KIND_LABELS).filter(([k])=>kinds.get(k)).map(([k,l])=><option key={k} value={k}>{l} ({kinds.get(k)})</option>)}</select></SearchSelect></label>
      <label>Origin<SearchSelect><select name="origin" defaultValue={origin}><option value="">Indian and foreign</option>{(Object.keys(origins) as InvestorOrigin[]).filter(o=>originCounts.get(o)).map(o=><option key={o} value={o}>{origins[o]} ({originCounts.get(o)})</option>)}</select></SearchSelect></label>
      <label>Focus<SearchSelect><select name="focus" defaultValue={focus}><option value="">Any focus</option>{focuses.map(([f,n])=><option key={f} value={f}>{f} ({n})</option>)}</select></SearchSelect></label>
      <label>Sort<SearchSelect><select name="sort" defaultValue={sort}>{Object.entries(SORTS).map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></SearchSelect></label>
      <div className="investor-filter-actions"><button type="submit">Apply</button><Link href="/vcs">Reset</Link></div>
      <nav className="investor-groups" aria-label="Quick views">{[{id:'',label:'All'},...GROUPS.map(g=>({id:g.id,label:g.id==='investors'?'Investors':'Accelerators & incubators'}))].map(g=><Link key={g.id} href={g.id?`/vcs?group=${g.id}`:'/vcs'} aria-current={group===g.id?'page':undefined}>{g.label}</Link>)}<Link href="/vcs?origin=india">Indian</Link><Link href="/vcs?origin=global_with_india_team">Global with India team</Link><Link href="/vcs?origin=foreign">Foreign</Link></nav>
    </Form>
    <p role="status" className="investor-count">{rows.length.toLocaleString('en-IN')} {rows.length===1?'result':'results'}{pages>1?` · page ${page} of ${pages}`:''}</p>
    <div className="investor-table" role="table" aria-label="Investors">
      <div role="row" className="investor-row investor-row-head"><span role="columnheader">Firm</span><span role="columnheader">Focus</span><span role="columnheader" className="num">Portfolio</span><span role="columnheader" className="num">In directory</span><span role="columnheader" className="num">Deals (lead)</span><span role="columnheader">Latest deal</span><span role="columnheader">Backed companies</span></div>
      {shown.map(i=>{
        const names=[...new Map([...i.deals.map(d=>[d.company_slug,d.company_name] as const),...i.portfolio.filter(p=>p.company_slug).map(p=>[p.company_slug!,p.company_name??p.name] as const)]).entries()].slice(0,4);
        return <div role="row" className="investor-row" key={i.slug}>
          <span role="cell" className="investor-name"><Link prefetch={false} href={`/vcs/${i.slug}`}>{i.name}</Link><small><span className={`kind-badge kind-${i.kind}`}>{KIND_LABELS[i.kind]}</span><span className={`origin-badge origin-${i.origin}`}>{ORIGIN_SHORT[i.origin]}</span></small></span>
          <span role="cell" className="investor-focus">{i.focus.slice(0,4).join(' · ')||<span className="muted">—</span>}</span>
          <span role="cell" className="num">{i.stats.portfolio?i.stats.portfolio.toLocaleString('en-IN'):'—'}</span>
          <span role="cell" className="num">{i.stats.companies_in_directory||'—'}</span>
          <span role="cell" className="num">{i.stats.deals?`${i.stats.deals} (${i.stats.lead_deals})`:'—'}</span>
          <span role="cell">{i.stats.latest_deal?displayDate(i.stats.latest_deal):'—'}</span>
          <span role="cell" className="investor-backed">{names.length?names.map(([slug,name],n)=><span key={slug}>{n?', ':''}<Link prefetch={false} href={`/company/${slug}`}>{name}</Link></span>):<span className="muted">None in directory yet</span>}</span>
        </div>;})}
    </div>
    {!rows.length&&<p className="inline-notice">No investors match. Try a wider type or origin.</p>}
    {pages>1&&<nav className="catalog-pagination" aria-label="Investor pages"><span>{(page-1)*PAGE+1}–{Math.min(page*PAGE,rows.length)} of {rows.length}</span><div>{page>1&&<Link href={href(page-1)}>Previous</Link>}{page<pages&&<Link href={href(page+1)}>Next</Link>}</div></nav>}
    <section className="investor-notes"><h2>How to read this</h2><ul>
      <li><strong>Portfolio</strong>: company lists captured from the firm’s or programme’s own website (date and method on each firm page). Lists can be incomplete or include exits.</li>
      <li><strong>Deals</strong>: investors named in a publisher headline about a round (“led by …”). A headline mention is not a verified cap-table entry, and many rounds name no investor.</li>
      <li><strong>Origin</strong>: Indian firm, global firm with an India team, or foreign. Most labels come from the investor directory; ones marked “editorial” still need a source check.</li>
      <li>Individual angel investors are not listed. <Link href="/sources">Sources & methods</Link> · <Link href="/glossary#vc">Glossary</Link></li>
    </ul></section>
  </main></>;
}
