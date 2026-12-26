import 'server-only';
import {catalog as identities} from './catalog';
import {companyInfo} from './company-info';
import {offices} from './offices';
import {companyJobs,jobs} from './jobs';
import {freshnessCache,jobFreshnessBoundaries} from '@/domain/jobs';
import {news} from './news';
import cityExclusions from '../../data/bengaluru-scope-exclusions.json';
import geography from '../../data/bengaluru-geo-scope.json';
import lifecycle from '../../data/company-lifecycle.json';
import logoManifest from '../../data/company-logos.json';
import reviewedCategories from '../../data/company-categories.json';
import {bengaluruPeriphery} from '@/domain/bengaluru-geo-scope';
import {companyLifecycle} from '@/domain/company-lifecycle';
import {publishedCompanyLogo} from '@/domain/company-logo';
import {canonicalCompanySlug} from '@/domain/company-merges';
import {buildCompanyFacts,summarizeRows} from '@/domain/company-facts';
import {companyFiltersSchema,filterArchiveRows} from '@/domain/archive-queries';
import type {CompanySource} from '@/domain/notion-archive';

const infoBySlug=new Map(companyInfo.map(info=>[info.slug,info]));
const officeBySlug=new Map<string,typeof offices[number]>();for(const office of offices)if(!officeBySlug.has(office.company_slug))officeBySlug.set(office.company_slug,office);
const logoBySlug=new Map<string,typeof logoManifest.logos[number]>();
// Own logo first; a merged duplicate's logo stands in only when the canonical company has none (#114).
for(const logo of logoManifest.logos.filter(logo=>publishedCompanyLogo(logo.company_slug)).sort((a,b)=>Number(canonicalCompanySlug(a.company_slug)!==a.company_slug)-Number(canonicalCompanySlug(b.company_slug)!==b.company_slug)))
  if(!logoBySlug.has(canonicalCompanySlug(logo.company_slug)))logoBySlug.set(canonicalCompanySlug(logo.company_slug),logo);
const edgeOfCity=bengaluruPeriphery(identities.companies,geography);
const operatingHistory=companyLifecycle(identities.companies,lifecycle);
const outsideBengaluru=new Set(cityExclusions.records.map(record=>record.company_slug));

const master=identities.companies.map(company=>{
  const info=infoBySlug.get(company.slug),office=officeBySlug.get(company.slug),logo=logoBySlug.get(company.slug);
  const profile=company.directory_profile;
  const sources:CompanySource[]=[];
  if(company.rounds.length)sources.push({field:'funding',url:identities.source_url,checked_on:identities.retrieved_at.slice(0,10)});
  if(profile)sources.push({field:'presence',url:profile.bengaluru_proof?.url??profile.india_presence.source_url,checked_on:profile.admission.checked_on});
  if(info)sources.push({field:'description',url:info.description.source_url,checked_on:info.checked_on});
  if(office)sources.push(
    {field:'office_address',url:office.address_source_url,checked_on:office.checked_on},
    {field:'office_point',url:office.coordinate_source_url,checked_on:office.checked_on},
  );
  if(logo)sources.push({field:'logo',url:logo.source_url,checked_on:logo.checked_on});
  if(profile?.incorporated)sources.push({field:'legal_identity',url:'https://mcacdm.nic.in/company-master-details',checked_on:profile.admission.checked_on});

  return {
    record:{
      ...company,sources,bengaluru_geography:edgeOfCity.get(company.slug),lifecycle:operatingHistory.get(company.slug),
      ...(outsideBengaluru.has(company.slug)?{excluded_city_cohorts:['Bengaluru']}:{}),
    },
    info,office,hasLogo:!!logo,
  };
});

// Source facts are static for the life of a deployment. The cache refreshes only when a jobs feed crosses its freshness boundary.
const newsCounts=new Map<string,number>();
for(const item of news.items)for(const slug of item.company_slugs)newsCounts.set(slug,(newsCounts.get(slug)??0)+1);
const companiesAt=freshnessCache(jobFreshnessBoundaries(jobs),(now:Date)=>master.map(({record,info,office,hasLogo})=>({
  ...record,facts:buildCompanyFacts(record,info,office,{hasLogo,reviewedCategory:(reviewedCategories.categories as Record<string,string>)[record.slug],jobs:companyJobs(record.slug,now),newsCount:newsCounts.get(record.slug)??0}),
})));
export const catalog={...identities,get companies(){return companiesAt();}};
export const factsForCompany=(slug:string)=>catalog.companies.find(company=>company.slug===slug)?.facts;
export const allRows=()=>filterArchiveRows(catalog,companyFiltersSchema.parse({}),offices);
export const universeSummary={
  ...summarizeRows(allRows(),offices),
  bengaluru:summarizeRows(filterArchiveRows(catalog,companyFiltersSchema.parse({city:'Bengaluru'}),offices),offices),
};
