'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import CompanyMark from './company-mark';
import {Icon} from './icons';
import {compactUsd,displayDate} from '@/domain/presentation';
import {officeAccuracyLabel,officeKindLabel} from '@/domain/office-labels';
import type {CompanyPreviewData} from '@/domain/company-preview';
export default function CompanyPreview({slug,onClose}:{slug:string|null;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),[data,setData]=useState<CompanyPreviewData|null>(null),[error,setError]=useState(false);
 useEffect(()=>{
  if(!slug){dialog.current?.close();return;}
  setData(null);setError(false);dialog.current?.showModal();
  const controller=new AbortController();
  fetch(`/api/companies/${encodeURIComponent(slug)}`,{signal:controller.signal}).then(async r=>{if(!r.ok)throw Error();const value=await r.json();if(!controller.signal.aborted)setData(value);}).catch(()=>{if(!controller.signal.aborted)setError(true);});
  return()=>controller.abort();
 },[slug]);
 const profile=data?.company.directory_profile,founders=data?.profile?.founders??profile?.founders??[];
 const founded=data?.profile?.founded_year??profile?.founded_year;
 return <dialog ref={dialog} className="company-preview" aria-labelledby="company-preview-title" onCancel={onClose} onClose={onClose} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose();}}}>
  <div className="preview-heading"><span className="eyebrow">COMPANY PREVIEW</span><button type="button" aria-label="Close company preview" className="icon-button" onClick={onClose}><Icon name="close" size={18}/></button></div>
  <div className="preview-body">{data?<><div className="preview-brand"><CompanyMark slug={data.company.slug} name={data.company.brand_name}/><div><h2 id="company-preview-title">{data.company.brand_name}</h2><p>{data.company.sector??'Sector not reported'}</p></div></div><p>{data.profile?.description.text??data.company.directory_profile?.description?.text??'A sourced description has not been reviewed yet.'}</p>
   {!!founders.length&&<p className="preview-founders"><strong>Founders</strong> {founders.map(f=><a key={f.name} href={f.source_url} target="_blank" rel="noreferrer">{f.name} </a>)}</p>}
   {profile?.bengaluru_proof_pending&&<p>Bengaluru presence · proof pending</p>}
   {profile?.bengaluru_proof&&<p>{profile.bengaluru_proof.text} <a href={profile.bengaluru_proof.url} target="_blank" rel="noreferrer">Bengaluru source</a></p>}
   <div className="preview-metrics"><div><span>Tracked funding · USD</span><strong>{data.company.rounds.length?compactUsd(data.company.tracked_amount_usd):'Unknown'}</strong></div><div><span>Captured events</span><strong>{data.company.rounds.length}</strong></div><div><span>Founding year</span><strong>{founded?.value??'Unknown'}</strong></div></div>
   <section><h3>Location</h3>{data.office?<><p><strong>{data.office.place_name}</strong> · {officeKindLabel[data.office.kind]}</p><p>{data.office.address}</p><p className="muted">{officeAccuracyLabel(data.office)} Checked {displayDate(data.office.checked_on)}.</p><div className="preview-source-links"><a href={data.office.address_source_url} target="_blank" rel="noreferrer">Address source</a><a href={data.office.coordinate_source_url} target="_blank" rel="noreferrer">Location source</a><Link href={`/?city=Bengaluru&q=${encodeURIComponent(data.company.brand_name)}#company=${data.company.slug}`} onClick={onClose}>Show on map</Link></div></>:<p>{data.company.city??'City not reported'} · Office point not established yet.</p>}{data.company.directory_profile?.headquarters&&<p>Global HQ: {data.company.directory_profile.headquarters.city}, {data.company.directory_profile.headquarters.country}</p>}</section>
   {data.jobs&&!data.jobs.stale&&<section><h3>Published jobs</h3><p>{data.jobs.india??'Unknown'} India roles · {data.jobs.bengaluru??'Unknown'} include Bengaluru</p><a href={data.jobs.careers_url} target="_blank" rel="noreferrer">Employer careers</a></section>}
   {!!data.news?.length&&<section><h3>Latest headlines</h3><ul className="preview-news">{data.news.slice(0,2).map(item=><li key={item.id}><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a><small>{item.source_name} · {displayDate(item.published_at)}</small></li>)}</ul></section>}
   <div className="preview-source-links">{data.company.website_url&&<a href={data.company.website_url} target="_blank" rel="noreferrer">Company website</a>}{data.profile&&<a href={data.profile.description.source_url} target="_blank" rel="noreferrer">Profile source · {displayDate(data.profile.checked_on)}</a>}{!!data.company.facts?.sector_groups.length&&<Link href={'/directory?'+new URLSearchParams({city:'',rules:JSON.stringify({mode:'all',rules:[{field:'sector_groups',op:'any_of',value:data.company.facts.sector_groups}]})})} onClick={onClose}>Related companies</Link>}<Link href="/glossary#tracked-funding">What the numbers mean</Link></div>
  </>:<><h2 id="company-preview-title">{error?'Preview unavailable':'Opening company preview…'}</h2><p role={error?'alert':'status'}>{error?'Open the full profile for its source-linked records.':'Loading sourced company details.'}</p></>}</div>
  <div className="preview-footer"><button type="button" onClick={onClose}>Close preview</button>{slug&&<Link className="button-link" href={`/company/${slug}`} onClick={onClose}>Open full profile</Link>}</div>
 </dialog>;
}
