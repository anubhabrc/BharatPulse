import {categorize,categoryById,type CategoryBasis} from './categories';
import type {ArchiveCompany} from './notion-archive';
import type {CompanyInfo} from './company-info';
import type {OfficeLocation} from './offices';
import {cityLabel} from './city-names';
import {sumUsd} from './notion-archive';

/** Only published/reviewed facts feed public filters and totals. Intake claims live separately. */
export interface CompanyFacts {
  name:string;aliases:string[];description:string|null;founders:string[];founded_year:number|null;
  cities:string[];hq_city:string|null;hq_country:string|null;sector:string|null;sector_groups:string[];
  /** Fixed category for peer groups, worked out from the label and description (src/domain/categories.ts). */
  category:string|null;category_basis:CategoryBasis|null;
  stages:string[];funding_usd:string|null;funding_events:number;transaction_types:string[];last_funding:string|null;
  has_profile:boolean;has_office:boolean;has_logo:boolean;legal_identity:boolean;has_funding:boolean;
  office_precision:string|null;office_kind:string|null;areas:string[];
  careers:boolean;tags:string[];jobs_india:number|null;jobs_bengaluru:number|null;job_titles:string[];job_workplaces:string[];
  news_count:number;profile_checked:string|null;office_checked:string|null;
}
export const ADDRESS_AREAS=[
  {name:'Indiranagar',match:/indiranagar/i},{name:'Koramangala',match:/koramangala/i},{name:'HSR Layout',match:/\bhsr\b/i},
  {name:'Bellandur / ORR',match:/bellandur|bellanduru|kadubeesanahalli|devarabisanahalli|devarabeesanahalli|marathahalli/i},
  {name:'Whitefield',match:/whitefield|itpl|hoodi|mahadevapura/i},{name:'Hebbal',match:/hebbal/i},
  {name:'Electronic City',match:/electronic city|electronics city|bommasandra/i},{name:'Jayanagar',match:/jayanagar/i},
  {name:'Domlur',match:/domlur|amarjyothi|amarjyoti/i},{name:'Yelahanka',match:/yelahanka/i},
  {name:'Bannerghatta / Arekere',match:/bannerghatta|arekere/i},{name:'Richmond / CBD',match:/richmond|residency road|church street|lavelle|kasturba|st\.? mark/i},
] as const;
const GROUPS:[string,RegExp][]=[['AI & data',/\bai\b|artificial intelligence|machine learning|data|analytics/i],['Financial services',/fintech|financial|lending|payments|bank|wealth|insurance|credit/i],['Health & life sciences',/health|medtech|biotech|pharma|therapeut|drug|diagnostic/i],['Software & business tools',/saas|software|enterprise|developer|cloud|procurement|cyber|hrtech/i],['Climate & energy',/climate|energy|clean|solar|sustainab|carbon|recycl|water/i],['Mobility & logistics',/mobility|logistics|\bev\b|electric vehicle|transport|automotive|delivery/i],['Consumer & commerce',/consumer|commerce|retail|d2c|brand|apparel|food|beauty|fashion|jewellery/i],['Education & work',/edtech|education|learning|recruit|gig work|job|workforce/i],['Industry & deep tech',/deeptech|deep tech|robot|manufactur|semiconductor|aerospace|space|industrial|hardware/i],['Agriculture',/agri|agricult|dairy/i]];
export const sectorGroups=(sector:string|null)=>sector?GROUPS.filter(([,pattern])=>pattern.test(sector)).map(([name])=>name):[];
export function buildCompanyFacts(company:ArchiveCompany,info:CompanyInfo|undefined,office:OfficeLocation|undefined,signals:{jobs?:{stale:boolean;india:number|null;bengaluru:number|null;items:{title:string;workplace:string}[]}|null;newsCount?:number;hasLogo?:boolean;reviewedCategory?:string}={}):CompanyFacts{
  const profile=company.directory_profile,job=signals.jobs&&!signals.jobs.stale?signals.jobs:null;
  const hasProfile=Boolean(info||profile?.legal_name||profile?.incorporated||profile?.founded_year||profile?.founders.length);
  const description=info?.description.text??profile?.description?.text??null,category=categorize({sector:company.sector,description},signals.reviewedCategory);
  return {name:company.brand_name,aliases:company.reported_names,description,founders:info?.founders.map(f=>f.name)??profile?.founders.map(f=>f.name)??[],founded_year:info?.founded_year?.value??profile?.founded_year?.value??null,
    cities:[...new Set([company.city,...profile?.india_presence.cities??[],office?.city].map(cityLabel).filter((c):c is string=>!!c))],hq_city:profile?.headquarters?.city??null,hq_country:profile?.headquarters?.country??null,sector:company.sector,sector_groups:sectorGroups(company.sector),category:categoryById(category?.id)?.name??null,category_basis:category?.basis??null,
    stages:[...new Set(company.rounds.flatMap(r=>r.stage?[r.stage]:[]))],funding_usd:company.tracked_amount_usd,funding_events:company.rounds.length,transaction_types:[...new Set(company.rounds.map(r=>r.transaction_type))],last_funding:company.latest_announced_on,
    has_profile:hasProfile,has_office:!!office,has_logo:!!signals.hasLogo,
    legal_identity:!!(profile?.legal_name||profile?.incorporated||profile?.bengaluru_proof?.registration),has_funding:company.rounds.length>0,office_precision:office?.precision??null,office_kind:office?.kind??null,areas:office?ADDRESS_AREAS.filter(area=>area.match.test(office.address)).map(area=>area.name):[],
    careers:!!profile?.careers,tags:profile?.tags.map(t=>t.label)??[],jobs_india:job?.india??null,jobs_bengaluru:job?.bengaluru??null,job_titles:job?.items.map(j=>j.title)??[],job_workplaces:job?[...new Set(job.items.map(j=>j.workplace).filter(w=>w!=='unknown'))]:[],news_count:signals.newsCount??0,profile_checked:info?.checked_on??(hasProfile?profile?.admission.checked_on??null:null),office_checked:office?.checked_on??null};
}
export function summarizeRows(rows:{slug:string;tracked_event_count:number;tracked_amount_usd:string|null}[],offices:{company_slug:string}[]){
  const bySlug=new Map<string,(typeof rows)[number]>();
  for(const row of rows){const previous=bySlug.get(row.slug);if(previous&&(previous.tracked_event_count!==row.tracked_event_count||previous.tracked_amount_usd!==row.tracked_amount_usd))throw Error('Conflicting calculated rows for '+row.slug);bySlug.set(row.slug,row);}
  const unique=[...bySlug.values()],slugs=new Set(unique.map(row=>row.slug));
  return {companies:unique.length,offices:new Set(offices.filter(o=>slugs.has(o.company_slug)).map(o=>o.company_slug)).size,events:unique.reduce((n,row)=>n+row.tracked_event_count,0),funding_usd:sumUsd(unique.map(row=>row.tracked_amount_usd)),companies_without_funding_history:unique.filter(row=>!row.tracked_event_count).length};
}
