export interface ResearchDecision {field:string;action:'retain_claim'|'use_published'|'retain_lead'|'reserve_asset'|'exclude'|'fix'|'reference_only';reason:string}
export interface ResearchObservation {
 id:string;slug:string;name:string;pool:string;source_file:string;source_row_sha256:string;checked_on:string|null;
 identity:{status:'linked'|'unresolved'|'investor';company_slug:string|null;method:string;candidates:string[]};
 ready_format:boolean;source_claims:Record<string,unknown>;issues:string[];resolved_issues:string[];decisions:ResearchDecision[];source_urls:string[];
}
export interface ResearchAsset {slug:string;pool:string;source_url:string|null;local_file:string|null;sha256:string|null;format:string|null;width:number|null;height:number|null;integrity:string;flags:string[];decision:string}
export interface ResearchIntake {schema_version:1;as_of:string;manifest:{file:string;bytes:number;sha256:string}[];catalog_context:{file:string;bytes:number;sha256:string}[];summary:Record<string,number>;field_ledger:{field:string;observations:number;action:string;reason:string}[];observations:ResearchObservation[];assets:ResearchAsset[]}
const PRIVATE_KEY=/(?:^|_)(?:email|phone|mobile|password|credential|secret|token|api_key|contact_details|article_body|full_text|raw_html)(?:$|_)/i;
/** Keep useful source claims; remove private contacts, credentials and article bodies before publication. */
export function cleanResearchClaims(input:unknown,decisions:ResearchDecision[],path=''):unknown{
 if(Array.isArray(input))return input.map(value=>cleanResearchClaims(value,decisions,path+'[]'));
 if(input&&typeof input==='object')return Object.fromEntries(Object.entries(input).filter(([key])=>{if(PRIVATE_KEY.test(key)){decisions.push({field:path?path+'.'+key:key,action:'exclude',reason:'Private contacts, credentials and full article content are not part of this dataset.'});return false;}return true;}).map(([key,value])=>[key,cleanResearchClaims(value,decisions,path?path+'.'+key:key)]));
 if(typeof input!=='string')return input;
 let value=input.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[contact removed]').replace(/\+\d{1,3}[\s().-]*\d(?:[\s().-]*\d){7,12}/g,'[contact removed]').replace(/\b(?:tel|phone|mobile|call|whatsapp)\s*[:=]?\s*\+?\d[\d\s().-]{7,}\d/gi,'[contact removed]');
 if(value!==input)decisions.push({field:path,action:'exclude',reason:'Contact text removed; original source row is retained locally and identified by its hash.'});
 if(/^https?:\/\//i.test(value)){
  try{const url=new URL(value);if(url.username||url.password||[...url.searchParams.keys()].some(k=>/token|secret|password|api.?key|auth|email|phone/i.test(k))){decisions.push({field:path,action:'exclude',reason:'Credential or private-contact URL omitted.'});return null;}
   for(const key of [...url.searchParams.keys()])if(/^utm_/i.test(key)||['fbclid','gclid'].includes(key))url.searchParams.delete(key);
   value=url.toString();if(value!==input)decisions.push({field:path,action:'fix',reason:'Normalized URL and removed tracking parameters; source identity retained.'});
  }catch{decisions.push({field:path,action:'retain_lead',reason:'Malformed URL retained as a research lead, not a clickable source.'});}
 }
 return value;
}
export function researchText(row:ResearchObservation):string{return [row.name,row.slug,row.pool,...row.issues,...row.source_urls,JSON.stringify(row.source_claims)].join(' ').toLocaleLowerCase('en');}
export const POOL_LABELS:Record<string,string>={active_directory:'Active-company leads',flagged_for_review:'Flagged company leads',closed_or_acquired_archive:'Historical / acquired leads',quarantine:'Quarantine',vc_directory:'Investor leads'};
export const CLAIM_LABELS:Record<string,string>={aliases:'Alternate names',website:'Website',description:'Description',sector:'Sector / business model',stage:'Stage / status',founded_year:'Founding year',founders:'Founders',socials:'Public company channels',careers:'Careers page',hiring:'Hiring leads',headquarters:'Global HQ claim',india_presence:'India footprint / location leads',location:'Office research evidence',funding:'Funding / team-size leads',investors:'Reported investor relationships',tags:'Discovery tags',evidence:'Source evidence',verification:'Supplier review labels',logo:'Asset reference',name:'Investor name',kind:'Investor type',tagline:'Tagline',area:'Area lead',hsr_location:'Location lead',lat:'Latitude lead',lng:'Longitude lead',founder_links:'Public team links',detail_url:'Original directory entry',office:'Office address claim',fund_size:'Fund-size / AUM claim',sources:'Source families',brand_name:'Name',slug:'Source ID',flag_tier:'Supplier flag tier'};
const ISSUE_LABELS:Record<string,string>={
 zero_jobs_not_a_verified_vacancy_count:'A supplied zero job count does not prove there are no vacancies',
 establishment_only_http_liveness_or_presence:'A working website or city mention alone does not establish the business',
 establishment_is_only_http_liveness:'The website responded, but business activity needs stronger evidence',
 missing_founders:'Founder information was not supplied',no_external_corroboration_beyond_map:'Only the original map supports this entry; another source is needed',
 bengaluru_not_explicit_on_crawled_pages:'The checked pages did not explicitly establish a Bengaluru presence',missing_coordinates:'No accepted office point was supplied',
 website_waf_blocked_html:'The website blocked automated access',jobs_without_employer_source_and_freshness:'Job claims lack a dated employer source',
 first_party_area_differs_from_map_area:'The company page and map disagree about the area',no_structured_evidence:'Field-level source evidence was not supplied',
 discovery_only_evidence:'Sources are discovery leads and need corroboration',b2b_mapped_to_consumer_review:'Business-to-business and consumer classifications conflict',
 no_establishment_evidence:'Evidence of an established product or business is missing',website_unreachable:'The supplied website could not be reached',
 map_area_coordinate_mismatch:'The map point and named area do not agree',geo_area_centroid_mismatch_gt_6km:'The point is more than 6 km from the named area centre',
 missing_website:'A company website was not supplied',office_address_used_as_global_hq_review:'An office address does not establish the global headquarters',
 founding_year_after_yc_batch_review:'The founding year comes after the reported accelerator batch',founding_year_timeline_conflict:'The founding-year timeline needs review',
 website_http_error:'The website returned an error',website_parked_or_hijacked:'The domain appears parked or unrelated; do not treat it as the company website',
 job_identifier_mistaken_for_postcode:'A job identifier was mistaken for a postcode; excluded as office evidence',
 pre_series_b_promoted_to_series_b:'Pre-Series B was incorrectly promoted to Series B; corrected in the research copy',
 pre_series_c_promoted_to_series_c_plus:'Pre-Series C was incorrectly promoted to Series C+; corrected in the research copy',
 quarantine_not_admissible_without_identity_review:'Quarantined: the company identity must be resolved before admission',
};
export const issueLabel=(issue:string)=>ISSUE_LABELS[issue]??issue.replaceAll('_',' ');
export const decisionLabel=(action:string)=>({retain_claim:'Keep for source review',use_published:'Link to published identity',retain_lead:'Useful research lead',reserve_asset:'Keep for brand review',exclude:'Excluded from published facts',fix:'Corrected in research copy',reference_only:'Reference, not an additional record'}[action]??action.replaceAll('_',' '));
export const fieldLabel=(field:string)=>field.split('.').map(part=>CLAIM_LABELS[part]??part.replaceAll('_',' ')).join(' · ');
