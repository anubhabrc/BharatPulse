import SiteHeader from '../../components/site-header';
import CompanyMark from '../../components/company-mark';
import CompanyLifecycleSection from '../../components/company-lifecycle';
import DirectoryFeedback from '../../components/directory-feedback';
import logoAssets from '../../../data/company-logos.json';
import {publishedCompanyLogo} from '@/domain/company-logo';
import Link from 'next/link';
import NewsList from '../../components/news-list';
import CompanyJobs from '../../components/company-jobs';
import {officesFor} from '@/lib/offices';
import {metroByName} from '@/domain/metros';
// Each accepted office opens its own metro's map (#108); Bengaluru is the home view.
const metroHome=(city:string)=>{const metro=metroByName(city);return !metro||metro.id==='bengaluru'?'/':`/?metro=${metro.id}`;};
import {officeKindLabel,officeAccuracyLabel,officePrecisionLabel,officeCoordinateSource,officeCoordinateCredit} from '@/domain/office-labels';
import {findCompanyInfo} from '@/lib/company-info';
import {companyNews} from '@/lib/news';
import {notFound} from 'next/navigation';
import {archive} from '@/lib/archive';
import {identityReviews} from '@/lib/catalog';
import {catalog} from '@/lib/universe';
import {researchForCompany} from '@/lib/research';
import {investorsForCompany,KIND_LABELS} from '@/lib/investors';
import {dataMode} from '@/lib/db';
import {findArchiveCompany} from '@/domain/archive-queries';
import {formatUsd} from '@/domain/money';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<import('next').Metadata>{
  const {slug}=await params,company=dataMode()==='archive'?findArchiveCompany(catalog,slug):undefined;
  return company?{title:company.brand_name,description:`${company.brand_name}: company profile, funding history, founders, office and news on Listed Bharat.`}:{title:'Company'};
}
const day=(date:string|null)=>date?new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'Date not provided';
export default async function CompanyPage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  if(dataMode()!=='archive')notFound();
  const company=findArchiveCompany(catalog,slug);if(!company)notFound();
  const profile=company.directory_profile,research=researchForCompany(slug);
  const relatedQuery=new URLSearchParams({city:'',rules:JSON.stringify({mode:'all',rules:[{field:'sector_groups',op:'any_of',value:company.facts?.sector_groups??[]}]})});
  const brandAsset=publishedCompanyLogo(slug)?logoAssets.logos.find(asset=>asset.company_slug===slug):undefined;
  const identityReview=identityReviews.find(review=>review.status==='accepted'&&review.canonical_slug===slug);
  const info=findCompanyInfo(slug),articles=companyNews(slug),companyOffices=officesFor(slug);
  const founders=profile?.founders.length?profile.founders:info?.founders??[];
  const founded=profile?.bengaluru_proof?profile.founded_year:profile?.founded_year??info?.founded_year;
  const description=info?.description??profile?.description,proof=profile?.bengaluru_proof;
  const incorporation=profile?.incorporated,geography=company.bengaluru_geography;
  const backers=[...investorsForCompany(slug).reduce((m,l)=>{const e=m.get(l.investor)??{...l,bases:new Set<string>(),latest:null as string|null,articles:[] as string[]};e.bases.add(l.basis);if(l.announced_on&&(!e.latest||l.announced_on>e.latest))e.latest=l.announced_on;if(l.article_url&&!e.articles.includes(l.article_url))e.articles.push(l.article_url);return m.set(l.investor,e);},new Map<string,ReturnType<typeof investorsForCompany>[number]&{bases:Set<string>;latest:string|null;articles:string[]}>()).values()];
  return <><SiteHeader active="company"/><main>

    <section className="intro profile-intro"><p className="eyebrow">COMPANY FIELD GUIDE</p><div className="profile-brand-heading"><CompanyMark slug={company.slug} name={company.brand_name}/><h1>{company.brand_name}</h1></div>{company.lifecycle?.ownership&&<div className="company-record-badges"><span className="company-record-badge">{company.lifecycle.ownership}</span></div>}<p>{profile?`India footprint: ${profile.india_presence.cities.join(', ')}`:company.city??'Location not provided'} · {company.sector??'Sector not provided'}</p>{geography&&<p><span className="company-record-badge is-periphery">Edge of city</span> {geography.area}</p>}<p className="profile-links">{company.website_url&&<a href={company.website_url} target="_blank" rel="noreferrer">Company website</a>}{profile?.careers&&<a href={profile.careers.url} target="_blank" rel="noreferrer">Careers</a>}<DirectoryFeedback company={company}/></p></section>
    {company.rounds.length>0&&<section className="metrics profile-metrics" aria-label="Company funding summary"><div><span>Reported funding · USD</span><strong>{company.tracked_amount_usd?formatUsd(company.tracked_amount_usd):'Undisclosed'}</strong></div><div><span>Captured funding events</span><strong>{company.rounds.length}</strong></div><div><span>Latest announcement</span><strong>{day(company.latest_announced_on)}</strong></div><div><span>Undisclosed or excluded events</span><strong>{company.unpriced_event_count}</strong></div></section>}
    {identityReview&&<section className="repository identity-review"><h2>Identity notes</h2><p>{identityReview.note} Checked {day(identityReview.checked_on)}.</p>{identityReview.alias_names.length>0&&<p>Also listed as: {identityReview.alias_names.join(', ')}.</p>}<a href={identityReview.evidence_url} target="_blank" rel="noreferrer">Identity source</a></section>}
    {profile&&<section className="repository directory-evidence">
      <div className="section-head"><h2>Company overview</h2><span>Reviewed {day(profile.admission.checked_on)}</span></div>
      <div className="company-tags">{profile.tags.map(tag=><a key={tag.label} href={tag.source_url} target="_blank" rel="noreferrer">{tag.label}</a>)}</div>
      {profile.bengaluru_proof_pending?<p>Bengaluru presence · proof pending</p>:proof?
        <p>{proof.text} <a href={proof.url} target="_blank" rel="noreferrer">{proof.source}</a>{proof.registration&&<> · {proof.registration}</>}</p>:
        <p>{profile.india_presence.note} <a href={profile.india_presence.source_url} target="_blank" rel="noreferrer">India footprint source</a></p>}
      {profile.headquarters&&<p>Global headquarters: {profile.headquarters.city}, {profile.headquarters.country}. <a href={profile.headquarters.source_url} target="_blank" rel="noreferrer">Source</a></p>}
      <details><summary>Directory inclusion & sources</summary><p>{profile.admission.reason}</p><ul>{profile.evidence.map(e=><li key={`${e.kind}:${e.url}`}><a href={e.url} target="_blank" rel="noreferrer">{e.kind.replaceAll('_',' ')}</a> — {e.note}</li>)}</ul></details>
    </section>}
    <CompanyLifecycleSection company={company}/>
    {(description||founders.length>0||founded||profile?.legal_name||incorporation)&&<section className="repository company-facts">
      <div className="section-head"><h2>Company &amp; founders</h2><span>Checked {day(info?.checked_on??profile?.admission.checked_on??null)}</span></div>
      {description&&<p>{description.text} <a href={description.source_url} target="_blank" rel="noreferrer">Source</a></p>}
      {profile?.legal_name&&<p>Legal name · {profile.legal_name}</p>}
      {incorporation&&<p>Incorporated {day(incorporation.date)} · {incorporation.id_type} {incorporation.id} · <a href="https://mcacdm.nic.in/company-master-details" target="_blank" rel="noreferrer">{incorporation.registry}</a></p>}
      {founded&&<p>Founded {founded.value} · <a href={founded.source_url} target="_blank" rel="noreferrer">Source</a></p>}
      {!!founders.length&&<div className="founder-grid">{founders.map(founder=><div key={founder.name}><span className="muted">Founder</span><h3>{founder.name}</h3><a href={founder.source_url} target="_blank" rel="noreferrer">Profile source</a></div>)}</div>}
    </section>}
    {companyOffices.map(office=><section key={office.id} className="repository company-office"><div className="section-head"><h2>{office.city} office</h2><span>Source checked {day(office.checked_on)}</span></div><span className="office-badge">{officeKindLabel[office.kind]} · {officePrecisionLabel[office.precision]}</span><h3>{office.place_name}</h3><p>{office.address}</p><p className="muted">Source identifies {office.entity_name}. {officeAccuracyLabel(office)} Address and coordinate evidence are linked below.</p><details className="office-review-notes"><summary>Location review notes</summary><p>{office.review_note}</p></details><div className="evidence-links"><a href={office.address_source_url} target="_blank" rel="noreferrer">Address source</a><a href={office.coordinate_source_url} target="_blank" rel="noreferrer">{office.coordinate_method&&officeCoordinateSource[office.coordinate_method]}</a><Link href={`${metroHome(office.city)}#company=${slug}`}>Show this office on map</Link></div><small>{office.coordinate_method&&officeCoordinateCredit[office.coordinate_method]}</small></section>)}
    {brandAsset&&<p className="logo-provenance">Brand mark · <a href={brandAsset.source_url} target="_blank" rel="noreferrer">Asset source</a> · checked {day(brandAsset.checked_on)}</p>}
    <CompanyJobs slug={slug}/>
    {!!company.facts?.sector_groups.length&&<section className="repository"><h2>Related companies</h2><p>Explore companies with similar recorded sector labels. This does not establish a competitive relationship.</p><Link href={"/directory?"+relatedQuery}>Explore {company.facts.sector_groups.join(" / ")} →</Link></section>}
    {!!research.length&&<section className="repository"><h2>Additional research</h2><p>{research.length} incoming source {research.length===1?"observation is":"observations are"} linked to this identity. Extra team, investor, social and location claims are kept with their flags and decisions; they do not change the published totals above.</p><ul>{research.map(row=><li key={row.id}><Link href={"/research/"+encodeURIComponent(row.id)}>Source evidence & field decisions · {row.issues.length} flags</Link></li>)}</ul></section>}
    {!!backers.length&&<section className="repository company-backers"><div className="section-head"><h2>Investors & programmes</h2><Link href="/vcs">All investors</Link></div><p className="muted">From investor portfolio pages and investors named in funding headlines. Not a complete cap table.</p><ul className="backer-list">{backers.map(b=><li key={b.investor}><Link href={`/vcs/${b.investor}`}>{b.name}</Link><span className="muted">{KIND_LABELS[b.kind]}</span><span>{[b.bases.has('headline_lead')&&'Led a reported round',b.bases.has('headline_participant')&&'Named in a round',b.bases.has('portfolio')&&'Lists it in its portfolio'].filter(Boolean).join(' · ')}{b.latest?` · ${day(b.latest)}`:''}</span>{b.articles.slice(0,2).map((u,n)=><a key={u} href={u} target="_blank" rel="noreferrer">Source{b.articles.length>1?` ${n+1}`:''}</a>)}</li>)}</ul></section>}
    <section className="repository"><div className="section-head"><h2>Funding timeline</h2><a href={archive.source_url} target="_blank" rel="noreferrer">BWM Notion archive</a></div>
      <p className="muted">{company.rounds.length?'Every event below links to its original Notion record and the article cited by BWM, when provided.':'No funding events are tracked for this company yet. Its inclusion does not depend on raising funding; missing history does not mean zero funding.'}</p>
      <ol className="timeline">{company.rounds.map(round=><li key={round.id}>
        <div className="round-head"><div><time dateTime={round.announced_on??undefined}>{day(round.announced_on)}</time><h3>{round.stage??'Stage not provided'}</h3></div><strong className="round-amount">{round.amount_usd?formatUsd(round.amount_usd):'Undisclosed'}</strong></div>
        {round.quality_flags.length>0&&<p className="quality">{round.quality_flags.join(' · ')}{!round.included_in_totals?' · Excluded from total':''}</p>}
        <div className="evidence-links">{round.article_urls.map((url,i)=><a href={url} key={url} target="_blank" rel="noreferrer">Article source{round.article_urls.length>1?` ${i+1}`:''}</a>)}{round.notion_row_urls.map((url,i)=><a href={url} key={url} target="_blank" rel="noreferrer">Notion record{round.notion_row_urls.length>1?` ${i+1}`:''}</a>)}</div>
        <small>Appears in {round.week_titles.join(', ')}</small>
      </li>)}</ol>
    </section>
    {articles.length>0&&<section className="repository news-section"><div className="section-head"><h2>In the news</h2><Link href="/sources">Feed health</Link></div><p className="muted">Automatically matched by explicit company names in headlines; not independently verified funding events.</p><NewsList items={articles}/></section>}
    <section className="profile-notes"><h2>About these records</h2><p>Available funding amounts describe captured events and may include debt or secondary transactions. No current valuation, audited financial performance or complete cap table is inferred.</p>{company.reported_cities.length>1&&<p><strong>HQ labels found in the archive:</strong> {company.reported_cities.join(', ')}. The screener uses the latest dated observation available.</p>}{company.reported_sectors.length>1&&<p><strong>Reported sector labels:</strong> {company.reported_sectors.join('; ')}.</p>}<p>Sources and check dates are shown with the available facts. Funding events link to the original <a href={archive.source_url} target="_blank" rel="noreferrer">Backstage with Millionaires</a> records.</p></section>
    <footer><Link href="/">Back to the company screener</Link></footer>
  </main></>;
}
