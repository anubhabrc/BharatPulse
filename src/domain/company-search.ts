import {buildSearchDoc,parseQuery,scoreSearch,WEIGHT,type SearchDoc} from './search';
export interface SearchCompany {slug:string;name:string;aliases?:string[];sector?:string|null;city?:string|null}
export interface SuggestedCompany extends SearchCompany {via?:string}
const docs=new WeakMap<SearchCompany,SearchDoc>();
const docOf=(company:SearchCompany)=>{let doc=docs.get(company);if(!doc){doc=buildSearchDoc([{text:company.name,weight:WEIGHT.name},...(company.aliases??[]).map(alias=>({text:alias,weight:WEIGHT.alias,label:alias})),{text:company.sector,weight:WEIGHT.sector},{text:company.city,weight:WEIGHT.place}]);docs.set(company,doc);}return doc;};
const same=(a:string,b:string)=>a.toLocaleLowerCase('en').replace(/[^a-z0-9]/g,'')===b.toLocaleLowerCase('en').replace(/[^a-z0-9]/g,'');
/** Type-ahead suggestions: names, brands and aliases first (with typo tolerance), then sector and city words. */
export function suggestCompanies(companies:SearchCompany[],query:string,limit=6):SuggestedCompany[]{
  const parsed=parseQuery(query);if(!parsed.terms.length)return [];
  return companies.flatMap(company=>{const hit=scoreSearch(docOf(company),parsed);return hit?[{company,hit}]:[];})
    .sort((a,b)=>b.hit.score-a.hit.score||a.company.name.localeCompare(b.company.name)||a.company.slug.localeCompare(b.company.slug))
    .slice(0,limit).map(({company,hit})=>hit.label&&!same(hit.label,company.name)?{...company,via:hit.label}:company);
}
