import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {applyIdentityReviews,identityHost} from '../src/domain/company-identity';
import {composeCatalog} from '../src/domain/catalog';
import {companyFiltersSchema,queryArchive} from '../src/domain/archive-queries';
import {parseDirectoryEntries} from '../src/domain/directory-profile';
import type {ArchiveSnapshot} from '../src/domain/notion-archive';
import identities from '../data/company-identity-review.json';
import batch from '../data/directory-review-batch-2026-12-01.json';
import directory from '../data/company-directory.json';
const archive=JSON.parse(await readFile('data/bwm-archive.json','utf8')) as ArchiveSnapshot;
const reviewed=applyIdentityReviews(archive,identities.records);
const entries=parseDirectoryEntries(directory.companies),catalog=composeCatalog(reviewed,entries);
test('reviewed domains and aliases preserve historical identities, source fields and funding observations',()=>{
 assert.equal(reviewed.companies.length,archive.companies.length);
 for(const company of reviewed.companies){const original=archive.companies.find(c=>c.slug===company.slug)!;assert.deepEqual(company.rounds,original.rounds);assert.equal(company.tracked_amount_usd,original.tracked_amount_usd);assert.equal(company.city,original.city);}
 assert.equal(identityHost(reviewed.companies.find(c=>c.slug==='allo-health')!.website_url!),'allohealth.com');
 assert.equal(identityHost(archive.companies.find(c=>c.slug==='allo-health')!.website_url!),'allohealth.care');
 assert.ok(reviewed.companies.find(c=>c.slug==='healthify')!.reported_names.includes('HealthifyMe'));
 assert.ok(!reviewed.companies.some(c=>c.slug==='healthifyme'));
 for(const held of identities.records.filter(r=>r.status==='needs_review'))assert.equal(reviewed.companies.find(c=>c.slug===held.canonical_slug)!.website_url,archive.companies.find(c=>c.slug===held.canonical_slug)!.website_url);
});
test('identity corrections reject changed domains or collisions instead of merging unrelated companies',()=>{
 const review=identities.records.find(r=>r.incoming_slug==='allo-health')!;
 assert.throws(()=>applyIdentityReviews(archive,[{...review,previous_website_url:'https://unrelated.example'}]),/evidence changed/);
 const original=archive.companies.find(c=>c.slug==='allo-health')!;
 assert.throws(()=>applyIdentityReviews({...archive,companies:[...archive.companies,{...original,slug:'different-company',website_url:review.canonical_website_url!}]},[review]),/Conflicting reviewed website/);
});
test('first20 review admits only supported companies and adds neither funding observations nor office points',()=>{
 assert.equal(batch.records.length,20);assert.equal(batch.accepted,13);assert.equal(batch.held,7);assert.equal(batch.new_offices,0);
 const accepted=batch.records.filter(r=>r.decision==='accepted');
 for(const record of accepted){const entry=entries.find(e=>e.slug===record.slug)!;assert.ok(entry);assert.ok(entry.evidence.some(e=>e.kind==='establishment'&&!/^HTTP\b/.test(e.note)));const company=catalog.companies.find(c=>c.slug===record.slug)!;assert.deepEqual(company.rounds,[]);assert.equal(company.tracked_amount_usd,null);}
 for(const record of batch.records.filter(r=>r.decision==='needs_review')){
   const later=entries.find(entry=>entry.slug===record.slug);
   if(later)assert.ok(later.admission.checked_on>record.checked_on,'An earlier hold can only be superseded by a newer review');
 }
 const before=queryArchive(archive,companyFiltersSchema.parse({})).metrics,after=queryArchive(catalog,companyFiltersSchema.parse({})).metrics;
 assert.equal(after.event_count,before.event_count);assert.equal(after.tracked_amount_usd,before.tracked_amount_usd);
 assert.deepEqual(entries.find(e=>e.slug==='clevertap')!.india_presence.cities,['Mumbai']);
 assert.equal(entries.find(e=>e.slug==='rippling')!.headquarters?.city,'San Francisco');
});
