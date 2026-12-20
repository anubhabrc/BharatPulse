import 'server-only';
import info from '../../data/company-info.json';
import {parseCompanyInfo} from '@/domain/company-info';
import {catalog,directoryEntries} from './catalog';
import {canonicalCompanySlug,preferCanonical} from '@/domain/company-merges';
const known=new Set(catalog.companies.map(company=>company.slug));
const previous=preferCanonical(info.companies.filter(profile=>known.has(canonicalCompanySlug(profile.slug))),profile=>profile.slug,(_,canonical)=>canonical);
const profiles=new Map(previous.map(profile=>[canonicalCompanySlug(profile.slug),{...profile,slug:canonicalCompanySlug(profile.slug)}]));
for(const entry of directoryEntries){
  const old=profiles.get(entry.slug),description=entry.description??old?.description;
  if(!description)continue;
  profiles.set(entry.slug,{slug:entry.slug,description,founders:entry.founders.length?entry.founders:old?.founders??[],
    founded_year:entry.bengaluru_proof?entry.founded_year:entry.founded_year??old?.founded_year??null,checked_on:entry.description?entry.admission.checked_on:old?.checked_on??entry.admission.checked_on});
}
export const companyInfo=parseCompanyInfo([...profiles.values()],[...known]);
export const findCompanyInfo=(slug:string)=>companyInfo.find(company=>company.slug===slug);
