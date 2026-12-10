import 'server-only';
import {catalog as identities,directoryEntries} from './catalog';
import {companyInfo} from './company-info';
import {offices} from './offices';
import {companyJobs,jobs} from './jobs';
import {freshnessCache,jobFreshnessBoundaries} from '@/domain/jobs';
import {news} from './news';
import cityExclusions from '../../data/bengaluru-scope-exclusions.json';
import geography from '../../data/bengaluru-geo-scope.json';
import lifecycle from '../../data/company-lifecycle.json';
import {bengaluruPeriphery} from '@/domain/bengaluru-geo-scope';
import {companyLifecycle} from '@/domain/company-lifecycle';
import {buildCompanyFacts,summarizeRows} from '@/domain/company-facts';
import {companyFiltersSchema,filterArchiveRows} from '@/domain/archive-queries';
const info=new Map(companyInfo.map(c=>[c.slug,c])),officeLookup=new Map(offices.map(o=>[o.company_slug,o]));
const edgeOfCity=bengaluruPeriphery(identities.companies,geography);
const operatingHistory=companyLifecycle(identities.companies,lifecycle);
const outsideBengaluru=new Set(cityExclusions.records.map(record=>record.company_slug));
// The snapshot is immutable for the life of a deployment, so company facts are built lazily and reused instead of on
// every `catalog.companies` access. Job facts depend on the clock (a feed older than stale_after_hours is hidden), so the
// cache is rebuilt whenever the time crosses a feed's freshness boundary; everything else in it is stable.
const newsCounts=new Map<string,number>();for(const item of news.items)for(const slug of item.company_slugs)newsCounts.set(slug,(newsCounts.get(slug)??0)+1);
function buildCompanies(now:Date){return identities.companies.map(company=>({...company,...(outsideBengaluru.has(company.slug)?{excluded_city_cohorts:['Bengaluru']}:{}),bengaluru_geography:edgeOfCity.get(company.slug),lifecycle:operatingHistory.get(company.slug),facts:buildCompanyFacts(company,info.get(company.slug),officeLookup.get(company.slug),{jobs:companyJobs(company.slug,now),newsCount:newsCounts.get(company.slug)??0})}));}
const companiesAt=freshnessCache(jobFreshnessBoundaries(jobs),buildCompanies);
export const catalog={...identities,get companies(){return companiesAt();}};
export const factsForCompany=(slug:string)=>catalog.companies.find(c=>c.slug===slug)?.facts;
export const allRows=()=>filterArchiveRows(catalog,companyFiltersSchema.parse({}),offices);
export const universeSummary={...summarizeRows(allRows(),offices),bengaluru:summarizeRows(filterArchiveRows(catalog,companyFiltersSchema.parse({city:'Bengaluru'}),offices),offices),profiles:companyInfo.length,reviewed_admissions:directoryEntries.length};
