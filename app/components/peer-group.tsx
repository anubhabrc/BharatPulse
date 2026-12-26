'use client';
import {useState} from 'react';
import Link from 'next/link';
import CompanyMark from './company-mark';
import {MIN_PEERS} from '@/domain/peer-limits';
import type {PeerGroup,PeerMatch,PeerPlace} from '@/domain/peers';
import {compactUsd} from '@/domain/presentation';

const plural=(count:number,one:string,many:string)=>`${count.toLocaleString('en-IN')} ${count===1?one:many}`;
const ordinal=(n:number)=>n+(n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'} as Record<number,string>)[n%10]??'th');
function Bars({rows,total}:{rows:{name:string;count:number}[];total:number}){
  return <ul className="peer-bars">{rows.map(row=><li key={row.name}><span>{row.name}</span><i aria-hidden="true"><b style={{width:`${Math.max(3,100*row.count/total)}%`}}/></i><strong>{row.count}</strong></li>)}</ul>;
}
export default function PeerGroupPanel({name,peers}:{name:string;peers:PeerGroup|null}){
  const [place,setPlace]=useState<PeerPlace>('india'),[match,setMatch]=useState<PeerMatch>(peers?.initial??'category');
  if(!peers)return <section className="repository peer-group"><h2>Peer group</h2><p className="muted">{name} is not in a peer group yet: there is no sector or description on record to sort it by.</p></section>;
  const view=peers.views.find(row=>row.place===place&&row.match===match)??peers.views[0],{funding}=view;
  const where=view.place==='city'?` in ${peers.city}`:' across India';
  const matches:[PeerMatch,string][]=([['stage',`${peers.category} · ${peers.stage}`],['category',peers.category],['group',`All ${peers.group}`]] as [PeerMatch,string][]).filter(([key])=>peers.views.some(row=>row.match===key));
  const rules=JSON.stringify({mode:'all',rules:[{field:'category',op:'any_of',value:view.match==='group'?peers.group_categories:[peers.category]}]});
  const query=new URLSearchParams({city:view.place==='city'?peers.city??'':'',rules});
  const mapQuery=new URLSearchParams({city:peers.city??'',rules});
  const cities=view.cities.slice(0,4),rest=view.cities.slice(4).reduce((sum,row)=>sum+row.count,0);
  return <section className="repository peer-group" aria-labelledby="peer-group-title">
    <div className="section-head"><h2 id="peer-group-title">Peer group</h2><span>{plural(view.count,'peer','peers')}{where}</span></div>
    <p className="muted">Companies in the same category as {name}. Being listed here does not mean they compete.</p>
    <div className="peer-controls">
      <div role="group" aria-label="Which companies count as peers">{matches.map(([key,label])=><button key={key} type="button" aria-pressed={view.match===key} onClick={()=>setMatch(key)}>{label}</button>)}</div>
      {peers.city&&<div role="group" aria-label="Where"><button type="button" aria-pressed={view.place==='india'} onClick={()=>setPlace('india')}>All India</button><button type="button" aria-pressed={view.place==='city'} onClick={()=>setPlace('city')}>{peers.city}</button></div>}
    </div>
    {view.count<MIN_PEERS&&<p className="peer-note">{view.count?`Only ${plural(view.count,'peer','peers')} here, so treat the figures with care.`:'No peers here yet.'}{(view.place==='city'||view.match!=='group')&&' Try a wider group.'}</p>}
    {view.count>0&&<>
      <dl className="peer-metrics">
        <div><dt>Peers</dt><dd>{view.count.toLocaleString('en-IN')}</dd></div>
        <div><dt>Peer funding since 2024</dt><dd>{funding.with_amount?compactUsd(funding.total_usd):'None on record'}</dd></div>
        <div><dt>Median peer</dt><dd>{funding.median_usd?compactUsd(funding.median_usd):'Too few'}</dd></div>
        <div><dt>{name}</dt><dd>{funding.rank?`${ordinal(funding.rank)} of ${funding.ranked_of}`:'Not ranked'}</dd></div>
      </dl>
      <p className="peer-note">Funding covers rounds announced since 2024 with a disclosed amount: {funding.with_amount} of {plural(view.count,'peer','peers')}. Earlier money is not counted.{!funding.rank&&` ${name} has no such round on record, so it is not ranked. That does not mean it never raised.`}</p>
      <div className="peer-columns">
        <div><h3>Where they are</h3><Bars rows={rest?[...cities,{name:'Other cities',count:rest}]:cities} total={view.count}/></div>
        {view.stages.length>0&&<div><h3>Latest stage</h3><Bars rows={view.stages} total={view.stage_known}/><small className="muted">Stated for {view.stage_known} of {view.count}.</small></div>}
        {view.investors.length>0&&<div><h3>Investors in this group</h3><ul className="peer-investors">{view.investors.map(row=><li key={row.slug}><Link href={`/vcs/${row.slug}`}>{row.name}</Link><span>{row.count} companies{row.backs_subject&&<em> · backs {name}</em>}</span></li>)}</ul></div>}
      </div>
      <h3>Closest peers</h3>
      <ul className="peer-closest">{view.closest.map(peer=><li key={peer.slug}><Link prefetch={false} href={`/company/${peer.slug}`}><CompanyMark slug={peer.slug} name={peer.name}/><span><strong>{peer.name}</strong><small>{[peer.city,peer.funding_usd&&compactUsd(peer.funding_usd)].filter(Boolean).join(' · ')||'City not recorded'}</small>{peer.reasons.length>0&&<small className="peer-reasons">{peer.reasons.join(' · ')}</small>}</span></Link></li>)}</ul>
      <p className="peer-links"><Link href={'/directory?'+query}>See the full group in the directory →</Link>{view.with_office>0&&peers.city&&<Link href={'/?'+mapQuery}>Open {peers.city} peers on the map →</Link>}</p>
    </>}
  </section>;
}
