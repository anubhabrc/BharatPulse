import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCompanyFacts,summarizeRows} from '../src/domain/company-facts';
import raw from '../data/bwm-archive.json';
import {parseOffices} from '../src/domain/offices';
import officeData from '../data/bengaluru-offices.json';
import type {ArchiveCompany} from '../src/domain/notion-archive';
const company=raw.companies[0] as ArchiveCompany;
test('published summaries count company records once and sum exact selected-row funding; conflicts cannot silently win',()=>{
 const a={slug:'a',tracked_event_count:2,tracked_amount_usd:'1000000.1250'},b={slug:'b',tracked_event_count:0,tracked_amount_usd:null};
 assert.deepEqual(summarizeRows([a,a,b],[{company_slug:'a'},{company_slug:'a'},{company_slug:'outside'}]),{companies:2,offices:1,events:2,funding_usd:'1000000.125',companies_without_funding_history:1});
 assert.throws(()=>summarizeRows([a,{...a,tracked_amount_usd:'500'}],[]),/Conflicting/);
 assert.equal(summarizeRows([],[]).funding_usd,null);
});
test('public filter facts retain unknowns and distinguish reported city, reviewed HQ, jobs and sourced office',()=>{
 const office=parseOffices(officeData.offices).find(o=>o.company_slug==='groww')!;
 const facts=buildCompanyFacts({...company,city:'Mumbai',sector:'AI SaaS',directory_profile:undefined,rounds:[],tracked_amount_usd:null},undefined,office,{jobs:{stale:true,india:20,bengaluru:10,items:[{title:'Engineer',workplace:'remote'}]}});
 assert.equal(facts.hq_city,null);assert.deepEqual(facts.cities,['Mumbai','Bengaluru']);assert.equal(facts.jobs_india,null);assert.equal(facts.careers,false);assert.equal(facts.has_profile,false);
 assert.equal(facts.office_precision,'campus');assert.ok(facts.areas.includes('Bellandur / ORR'));assert.equal(facts.funding_usd,null);assert.equal(facts.sector,'AI SaaS');assert.deepEqual(facts.sector_groups,['AI & data','Software & business tools']);
});

// City spelling aliases are a read-model correction, never a new office coordinate.
