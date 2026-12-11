'use client';
import {useEffect,useRef} from 'react';
import Link from 'next/link';
import type {CompanyRow} from '@/domain/archive-queries';
import {compactUsd,displayDate} from '@/domain/presentation';
export default function CompanyComparison({rows,open,onClose}:{rows:CompanyRow[];open:boolean;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(open)dialog.current?.showModal();else dialog.current?.close();},[open]);
 const fields:[string,(row:CompanyRow)=>string][]=[['Recorded sector',r=>r.sector??'Unknown'],['Reported / reviewed city',r=>r.city??'Unknown'],['Founders',r=>r.founders?.join(' · ')||'Unknown'],['Tracked funding · USD',r=>r.tracked_event_count?compactUsd(r.tracked_amount_usd):'Unknown'],['Captured funding events',r=>String(r.tracked_event_count)],['Latest captured funding',r=>r.latest_announced_on?displayDate(r.latest_announced_on):'Unknown'],['Fresh India job count',r=>r.jobs?String(r.jobs.india):'Unknown'],['Sourced careers link',r=>r.careers_url?'Available':'Not established']];
 return <dialog className="company-preview company-comparison" ref={dialog} aria-labelledby="comparison-title" onCancel={onClose} onClose={onClose}><div className="preview-heading"><h2 id="comparison-title">Compare companies</h2><button type="button" className="icon-button" aria-label="Close comparison" onClick={onClose}>×</button></div><div className="preview-body"><p>Compare the selected search rows. Funding/date filters can limit the events shown. Missing information stays unknown; it is not a ranking.</p><div className="comparison-table-wrap"><table><thead><tr><th scope="col">Recorded facts</th>{rows.map(r=><th key={r.slug} scope="col"><Link href={'/company/'+r.slug}>{r.brand_name} →</Link></th>)}</tr></thead><tbody>{fields.map(([label,value])=><tr key={label}><th scope="row">{label}</th>{rows.map(row=><td key={row.slug}>{value(row)}</td>)}</tr>)}</tbody></table></div><Link href="/glossary#tracked-funding">How to read these numbers</Link></div><div className="preview-footer"><button type="button" onClick={onClose}>Close comparison</button></div></dialog>;
}
