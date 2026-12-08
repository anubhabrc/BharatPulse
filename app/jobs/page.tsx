import type {Metadata} from 'next';
import SiteHeader from '../components/site-header';
import {jobs,companyJobs} from '@/lib/jobs';
import {catalog} from '@/lib/catalog';
import {displayDate} from '@/domain/presentation';
export const metadata:Metadata={title:'Jobs',description:'Open roles published on verified employer job boards.'};
export const dynamic='force-dynamic';
export default function Jobs(){
  const employers=jobs.sources.map(source=>({source,summary:companyJobs(source.company_slug),name:catalog.companies.find(company=>company.slug===source.company_slug)?.brand_name??source.company_slug}));
  return <><SiteHeader active="jobs"/><main><section className="intro"><p className="eyebrow">EMPLOYER JOB BOARDS</p><h1>Build something in Bengaluru.</h1><p>Published Bengaluru roles from our two connected employer boards. This is a limited pilot; postings describe employer-listed cities, not jobs at the mapped office.</p></section>{employers.map(({source,summary,name})=><section className="repository" key={source.id}><div className="section-head"><h2>{name}</h2><a href={source.careers_url} target="_blank" rel="noopener noreferrer">Employer careers</a></div><p className="muted">Last successful check {displayDate(source.last_success_at)}. {summary?.stale?'This check is stale; visit the employer for current roles.':'Listings can change after this check.'}</p><div className="job-list">{summary?.items.filter(job=>job.country==='IN'&&job.cities.includes('Bengaluru')).map(job=><a key={job.source_id+job.id} href={job.url} target="_blank" rel="noopener noreferrer"><strong>{job.title}</strong><span>{job.location}</span></a>)}</div>{!summary?.stale&&summary?.bengaluru===0&&<p>No Bengaluru postings returned in the last successful check.</p>}</section>)}</main></>;
}
