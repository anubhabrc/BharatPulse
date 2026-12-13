import 'server-only';
import {catalog} from './universe';
import {buildSearchDoc,WEIGHT,type SearchDoc,type SearchField} from '@/domain/search';
import {companySearchFields} from '@/domain/archive-queries';
import {KIND_LABELS,ORIGIN_SHORT,type Investor} from './investors';

const companies=new Map(catalog.companies.map(company=>[company.slug,company]));
/** A portfolio company's own search fields, lowered so an investor's own name and focus still rank first. */
const backed=(slug:string|null|undefined,name:string,scale:number):SearchField[]=>{
  const company=slug?companies.get(slug):undefined;
  const base:SearchField[]=[{text:name,weight:WEIGHT.founder,label:name}];
  return company?[...base,...companySearchFields(company).map(field=>({...field,weight:Math.max(1,Math.round(field.weight*scale)),label:field.weight>=WEIGHT.alias?company.brand_name:field.label}))]:base;
};
const investorDocs=new WeakMap<Investor,SearchDoc>();
/** Firm name, type, focus and description first; then every portfolio company or deal by name, brand, sector or what it does. */
export function investorSearchDoc(investor:Investor):SearchDoc {
  let doc=investorDocs.get(investor);
  if(!doc){
    doc=buildSearchDoc([
      {text:investor.name,weight:WEIGHT.name},{text:investor.slug.replaceAll('-',' '),weight:WEIGHT.alias},
      {text:investor.website?new URL(investor.website).hostname.replace(/^www\./,''):null,weight:WEIGHT.domain},
      ...investor.focus.map(focus=>({text:focus,weight:WEIGHT.sector})),
      {text:KIND_LABELS[investor.kind],weight:WEIGHT.tag},{text:ORIGIN_SHORT[investor.origin],weight:WEIGHT.other},
      {text:investor.description,weight:WEIGHT.description},
      ...investor.portfolio.flatMap(item=>backed(item.company_slug,item.company_name??item.name,0.3)),
      ...investor.deals.flatMap(deal=>backed(deal.company_slug,deal.company_name,0.3)),
    ]);
    investorDocs.set(investor,doc);
  }
  return doc;
}
type PortfolioItem=Investor['portfolio'][number];
const portfolioDocs=new WeakMap<PortfolioItem,SearchDoc>();
/** One portfolio entry: its listed name, programme and place, plus the matched company's brands, sector and description. */
export function portfolioSearchDoc(item:PortfolioItem):SearchDoc {
  let doc=portfolioDocs.get(item);
  if(!doc){
    const company=item.company_slug?companies.get(item.company_slug):undefined;
    doc=buildSearchDoc([{text:item.name,weight:WEIGHT.name},{text:item.programme,weight:WEIGHT.tag},{text:item.location,weight:WEIGHT.place},...(company?companySearchFields(company):[])]);
    portfolioDocs.set(item,doc);
  }
  return doc;
}
