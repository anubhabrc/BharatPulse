import assert from 'node:assert/strict';
import test from 'node:test';
import archiveData from '../data/bwm-archive.json';
import directoryData from '../data/company-directory.json';
import officeData from '../data/bengaluru-offices.json';
import identityData from '../data/company-identity-review.json';
import {composeCatalog} from '../src/domain/catalog';
import {canonicalCompanySlug,companyMerges,mergeCompanyRecords,preferCanonical} from '../src/domain/company-merges';
import {applyIdentityReviews} from '../src/domain/company-identity';
import {parseDirectoryEntries} from '../src/domain/directory-profile';
import {parseOffices} from '../src/domain/offices';
import type {ArchiveSnapshot} from '../src/domain/notion-archive';

const source=archiveData as ArchiveSnapshot;
const entries=parseDirectoryEntries(directoryData.companies);
const catalog=mergeCompanyRecords(composeCatalog(applyIdentityReviews(source,identityData.records),entries));
const companies=new Map(catalog.companies.map(company=>[company.slug,company]));
const entry=(slug:string)=>companies.get(slug)?.directory_profile;

test('Bengaluru reconciliation preserves unresolved listings and omits only the four audited removals',()=>{
  // Wingit re-admitted 13 Dec (#100): its own privacy page now names an Indiranagar office, the new source the 9 Dec audit lacked.
  // Mu Sigma was admitted on 11 Dec (#90) after this audit list was written.
  for(const slug of ['menler','kaigentic','flourishing-panckosha-pvt-ltd','koo'])
    assert(!companies.has(slug),slug);
  for(const slug of ['delhivery','truecaller','pine-labs'])assert.equal(entry(slug)?.bengaluru_proof_pending,true);
  assert.equal(entries.filter(profile=>profile.bengaluru_proof_pending).length,45);
  assert.equal(entries.filter(profile=>profile.bengaluru_proof).length,640);
  assert.equal(entry('devrev')?.bengaluru_proof?.url,'https://devrev.ai/places');
  assert.equal(entry('iqgateway')?.bengaluru_proof?.registration,'U72900KA2011PTC061399');
  assert.notEqual(entry('iqgateway')?.bengaluru_proof?.url,entry('iqgateway')?.website_url);
  assert.equal(entry('amnic')?.operating_status?.kind,'product_acquired');
});

test('reviewed aliases preserve original funding rounds and the Lumio office coordinates',()=>{
  for(const {from,to,alias} of companyMerges){
    assert(!companies.has(from),from);
    const canonical=companies.get(to);
    assert(canonical,to);
    assert(canonical.reported_names.includes(alias),to);
    for(const round of source.companies.find(company=>company.slug===from)?.rounds??[])
      assert.deepEqual(canonical.rounds.find(item=>item.id===round.id),round);
  }
  assert.equal(companies.get('indkal')?.rounds.length,2);
  // A merged duplicate's office stands in only when the canonical company has none in that city (#114).
  const kept=preferCanonical(officeData.offices as typeof officeData.offices,office=>office.company_slug,(office,canonical)=>canonical+'|'+office.city);
  const offices=parseOffices(kept.map(office=>({...office,company_slug:canonicalCompanySlug(office.company_slug)})));
  const old=officeData.offices.find(office=>office.company_slug==='circuit-house-technologies')!;
  assert.deepEqual(offices.find(office=>office.company_slug==='lumio'),{...old,company_slug:'lumio'});
  assert.equal(offices.length,kept.length);
  assert.equal(offices.filter(office=>office.company_slug==='ultraviolette').length,1);
  assert.equal(catalog.companies.reduce((total,company)=>total+company.rounds.length,0),source.coverage.event_count);
});
