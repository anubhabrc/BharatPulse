import {categoriesInGroup,categoryByName} from './categories';
import {inCity,metroOf} from './metros';
import {sumUsd} from './notion-archive';
import {MIN_PEERS} from './peer-limits';

/** A median of a handful of companies says nothing. */
export const MIN_FOR_MEDIAN=5;
export const PEER_MATCHES=['category','stage','group'] as const;
export type PeerMatch=typeof PEER_MATCHES[number];
export type PeerPlace='india'|'city';
export interface PeerCompany {slug:string;name:string;category:string|null;cities:string[];stage:string|null;funding_usd:string|null;has_office:boolean;closed:boolean;investors:{slug:string;name:string}[]}
export interface PeerView {
  place:PeerPlace;match:PeerMatch;count:number;with_office:number;
  cities:{name:string;count:number}[];
  funding:{with_amount:number;total_usd:string|null;median_usd:string|null;rank:number|null;ranked_of:number};
  stages:{name:string;count:number}[];stage_known:number;
  investors:{slug:string;name:string;count:number;backs_subject:boolean}[];
  closest:{slug:string;name:string;city:string|null;funding_usd:string|null;reasons:string[]}[];
}
export interface PeerGroup {category:string;group:string;group_categories:string[];city:string|null;stage:string|null;has_funding:boolean;initial:PeerMatch;views:PeerView[]}

const STAGES:[string,RegExp][]=[['Series D or later',/series[ -]*[d-j]\b|pre-?ipo/i],['Series C',/series[ -]*c/i],['Series B',/series[ -]*b/i],['Pre-Series A',/pre[ -]*-?\s*series[ -]*a/i],['Series A',/series[ -]*a/i],['Seed or earlier',/seed|angel/i]];
export const STAGE_ORDER=['Seed or earlier','Pre-Series A','Series A','Series B','Series C','Series D or later'];
/** Latest round whose stage is stated. "Pre-Series B" counts as Series A: the company has not raised its B yet. */
export function peerStage(rounds:{stage:string|null;announced_on:string|null}[]):string|null {
  for(const round of [...rounds].sort((a,b)=>(b.announced_on??'').localeCompare(a.announced_on??''))){
    const label=round.stage??'';if(/not stated/i.test(label))continue;
    const before=label.match(/pre[ -]*-?\s*series[ -]*([b-d])/i);
    if(before)return ({b:'Series A',c:'Series B',d:'Series C'} as Record<string,string>)[before[1].toLowerCase()];
    const found=STAGES.find(([,pattern])=>pattern.test(label));if(found)return found[0];
  }
  return null;
}
const placeName=(company:PeerCompany)=>{const city=company.cities[0];return city?metroOf(city)?.name??city:null;};
const tally=(values:(string|null)[])=>{const counts=new Map<string,number>();for(const value of values)if(value)counts.set(value,(counts.get(value)??0)+1);return [...counts].map(([name,count])=>({name,count}));};
function median(values:string[]):string|null {
  if(values.length<MIN_FOR_MEDIAN)return null;
  const sorted=values.map(Number).sort((a,b)=>a-b),middle=sorted.length>>1;
  return String(Math.round(sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2));
}
function view(subject:PeerCompany,peers:PeerCompany[],place:PeerPlace,match:PeerMatch):PeerView {
  const priced=peers.filter(peer=>peer.funding_usd),own=subject.funding_usd?Number(subject.funding_usd):null;
  const everyone=[subject,...peers],backers=new Map<string,{slug:string;name:string;count:number;backs_subject:boolean}>();
  for(const company of everyone)for(const investor of new Map(company.investors.map(i=>[i.slug,i])).values()){
    const row=backers.get(investor.slug)??{...investor,count:0,backs_subject:false};row.count++;if(company===subject)row.backs_subject=true;backers.set(investor.slug,row);
  }
  const home=placeName(subject),mine=new Set(subject.investors.map(i=>i.slug));
  const closest=peers.map(peer=>{
    const reasons:string[]=[];let score=0;
    const shared=[...new Map(peer.investors.filter(i=>mine.has(i.slug)).map(i=>[i.slug,i.name])).values()];
    if(shared.length){score+=3*Math.min(2,shared.length);reasons.push('Also backed by '+shared[0]);}
    if(subject.stage&&peer.stage===subject.stage){score+=2;reasons.push('Same stage');}
    if(home&&placeName(peer)===home){score+=2;reasons.push('Same city');}
    if(peer.category===subject.category&&match==='group')score+=2;
    if(peer.funding_usd)score+=1;
    const gap=own&&peer.funding_usd?Math.abs(Math.log(Number(peer.funding_usd)/own)):99;
    return {peer,reasons,score,gap};
  }).sort((a,b)=>b.score-a.score||a.gap-b.gap||Number(b.peer.funding_usd??0)-Number(a.peer.funding_usd??0)||a.peer.name.localeCompare(b.peer.name)).slice(0,6)
    .map(({peer,reasons})=>({slug:peer.slug,name:peer.name,city:placeName(peer),funding_usd:peer.funding_usd,reasons}));
  return {place,match,count:peers.length,with_office:peers.filter(peer=>peer.has_office).length,
    cities:tally(peers.map(placeName)).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)),
    funding:{with_amount:priced.length,total_usd:sumUsd(priced.map(peer=>peer.funding_usd)),median_usd:median(priced.map(peer=>peer.funding_usd!)),
      rank:own===null?null:1+priced.filter(peer=>Number(peer.funding_usd)>own).length,ranked_of:priced.length+(own===null?0:1)},
    stages:tally(peers.map(peer=>peer.stage)).sort((a,b)=>STAGE_ORDER.indexOf(a.name)-STAGE_ORDER.indexOf(b.name)),stage_known:peers.filter(peer=>peer.stage).length,
    investors:[...backers.values()].filter(row=>row.count>1).sort((a,b)=>Number(b.backs_subject)-Number(a.backs_subject)||b.count-a.count||a.name.localeCompare(b.name)).slice(0,8),
    closest};
}
/** Nothing here is stored. Every company in the catalog is read again, so a new record appears in its group as soon as it is published. */
export function peerGroup(slug:string,companies:PeerCompany[]):PeerGroup|null {
  const subject=companies.find(company=>company.slug===slug),category=categoryByName(subject?.category);
  if(!subject||!category)return null;
  const others=companies.filter(company=>company.slug!==slug&&!company.closed&&company.category);
  const wider=others.filter(company=>categoryByName(company.category)?.group===category.group),same=wider.filter(company=>company.category===category.name);
  const metro=metroOf(subject.cities[0]),city=metro?.name??subject.cities[0]??null;
  const pools:[PeerMatch,PeerCompany[]][]=[['category',same],...(subject.stage?[['stage',same.filter(company=>company.stage===subject.stage)] as [PeerMatch,PeerCompany[]]]:[]),...(wider.length>same.length?[['group',wider] as [PeerMatch,PeerCompany[]]]:[])];
  const views=pools.flatMap(([match,peers])=>[view(subject,peers,'india',match),...(city?[view(subject,peers.filter(peer=>peer.cities.some(place=>inCity(place,city)||place===city)),'city',match)]:[])]);
  return {category:category.name,group:category.group,group_categories:categoriesInGroup(category.group),city,stage:subject.stage,has_funding:!!subject.funding_usd,
    initial:same.length>=MIN_PEERS||wider.length===same.length?'category':'group',views};
}
