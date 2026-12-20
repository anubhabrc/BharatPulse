import review from '../../data/company-website-review.json';
import type {ArchiveSnapshot} from './notion-archive';

const hostname=(url:URL)=>url.hostname.replace(/\.$/,'').replace(/^www\./,'');
const withdrawn=new Map(review.records.map(row=>[hostname(new URL(row.url)),row.website_status]));
// Per-company corrections where the source recorded a profile or news link instead of the company site (#115).
const corrections=new Map((review.corrections??[]).map(row=>[row.slug,row.url]));


function domainStatus(url:URL):string|undefined {
  const host=hostname(url);
  for(const [domain,status] of withdrawn){
    if(host===domain||host.endsWith('.'+domain))return status;
  }
}

export function publicWebsiteLink(value:string|null):string|null {
  if(!value)return null;
  try{
    const url=new URL(value);
    return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password&&!domainStatus(url)?value:null;
  }catch{
    return null;
  }
}

export function applyWebsiteReviews(catalog:ArchiveSnapshot):ArchiveSnapshot {
  return {...catalog,companies:catalog.companies.map(company=>{
    const corrected=corrections.get(company.slug);
    if(corrected)company={...company,website_url:corrected};
    if(!company.website_url)return company;
    const website_status=domainStatus(new URL(company.website_url));
    return website_status?{...company,website_url:null,website_status}:company;
  })};
}
