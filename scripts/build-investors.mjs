// Builds data/investors.json for the Investors & incubators pages.
// Inputs (all committed): data/investor-sources/investor-registry.json (who is who, kind, origin + basis),
// data/investor-sources/portfolio-captures.json (portfolio/cohort lists captured from investor websites),
// data/research-intake.json (supplier investor profiles), data/bwm-archive.json + data/company-directory.json (catalog).
// Reported deals come from publisher headlines linked in the funding archive ("... led by X"): they are
// headline mentions, not verified cap-table entries, and are labelled that way in the UI.
// Usage: node scripts/build-investors.mjs   (deterministic; no network)
import {readFileSync,writeFileSync} from 'node:fs';
const read=path=>JSON.parse(readFileSync(new URL(`../${path}`,import.meta.url),'utf8'));
const registry=read('data/investor-sources/investor-registry.json');
const captures=read('data/investor-sources/portfolio-captures.json');
const intake=read('data/research-intake.json');
const archive=read('data/bwm-archive.json');
const directory=read('data/company-directory.json');
const merges=read('data/company-merges.json');
const redirects=new Map(merges.map(merge=>[merge.from,merge.to]));

const slugify=text=>text.normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const domainOf=url=>{try{return new URL(/^https?:/i.test(url)?url:`https://${url}`).hostname.toLowerCase().replace(/^www\d?\./,'');}catch{return null;}};
const normName=name=>slugify(name).replace(/-(private-limited|pvt-ltd|pvt|ltd|limited|llp|inc|technologies|technology|india|labs)(?=-|$)/g,'').replace(/-+/g,'-').replace(/^-|-$/g,'');

// ---- catalog lookup (by website domain first, then normalized name) ----
const companies=new Map();
for(const c of archive.companies)if(!redirects.has(c.slug))companies.set(c.slug,{slug:c.slug,name:c.brand_name,website:c.website_url,city:c.city,sector:c.sector});
for(const c of directory.companies??[])if(!companies.has(c.slug))companies.set(c.slug,{slug:c.slug,name:c.brand_name??c.name,website:c.website_url,city:c.city??c.india_footprint?.[0]??null,sector:c.sector??null});
const byDomain=new Map(),byName=new Map();
for(const c of companies.values()){const d=c.website&&domainOf(c.website);if(d&&!byDomain.has(d))byDomain.set(d,c.slug);const n=normName(c.name??'');if(n&&!byName.has(n))byName.set(n,c.slug);}
for(const {to,alias:aliasName,website} of merges){
  const d=website&&domainOf(website);
  if(d&&!byDomain.has(d))byDomain.set(d,to);
  const n=normName(aliasName);
  if(n&&!byName.has(n))byName.set(n,to);
}
const dealCompany=c=>{
  const canonical=companies.get(redirects.get(c.slug)??c.slug);
  return {company_slug:canonical.slug,company_name:canonical.name,city:c.city??canonical.city};
};
// Shared platforms and site builders: a link there says nothing about which company it is.
const GENERIC=/(^|\.)(linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|medium\.com|notion\.site|notion\.so|google\.com|sites\.google\.com|wixsite\.com|vercel\.app|netlify\.app|github\.io|blogspot\.com|wordpress\.com|linktr\.ee|bit\.ly|play\.google\.com|apps\.apple\.com|wa\.me)$/;
const PUBLISHER=/(^|\.)(entrackr\.com|inc42\.com|yourstory\.com|economictimes\.indiatimes\.com|techcrunch\.com|livemint\.com|moneycontrol\.com|vccircle\.com|business-standard\.com|thehindubusinessline\.com)$/;
const pathOf=url=>{try{return new URL(/^https?:/i.test(url)?url:`https://${url}`).pathname.replace(/\/+$/,'');}catch{return '';}};
// Registrable site of a host (store.embercookware.com -> embercookware.com; abc.co.in -> abc.co.in).
const siteOf=host=>{const p=(host??'').split('.');return p.slice(/^(co|com|net|org|gov|ac|edu)$/.test(p.at(-2)??'')&&p.length>2?-3:-2).join('.');};
const aliases=read('data/investor-sources/domain-aliases.json').aliases.map(a=>[siteOf(a.domains[0]),siteOf(a.domains[1])].sort().join(' '));
const sameCompanySite=(a,b)=>siteOf(a)===siteOf(b)||aliases.includes([siteOf(a),siteOf(b)].sort().join(' '));
const nameConflicts=[];
// Website first. A name match is used only when it does not contradict the row's own website: two companies can share a
// name (Ember AI, embercopilot.ai, is not Ember Cookware, embercookware.com). Conflicts stay unlinked unless a reviewed alias joins the domains.
const matchCompany=(name,website)=>{
  const d=website&&!GENERIC.test(domainOf(website)??'')&&!pathOf(website)?domainOf(website):null;
  if(d&&byDomain.has(d))return {slug:byDomain.get(d),by:'website'};
  const n=normName(name);if(!(n.length>3&&byName.has(n)))return null;
  // A catalog 'website' that is a news article or a profile on a shared platform says nothing about the company's own domain.
  const slug=byName.get(n),cw=domainOf(companies.get(slug).website??''),cd=cw&&!GENERIC.test(cw)&&!PUBLISHER.test(cw)?cw:null;
  if(d&&cd&&!sameCompanySite(d,cd)){nameConflicts.push({name,row_domain:d,company_slug:slug,company_domain:cd});return null;}
  return {slug,by:'name'};
};

// ---- registry ----
const investors=new Map(),alias=new Map();
const research=new Map(intake.observations.filter(o=>o.pool==='vc_directory').map(o=>[o.id,o]));
for(const r of registry.investors){
  const lead=r.research_id?research.get(r.research_id):null,c=lead?.source_claims??{};
  const safeUrl=u=>{try{const x=new URL(u);return x.protocol==='https:'&&!x.username?x.href:null;}catch{return null;}};
  investors.set(r.slug,{slug:r.slug,name:r.name,kind:r.kind,origin:r.origin,origin_basis:r.origin_basis,
    website:safeUrl(r.website??c.website??''),description:typeof c.description==='string'?c.description.slice(0,600):null,
    description_source:lead?{label:'Bangalore Startup Map investor directory (supplier claim)',research_id:lead.id}:null,
    focus:Array.isArray(c.tags)?c.tags.filter(t=>t!=='VC').slice(0,10):[],area:typeof c.area==='string'?c.area:null,
    portfolio:[],portfolio_sources:[],deals:[]});
  for(const a of [r.slug,slugify(r.name),...(r.aliases??[])])if(a&&!alias.has(a))alias.set(a,r.slug);
}

// ---- portfolio captures ----
const PERSON=/^(?:(?:mr|ms|mrs|dr)\.?\s)?[A-Z][a-z]+(?:(?:\s[A-Z]\.?)?(?:\s[A-Z][a-z]+){1,2}|\s[A-Z]\.?)(?:\s[A-Z]\.?)?$/;
const COMPANY_WORD=/\b(labs?|tech|technologies|foods?|health|care|systems?|solutions|ventures|studio|bio|energy|motors?|robotics|ai|club|kitchen|farms?|works|india|global|network|services|capital|finance|pay|go|desi|clinic|wellness|fit|green|cafe|store|mart|digital|media|games?|learning|academy|education|consulting|pvt|ltd|llp|inc|private|limited|foundation|enterprises?|fashions?|lifestyle|exports?|art|arts|gallery|impact|electric|creations|designs?|industries|innovations?|traders|agro|organics?|naturals?|homes?|kids|beauty|jewels?|crafts?|bakery|bakes|bakehouse|brews?|apparels?|textiles|logistics|mobility|robots|space|semiconductors?|money|payments?|wealth|bikes|housing|studios?)\b/i;
const AMBIGUOUS=/^(circle|atlas|ring|nest|plum|august|apollo|arc|orbit|pulse|spark|bolt|wave|zest|loop|nova|fold|kite|axis|mint|context|clicker|crest|knot|empirical)$/;
const INDIAN=/\b(india|indian|bengaluru|bangalore|mumbai|delhi|gurugram|gurgaon|noida|pune|hyderabad|chennai|kolkata|ahmedabad|jaipur|kochi)\b/i;
let withheld=0;
for(const s of captures.sources){
  const inv=investors.get(s.investor);if(!inv)throw new Error(`capture ${s.id} names unknown investor ${s.investor}`);
  const source={id:s.id,url:s.list_url,captured_on:s.captured_on,method:s.method,count:s.rows.length,shown:0,...(s.india_only?{india_only:true,not_indian:0}:{})};inv.portfolio_sources.push(source);
  const seen=new Set(inv.portfolio.map(p=>p.name.toLowerCase()));
  for(let row of s.rows){
    if(/\[REDACTED/i.test(row.name)||!row.name.trim())continue; // redacted by the crawler's privacy filter: not a usable company name
    // Some programme lists show a founder's name instead of the company: never publish a person's name as a company.
    if(s.id==='nsrcel'&&PERSON.test(row.name.trim())&&!COMPANY_WORD.test(row.name)){withheld++;const d=row.website&&!GENERIC.test(domainOf(row.website)??'')?domainOf(row.website):null;if(!d)continue;row={...row,name:d};}
    if(seen.has(row.name.toLowerCase()))continue;seen.add(row.name.toLowerCase());
    let m=matchCompany(row.name,row.website);
    // Global firms list their whole worldwide portfolio: show only companies in our India catalog or tagged as Indian on the list.
    // A one-word name that is also a common English word (Circle, Atlas, Ring) is too ambiguous to tie a global portfolio row to an Indian company.
    if(s.india_only&&!row.india_list&&m?.by==='name'&&AMBIGUOUS.test(normName(row.name)))m=null;
    if(s.india_only&&!row.india_list&&!m&&!INDIAN.test(row.location??'')&&!/\.in$/.test(domainOf(row.website)??'')){source.not_indian++;continue;}
    source.shown++;
    inv.portfolio.push({name:row.name,website:row.website??null,company_slug:m?.slug??null,company_name:m?companies.get(m.slug)?.name??null:null,matched_by:m?.by??null,source:s.id,...(row.programme?{programme:row.programme}:{}),...(row.year?{year:row.year}:{}),...(row.status?{status:row.status}:{}),...(row.location?{location:row.location}:{})});
  }
}

// ---- reported deals from headline URLs in the funding archive ----
const FIRM=/(capital|ventures?|partners|fund|vc|invest|holdings|group|global|equity|angels?|network|labs|advisors|asset|management|securities|bank|finance|financial|family-office)/;
const STOP=/-(and-others|others|existing-investors|existing-backers|its-existing|in-pre|in-seed|in-series|in-a-|in-funding|round|to-|for-|amid|as-|with-|at-a-|at-valuation|valuation|investors?)(-|$)/;
let unmatched=new Map(),dealCount=0,phraseCount=0;
const roundsWithInvestor=new Set(); // distinct archive rounds linked to at least one resolved investor
const aliasKeys=[...alias.keys()].sort((a,b)=>b.length-a.length);
for(const c of archive.companies)for(const [ri,round] of c.rounds.entries()){
  const found=new Map();
  for(const url of round.article_urls??[]){
    const slug=url.replace(/[?#].*$/,'').replace(/\/+$/,'').split('/').pop()??'';
    const m=slug.match(/(co-led-by|led-by|backed-by|from)-(.+?)(?:-\d{5,})?$/);if(!m)continue;
    phraseCount++;
    const role=/led-by/.test(m[1])?'lead':'participant';
    let phrase=m[2];const stop=phrase.search(STOP);if(stop>0)phrase=phrase.slice(0,stop);
    let rest=`-${phrase}-`;
    for(const key of aliasKeys){const needle=`-${key}-`;if(rest.includes(needle)){const id=alias.get(key);if(!found.has(id)||role==='lead')found.set(id,{role,url});rest=rest.replace(needle,'-');}}
    for(const part of rest.split(/-and-|--/).map(p=>p.replace(/^-|-$/g,'')).filter(Boolean))if(FIRM.test(part)&&part.split('-').length<=5)unmatched.set(part,(unmatched.get(part)??0)+1);
  }
  for(const [id,{role,url}] of found){
    const inv=investors.get(id);dealCount++;roundsWithInvestor.add(`${c.slug}#${ri}`);
    inv.deals.push({...dealCompany(c),stage:round.stage??null,amount_usd:round.amount_usd??null,announced_on:round.announced_on??null,role,article_url:url});
  }
}
// Firms named in at least two headlines but not yet in the registry get a minimal, clearly labelled entry.
const titled=s=>s.split('-').map(w=>w.length<=3&&/^(vc|iv|ii|iii|llp|bii|ajvc)$/.test(w)?w.toUpperCase():w[0].toUpperCase()+w.slice(1)).join(' ');
for(const [part,n] of unmatched){
  if(n<2||alias.has(part))continue;
  const slug=slugify(part);investors.set(slug,{slug,name:titled(part),kind:'unclassified',origin:'unknown',origin_basis:'Named in publisher headlines only; not yet classified',website:null,description:null,description_source:null,focus:[],area:null,portfolio:[],portfolio_sources:[],deals:[]});alias.set(part,slug);
}
// second pass for the newly added headline-only firms
for(const c of archive.companies)for(const [ri,round] of c.rounds.entries()){
  for(const url of round.article_urls??[]){
    const slug=url.replace(/[?#].*$/,'').replace(/\/+$/,'').split('/').pop()??'';
    const m=slug.match(/(co-led-by|led-by|backed-by|from)-(.+?)(?:-\d{5,})?$/);if(!m)continue;
    let phrase=m[2];const stop=phrase.search(STOP);if(stop>0)phrase=phrase.slice(0,stop);
    for(const part of `-${phrase}-`.split(/-and-|--/).map(p=>p.replace(/^-|-$/g,'')).filter(Boolean)){
      const id=alias.get(part);const inv=id&&investors.get(id);
      if(inv&&inv.kind==='unclassified'&&!inv.deals.some(d=>d.article_url===url)){inv.deals.push({...dealCompany(c),stage:round.stage??null,amount_usd:round.amount_usd??null,announced_on:round.announced_on??null,role:/led-by/.test(m[1])?'lead':'participant',article_url:url});dealCount++;roundsWithInvestor.add(`${c.slug}#${ri}`);}
    }
  }
}

const list=[...investors.values()].map(inv=>{
  const deals=inv.deals.sort((a,b)=>(b.announced_on??'').localeCompare(a.announced_on??''));
  const inCatalog=new Set([...inv.portfolio.filter(p=>p.company_slug).map(p=>p.company_slug),...deals.map(d=>d.company_slug)]);
  const cities=new Map();for(const s of inCatalog){const city=companies.get(s)?.city;if(city)cities.set(city,(cities.get(city)??0)+1);}
  return {...inv,deals,stats:{portfolio:inv.portfolio.length,portfolio_in_directory:inv.portfolio.filter(p=>p.company_slug).length,deals:deals.length,lead_deals:deals.filter(d=>d.role==='lead').length,companies_in_directory:inCatalog.size,
    latest_deal:deals[0]?.announced_on??null,top_cities:[...cities].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([city,count])=>({city,count}))}};
}).filter(inv=>inv.portfolio.length||inv.deals.length||inv.description)
  .sort((a,b)=>a.name.localeCompare(b.name));

// company -> investors index (for company profile pages)
const byCompany={};
for(const inv of list){
  for(const p of inv.portfolio)if(p.company_slug)(byCompany[p.company_slug]??=[]).push({investor:inv.slug,name:inv.name,kind:inv.kind,basis:'portfolio',source:p.source});
  for(const d of inv.deals)(byCompany[d.company_slug]??=[]).push({investor:inv.slug,name:inv.name,kind:inv.kind,basis:d.role==='lead'?'headline_lead':'headline_participant',announced_on:d.announced_on,article_url:d.article_url});
}
const out={schema_version:1,generated_from:['data/investor-sources/investor-registry.json','data/investor-sources/portfolio-captures.json','data/research-intake.json','data/bwm-archive.json','data/company-directory.json'],
  archive_retrieved_at:archive.retrieved_at,
  coverage:{investors:list.length,with_portfolio:list.filter(i=>i.portfolio.length).length,with_deals:list.filter(i=>i.deals.length).length,portfolio_rows:list.reduce((n,i)=>n+i.portfolio.length,0),
    portfolio_rows_in_directory:list.reduce((n,i)=>n+i.stats.portfolio_in_directory,0),headline_investor_phrases:phraseCount,headline_deals:dealCount,programme_rows_withheld_person_names:withheld,rounds:archive.companies.reduce((n,c)=>n+c.rounds.length,0),rounds_with_named_investor:roundsWithInvestor.size,name_conflicts_unlinked:nameConflicts.length},
  name_conflicts:nameConflicts,
  origins:registry.origins,investors:list,by_company:byCompany};
writeFileSync(new URL('../data/investors.json',import.meta.url),JSON.stringify(out));
console.log(JSON.stringify(out.coverage));
