import 'server-only';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
/** Investors, accelerators, incubators and programmes (built by scripts/build-investors.mjs). Server-only, loaded once. */
export type InvestorKind='vc'|'corporate_vc'|'family_office'|'venture_debt'|'accelerator'|'incubator'|'angel_platform'|'government_programme'|'growth_equity'|'dfi'|'other'|'unclassified';
export type InvestorOrigin='india'|'global_with_india_team'|'foreign'|'unknown';
export interface PortfolioRow{name:string;website:string|null;company_slug:string|null;company_name:string|null;matched_by:'website'|'name'|null;source:string;programme?:string;year?:string;status?:string;location?:string}
export interface Deal{company_slug:string;company_name:string;city:string|null;stage:string|null;amount_usd:string|null;announced_on:string|null;role:'lead'|'participant';article_url:string}
export interface Investor{slug:string;name:string;kind:InvestorKind;origin:InvestorOrigin;origin_basis:string;website:string|null;description:string|null;
  description_source:{label:string;research_id:string}|null;focus:string[];area:string|null;portfolio:PortfolioRow[];
  portfolio_sources:{id:string;url:string;captured_on:string;method:string;count:number;shown:number;india_only?:boolean;not_indian?:number}[];deals:Deal[];
  stats:{portfolio:number;portfolio_in_directory:number;deals:number;lead_deals:number;companies_in_directory:number;latest_deal:string|null;top_cities:{city:string;count:number}[]}}
export interface CompanyInvestorLink{investor:string;name:string;kind:InvestorKind;basis:'portfolio'|'headline_lead'|'headline_participant';source?:string;announced_on?:string|null;article_url?:string}
interface InvestorData{coverage:Record<string,number>;name_conflicts:{name:string;row_domain:string;company_slug:string;company_domain:string}[];origins:Record<InvestorOrigin,string>;archive_retrieved_at:string;investors:Investor[];by_company:Record<string,CompanyInvestorLink[]>}
let data:InvestorData|undefined;
export const investorData=()=>data??=JSON.parse(readFileSync(join(process.cwd(),'data/investors.json'),'utf8')) as InvestorData;
export const findInvestor=(slug:string)=>investorData().investors.find(i=>i.slug===slug);
export const investorsForCompany=(slug:string)=>investorData().by_company[slug]??[];
export const KIND_LABELS:Record<InvestorKind,string>={vc:'Venture capital',corporate_vc:'Corporate VC',family_office:'Family office',venture_debt:'Venture debt / credit',accelerator:'Accelerator',incubator:'Incubator',angel_platform:'Angel network',government_programme:'Government programme',growth_equity:'Growth equity',dfi:'Development finance',other:'Other investor',unclassified:'Not yet classified'};
export const ORIGIN_SHORT:Record<InvestorOrigin,string>={india:'Indian',global_with_india_team:'Global · India team',foreign:'Foreign',unknown:'Origin unknown'};
