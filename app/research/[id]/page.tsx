import Link from 'next/link';
import {notFound} from 'next/navigation';
import SiteHeader from '../../components/site-header';
import {findResearch,researchIntake} from '@/lib/research';
import {CLAIM_LABELS,POOL_LABELS,issueLabel,decisionLabel,fieldLabel} from '@/domain/research-records';
export const dynamic='force-dynamic';
const safe=(value:string)=>{try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}};
function Claim({value}:{value:unknown}){
 if(value===null||value===undefined||value==='')return <span className="muted">Not supplied</span>;
 if(typeof value==='boolean')return <span>{value?'Yes':'No'}</span>;
 if(typeof value==='string')return safe(value)?<a href={value} target="_blank" rel="noreferrer">{value}</a>:<span>{value}</span>;
 if(Array.isArray(value))return value.length?<ul>{value.map((v,i)=><li key={i}><Claim value={v}/></li>)}</ul>:<span className="muted">Not supplied</span>;
 if(typeof value==='object')return <dl className="claim-fields">{Object.entries(value).map(([key,v])=><div key={key}><dt>{CLAIM_LABELS[key]??key.replaceAll('_',' ')}</dt><dd><Claim value={v}/></dd></div>)}</dl>;
 return <span>{String(value)}</span>;
}
export default async function ResearchDetail({params}:{params:Promise<{id:string}>}){
 const {id}=await params,row=findResearch(id);if(!row)notFound();const asset=researchIntake().assets.find(a=>a.slug===row.slug&&a.pool===row.pool),source=researchIntake().manifest.find(f=>f.file===row.source_file);
 return <><SiteHeader active="sources"/><main className="reference-page research-detail"><Link href="/research">← Research observations</Link><p className="eyebrow">{POOL_LABELS[row.pool]}</p><h1>{row.name}</h1><p className="reference-lead">{row.identity.status==='linked'?'Linked to a published identity. These incoming field claims still require their own review.':row.identity.status==='investor'?'Investor discovery lead. Its description, team, fund size and address are supplier claims.':'Identity unresolved. We retain the evidence without admitting another company or merging funding history.'}</p>{row.identity.company_slug&&<Link className="button-link" href={'/company/'+row.identity.company_slug}>Open published company profile</Link>}
 <section><h2>What we decided</h2><p>Supplier check: {row.checked_on??'Not dated'} · Intake reviewed {researchIntake().as_of}. This was a consistency and classification review, not an independent recheck of every source.</p>{!!row.issues.length&&<details open><summary>{row.issues.length} flags to review</summary><ul>{row.issues.map(issue=><li key={issue}>{issueLabel(issue)}</li>)}</ul></details>}<div className="decision-grid">{row.decisions.filter(d=>d.field!=='ready_projection'&&(!d.field.includes('.')||d.action==='fix'||d.action==='exclude')).map((d,i)=><article key={i}><strong>{fieldLabel(d.field)}</strong><span>{decisionLabel(d.action)}</span><p>{d.reason}</p></article>)}</div></section>
 <section><h2>Source claims</h2><p>Kept for research. These values do not change published funding totals, fresh job counts, office pins or company admissions.</p>{Object.entries(row.source_claims).filter(([key])=>!['ready_projection','logo'].includes(key)).map(([key,value])=><details className="research-claim" key={key}><summary>{CLAIM_LABELS[key]??key.replaceAll('_',' ')}</summary><Claim value={value}/></details>)}{row.ready_format&&<details className="research-claim"><summary>Ready-format projection of this same entry</summary><Claim value={row.source_claims.ready_projection}/></details>}</section>
 {asset&&<section><h2>Logo asset decision</h2><p>{asset.decision.replaceAll('_',' ')} · {asset.integrity.replaceAll('_',' ')}{asset.flags.length?' · '+asset.flags.map(f=>f.replaceAll('_',' ')).join('; '):''}</p><p>{asset.local_file??'No local asset supplied'}{asset.width?` · ${asset.width} × ${asset.height}`:''}. An intact file is not proof of brand identity.</p>{asset.source_url&&safe(asset.source_url)&&<a href={asset.source_url} target="_blank" rel="noreferrer">Asset source</a>}</section>}
 <section><h2>Original sources</h2><ul className="research-sources">{row.source_urls.map(url=><li key={url}><a href={url} target="_blank" rel="noreferrer">{url}</a></li>)}</ul><details><summary>Evidence fingerprint</summary><p>Source file: {row.source_file}<br/>File SHA-256: <code>{source?.sha256}</code><br/>Source row SHA-256: <code>{row.source_row_sha256}</code></p><p>Original supplied files remain untouched. Private contacts, credentials and full article content are excluded from the public research layer.</p></details></section>
 </main></>;
}
