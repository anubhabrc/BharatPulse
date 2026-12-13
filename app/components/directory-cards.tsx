'use client';
import {useState} from 'react';
import Link from 'next/link';
import CompanyMark from './company-mark';
import CompanyRecordBadges from './company-record-badges';
import CompanyComparison from './company-comparison';
import CompanyPreview from './company-preview';
import {Icon} from './icons';
import type {CompanyRow} from '@/domain/archive-queries';
import {compactUsd,displayDate} from '@/domain/presentation';
export default function DirectoryCards({companies,mappedSlugs}:{companies:CompanyRow[];mappedSlugs:string[]}){
 const [chosen,setChosen]=useState<CompanyRow[]>([]),[compareOpen,setCompareOpen]=useState(false);
 const [preview,setPreview]=useState<string|null>(null),mapped=new Set(mappedSlugs);
 return <><div className="comparison-toolbar"><span>Select up to 3 companies to compare recorded facts.</span>{!!chosen.length&&<><button type="button" disabled={chosen.length<2} onClick={()=>setCompareOpen(true)}>Compare ({chosen.length}/3)</button><button type="button" onClick={()=>setChosen([])}>Clear selection</button></>}</div><section className="catalog-grid" aria-label="Company results">{companies.map(company=><article className="catalog-card" key={company.slug}>
  <Link prefetch={false} className="catalog-card-main" href={`/company/${company.slug}`} aria-label={`Open ${company.brand_name} company profile`}>
   <div className="catalog-card-heading"><CompanyMark slug={company.slug} name={company.brand_name}/><div><h3>{company.brand_name}</h3>{company.matched_name&&<p className="matched-name">Matched “{company.matched_name}”</p>}<p>{company.sector??'Sector not reported'}</p></div></div>
   <p className={`catalog-description${company.description?'':' is-unknown'}`}>{company.description??'A sourced company description has not been reviewed yet. Open the profile for available records.'}</p>
   {!!company.founders?.length&&<p className="catalog-founders"><span>Founders</span> {company.founders.slice(0,3).join(' · ')}{company.founders.length>3?' · more in profile':''}</p>}
   <CompanyRecordBadges company={company}/>
   <div className="catalog-card-location"><span><Icon name="pin" size={14}/>{company.city??'Location not reported'}</span>{mapped.has(company.slug)&&<span>Office mapped</span>}</div>
   {Boolean(company.tags?.length)&&<div className="company-tags catalog-tags">{company.tags?.slice(0,2).map(tag=><span key={tag}>{tag}</span>)}</div>}
   <div className="catalog-card-bottom"><p>{company.tracked_event_count?<><strong>{compactUsd(company.tracked_amount_usd)}</strong> tracked · {company.tracked_event_count} {company.tracked_event_count===1?'event':'events'}<small>Latest · {displayDate(company.latest_announced_on)}</small></>:<>Funding history not tracked<small>Unknown funding total</small></>}</p><span className="catalog-open-link">View profile</span></div>
  </Link><label className="catalog-compare-choice"><input type="checkbox" aria-label={`Compare ${company.brand_name}`} checked={chosen.some(row=>row.slug===company.slug)} disabled={chosen.length>=3&&!chosen.some(row=>row.slug===company.slug)} onChange={e=>setChosen(e.target.checked?[...chosen,company]:chosen.filter(row=>row.slug!==company.slug))}/>Compare</label>
  <button type="button" className="catalog-preview-button" aria-label={`Preview ${company.brand_name}`} aria-haspopup="dialog" title="Quick preview" data-sound="interaction.toggle" onClick={()=>setPreview(company.slug)}><Icon name="expand" size={17}/></button>
 </article>)}</section><CompanyComparison rows={chosen} open={compareOpen} onClose={()=>setCompareOpen(false)}/><CompanyPreview slug={preview} onClose={()=>setPreview(null)}/></>;
}
