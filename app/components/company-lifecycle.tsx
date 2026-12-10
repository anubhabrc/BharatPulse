import Link from 'next/link';
import {formatLifecycleDate,type CompanyDeal,type CompanyParty} from '@/domain/company-lifecycle';
import type {ArchiveCompany} from '@/domain/notion-archive';

function Party({party}:{party:CompanyParty}){
  return party.slug?<Link href={`/company/${party.slug}`}>{party.name}</Link>:party.name;
}

function EventDate({value}:{value:string|null}){
  return value?<>{' '}(<time dateTime={value}>{formatLifecycleDate(value)}</time>)</>:null;
}

const outgoing:Record<CompanyDeal['kind'],string>={
  acquisition:'Acquired by',
  asset_acquisition:'Product acquired by',
  acqui_hire:'Team acquired by',
  majority_stake:'Majority stake acquired by',
  merger:'Merged into',
};
const incoming:Record<CompanyDeal['kind'],string>={
  acquisition:'Acquired',
  asset_acquisition:'Product acquired',
  acqui_hire:'Team acquired',
  majority_stake:'Majority stake acquired',
  merger:'Merged into this company',
};

function Evidence({url,confidence}:{url:string;confidence?:CompanyDeal['confidence']}){
  const label=confidence==='inferred_from_redirect'?'Domain redirect':confidence==='profile_only'?'Database profile':'Source';
  return <a href={url} target="_blank" rel="noreferrer">{label}</a>;
}

export default function CompanyLifecycleSection({company}:{company:ArchiveCompany}){
  const legacy=company.directory_profile?.operating_status;
  const lifecycle=company.lifecycle;
  const deals=lifecycle?.deals??[];
  const acquisitions=lifecycle?.acquisitions??[];
  const closure=lifecycle?.closure;
  const productClosures=lifecycle?.product_closures??[];
  const legacyOnly=legacy&&!closure&&!deals.length;
  return <>
    {(closure||deals.length>0||productClosures.length>0||legacyOnly)&&<section className="repository">
      <h2>Operating history</h2>
      <ul className="company-lifecycle-events">
        {closure&&<li>{closure.kind==='inactive_listing'?'Listed as inactive':'Shut down'}<EventDate value={closure.date}/> · <Evidence url={closure.source_url}/></li>}
        {productClosures.map(row=><li key={row.source_url}>{row.product} shut down<EventDate value={row.date}/> · <Evidence url={row.source_url}/></li>)}
        {deals.map(row=><li key={`${row.kind}:${row.source_url}`}>{row.confidence==='profile_only'?'Reported ':''}{row.confidence==='profile_only'?outgoing[row.kind].toLowerCase():outgoing[row.kind]} <Party party={row.acquirer}/><EventDate value={row.date}/> · <Evidence url={row.source_url} confidence={row.confidence}/></li>)}
        {legacyOnly&&<li>{legacy.kind==='shut_down'?'Reported shut down':legacy.kind==='product_acquired'?'Product acquired':'Reported acquired'}{legacy.acquired_by&&<> by {legacy.acquired_by}</>} · <Evidence url={legacy.source_url}/></li>}
      </ul>
    </section>}
    {acquisitions.length>0&&<section className="repository">
      <h2>Acquisitions</h2>
      <ul className="company-lifecycle-events">
        {acquisitions.map(row=><li key={`${row.company.name}:${row.kind}:${row.source_url}`}><Party party={row.company}/> · {incoming[row.kind]}<EventDate value={row.date}/> · <Evidence url={row.source_url} confidence={row.confidence}/></li>)}
      </ul>
    </section>}
  </>;
}
