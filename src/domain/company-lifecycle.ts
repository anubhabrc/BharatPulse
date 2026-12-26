import {z} from 'zod';
import type {ArchiveCompany} from './notion-archive';

export const operatingStatuses=['active','acquired','product_acquired','merged','shut_down'] as const;
export type OperatingStatus=typeof operatingStatuses[number];
export const operatingStatusLabels:Record<OperatingStatus,string>={
  active:'Active / no recorded change',
  acquired:'Acquired',
  product_acquired:'Product acquired',
  merged:'Merged',
  shut_down:'Shut down',
};

const party=z.object({name:z.string().min(1),slug:z.string().min(1).optional()});
const date=z.union([z.iso.date(),z.string().regex(/^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/)]).nullable();
const source=z.url().refine(url=>new URL(url).protocol==='https:'&&!new URL(url).username&&!new URL(url).password);
const deal=z.object({
  company:party,acquirer:party,
  kind:z.enum(['acquisition','asset_acquisition','acqui_hire','majority_stake','merger']),
  date,source_url:source,confidence:z.enum(['site_stated','acquirer_stated','filing_or_news','two_independent_profiles','two_independent_sources','profile_only','inferred_from_redirect']),
  /** Set only after checking that this party still owns the company. Without it the site says "Acquired", not "Owned by". */
  owner_checked_on:z.iso.date().optional(),
}).refine(row=>row.confidence!=='inferred_from_redirect'||row.kind==='merger','Redirect evidence supports a merger label only');
const closure=z.object({company:party,kind:z.enum(['closure','inactive_listing']),date,source_url:source});
const productClosure=z.object({company_slug:z.string().min(1),product:z.string().min(1),date,source_url:source});
const ledger=z.object({deals:z.array(deal),closures:z.array(closure),product_closures:z.array(productClosure).default([])});

export type CompanyParty=z.infer<typeof party>;
export type CompanyDeal=z.infer<typeof deal>;
type CompanyClosure=z.infer<typeof closure>;
export interface CompanyLifecycle {
  status:Exclude<OperatingStatus,'active'>|null;
  deals:CompanyDeal[];
  acquisitions:CompanyDeal[];
  /** Checked current owner, e.g. "Owned by RattanIndia Enterprises". */
  ownership?:string;
  closure?:CompanyClosure;
  product_closures?:z.infer<typeof productClosure>[];
}

const dealStatuses:Record<CompanyDeal['kind'],Exclude<OperatingStatus,'active'|'shut_down'>>={
  acquisition:'acquired',
  asset_acquisition:'product_acquired',
  acqui_hire:'acquired',
  majority_stake:'acquired',
  merger:'merged',
};
const priority=['acquired','merged','product_acquired'] as const;

/** Join only the reviewed slug pairs. Keep both parties and all retained source events. */
export function companyLifecycle(companies:ArchiveCompany[],input:unknown):Map<string,CompanyLifecycle>{
  const {deals,closures,product_closures}=ledger.parse(input);
  const results=new Map<string,CompanyLifecycle>();
  const known=new Set(companies.map(company=>company.slug));
  function entry(slug:string):CompanyLifecycle {
    if(!known.has(slug))throw new Error('Lifecycle evidence has unknown company '+slug);
    let row=results.get(slug);
    if(!row){row={status:null,deals:[],acquisitions:[]};results.set(slug,row);}
    return row;
  }
  for(const row of deals){
    if(row.company.slug)entry(row.company.slug).deals.push(row);
    if(row.acquirer.slug&&row.acquirer.slug!==row.company.slug)entry(row.acquirer.slug).acquisitions.push(row);
  }
  for(const row of closures)if(row.company.slug)entry(row.company.slug).closure=row;
  for(const row of product_closures)(entry(row.company_slug).product_closures??=[]).push(row);
  for(const company of companies){
    const legacy=company.directory_profile?.operating_status;
    const existing=results.get(company.slug);
    if(!existing&&!legacy)continue;
    const row=existing??entry(company.slug);
    const statuses=row.deals.map(deal=>dealStatuses[deal.kind]);
    const owner=row.deals.filter(deal=>deal.owner_checked_on&&(deal.kind==='acquisition'||deal.kind==='majority_stake')).sort((a,b)=>b.owner_checked_on!.localeCompare(a.owner_checked_on!))[0];
    if(owner&&!row.closure)row.ownership=`${owner.kind==='majority_stake'?'Majority owned by':'Owned by'} ${owner.acquirer.name}`;
    row.status=row.closure?'shut_down':priority.find(kind=>statuses.includes(kind))??legacy?.kind??null;
  }
  return results;
}

export function formatLifecycleDate(value:string):string {
  if(value.length===4)return value;
  return new Intl.DateTimeFormat('en-IN',{
    month:'short',year:'numeric',timeZone:'UTC',...(value.length===10?{day:'numeric'}:{}),
  }).format(new Date(value.length===7?value+'-01':value));
}
