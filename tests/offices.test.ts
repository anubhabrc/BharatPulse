import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseOffices} from '../src/domain/offices';
import {buildStartupMap,type CompanyInfo} from '../src/domain/startup-map';
import {companyFiltersSchema,queryArchive,filterArchiveRows} from '../src/domain/archive-queries';
import type {ArchiveSnapshot} from '../src/domain/notion-archive';
import data from '../data/bengaluru-offices.json';
import peripheryOffices from '../data/bengaluru-periphery-offices.json';
import review from '../data/office-review.json';
import inventory from '../data/office-review-inventory.json';
import exclusions from '../data/bengaluru-scope-exclusions.json';
import cities from '../data/city-centres.json';
import profiles from '../data/company-info.json';
import directory from '../data/company-directory.json';
import {parseDirectoryEntries} from '../src/domain/directory-profile';
import {composeCatalog} from '../src/domain/catalog';
import {mapCompanyRow} from '../src/domain/map-directory';
import geography from '../data/bengaluru-geo-scope.json';
import {bengaluruPeriphery} from '../src/domain/bengaluru-geo-scope';
const catalogue=composeCatalog(JSON.parse(await readFile('data/bwm-archive.json','utf8')) as ArchiveSnapshot,parseDirectoryEntries(directory.companies));
const excluded=new Set(exclusions.records.map(record=>record.company_slug));
const periphery=bengaluruPeriphery(catalogue.companies,geography);
const snapshot={...catalogue,companies:catalogue.companies.map(company=>({...company,excluded_city_cohorts:excluded.has(company.slug)?['Bengaluru']:undefined,bengaluru_geography:periphery.get(company.slug)}))};
const offices=parseOffices([...data.offices,...peripheryOffices.offices]);
const build=(filters={})=>buildStartupMap(snapshot,companyFiltersSchema.parse(filters),cities.cities,profiles.companies as CompanyInfo[],cities.source_url,offices);

test('accepted office points belong to existing companies and retain address and coordinate provenance',()=>{
  assert.ok(offices.length>=50);
  for(const office of offices){
    assert.ok(snapshot.companies.some(company=>company.slug===office.company_slug));assert.equal(office.city,'Bengaluru');
    if(office.coordinate_method==='osm_feature')assert.notEqual(new URL(office.address_source_url).host,new URL(office.coordinate_source_url).host);
    else assert.ok(['company_published_map_link','google_maps_marker'].includes(office.coordinate_method));
    const earlier=review.candidates.find(candidate=>candidate.company_slug===office.company_slug);
    if(earlier)assert.ok(office.checked_on>earlier.checked_on,'A newer check is required to resolve a historical hold');
    if(office.checked_on<=inventory.checked_on){
      const tracked=inventory.companies.find(company=>company.company_slug===office.company_slug);
      assert.equal(tracked?.status,'accepted');assert.equal(tracked?.accepted_office_id,office.id);
    }
  }
});
test('office schema rejects unreviewed, coarse, out-of-city, unsupported-provider and duplicate primary locations',()=>{
  for(const patch of [{review_status:'pending'},{precision:'city'},{longitude:72},{latitude:19},{coordinate_source_url:'https://www.openstreetmap.org/'},{address_source_url:'http://example.com'},{private_contact:'sensitive'},{coordinate_method:'company_filing'}])
    assert.throws(()=>parseOffices([{...offices[0],...patch}]));
  assert.throws(()=>parseOffices([offices[0],offices[0]]),/one accepted primary/);
  const own=offices.find(o=>o.coordinate_method==='company_published_map_link')!;
  assert.ok(own);assert.throws(()=>parseOffices([{...own,coordinate_source_url:'https://unrelated.example/coordinates'}]));
  const google={...offices[0],coordinate_method:'google_maps_marker',coordinate_source_url:'https://maps.app.goo.gl/KkRWW4cVA7KPH6SRA',precision:'building',filter_tags:[]};
  assert.ok(parseOffices([google]));
  for(const url of ['https://www.google.com/maps/place/X/@12.9,77.6,17z/data=!3d12.95!4d77.65','https://goo.gl/maps/19MsEZavTLxS6B4i7'])assert.ok(parseOffices([{...google,coordinate_source_url:url}]));
  for(const url of ['https://unrelated.example/maps','https://www.google.com/search?q=x','https://goo.gl/abc'])assert.throws(()=>parseOffices([{...google,coordinate_source_url:url}]));
  assert.throws(()=>parseOffices([{...google,precision:'locality',filter_tags:['approximate_locality']}]));
});
test('office layer covers the full filtered cohort independently of directory pagination, without changing coordinates or totals',()=>{
  const city=build({city:'Bengaluru',limit:1,offset:500});
  const expected=snapshot.companies.filter(company=>!excluded.has(company.slug)&&(company.city==='Bengaluru'||company.directory_profile?.india_presence.cities.includes('Bengaluru')||offices.some(o=>o.company_slug===company.slug))).length;
  assert.equal(city.offices.length,offices.length);assert.equal(city.matched_companies,expected);
  assert.equal(city.hubs[0].company_count,expected);assert.equal(city.mapped_companies,expected);
  assert.equal(city.precision,'mixed_city_and_office');
  for(const point of city.office_features){
    const office=offices.find(office=>office.company_slug===point.id)!;
    assert.deepEqual(point.geometry.coordinates,[office.longitude,office.latitude]);
    assert.notDeepEqual(point.geometry.coordinates,[city.hubs[0].longitude,city.hubs[0].latitude]);
  }
  const all=build();assert.equal(all.matched_companies,snapshot.companies.length);
  assert.equal(all.hubs.reduce((n,hub)=>n+hub.company_count,0),all.mapped_companies);
  // Fixed city-discovery overhead plus per-entity budgets that scale with accepted coverage: each office point and each
  // described company shown without an office (featured) adds a bounded amount; a regression in per-item size still fails.
  assert.ok(Buffer.byteLength(JSON.stringify(all))<60000+offices.length*1300+all.featured.length*250);
});
test('geographical office filtering preserves a different source-reported HQ and keeps list/map totals consistent',()=>{
  const filters=companyFiltersSchema.parse({city:'Bengaluru',q:'Zepto'}),list=queryArchive(snapshot,filters,offices),map=build({city:'Bengaluru',q:'Zepto'});
  assert.equal(list.total,1);assert.equal(map.matched_companies,list.total);
  const source=snapshot.companies.find(c=>c.slug==='zepto')!;
  assert.equal(list.companies[0].city,source.city);assert.equal(map.offices[0].reported_city,source.city);assert.equal(map.offices[0].office?.city,'Bengaluru');
  assert.equal(map.offices[0].directory_row?.tracked_amount_usd,list.companies[0].tracked_amount_usd);
  assert.equal(build({city:'Mumbai'}).offices.length,0);
  assert.equal(build({q:'SatSure',city:'Mumbai'}).offices.length,0);
  assert.equal(build({q:'Sarvam'}).offices[0].office?.place_name,'Urban Vault 732');
});
test('co-located companies retain identical campus coordinates and independent company identities',()=>{
  const map=build(),meesho=map.office_features.find(f=>f.id==='meesho')!,ninjacart=map.office_features.find(f=>f.id==='ninjacart')!;
  assert.deepEqual(meesho.geometry.coordinates,ninjacart.geometry.coordinates);assert.notEqual(meesho.id,ninjacart.id);
  assert.equal(map.office_features.length,new Set(map.offices.map(company=>company.slug)).size);
  assert.ok(inventory.companies.filter(c=>c.status!=='accepted').length>0);
  const unknown=build({q:'Collamo'});assert.equal(unknown.offices.length,0);assert.equal(unknown.precision,'representative_city_centre');
});


test('map card summaries reconstruct company facts without repeating identity or full review notes',()=>{
  const map=build({city:'Bengaluru'});
  for(const hub of map.hubs)for(const company of hub.companies)
    assert.ok(company.reported_city===undefined||company.reported_city!==company.city);
  const zepto=build({city:'Bengaluru',q:'Zepto'}).hubs.flatMap(h=>h.companies).find(company=>company.slug==='zepto')!;
  assert.equal(zepto.reported_city,snapshot.companies.find(company=>company.slug==='zepto')!.city);
  for(const company of map.offices){
    const row=mapCompanyRow(company)!;
    assert.equal(row.slug,company.slug);assert.equal(row.brand_name,company.name);assert.equal(row.description,company.description??undefined);
    assert.deepEqual(row.founders,company.founders);
    assert.ok(!('review_note' in company.office!));assert.ok(!('slug' in company.directory_row!));assert.ok(!('description' in company.directory_row!));
    assert.ok(!map.featured.some(c=>c.slug===company.slug));
  }
});


test('historical office inventory accounts for the Bengaluru cohort and rejected place matches',()=>{
  const map=build({city:'Bengaluru'});
  const rows=filterArchiveRows(snapshot,companyFiltersSchema.parse({city:'Bengaluru'}),offices);
  const retained=inventory.companies.filter(company=>!excluded.has(company.company_slug));
  const priorIds=new Set(retained.map(company=>company.company_slug));
  const laterAdmissions=new Set(directory.companies.filter(entry=>entry.admission.checked_on>inventory.checked_on).map(entry=>entry.slug));
  assert.equal(rows.length,map.matched_companies);
  assert.deepEqual(new Set(rows.filter(row=>!laterAdmissions.has(row.slug)||priorIds.has(row.slug)).map(row=>row.slug)),priorIds);
  assert.equal(new Set(inventory.companies.map(c=>c.company_slug)).size,inventory.companies.length);
  for(const slug of ['amagi','healthplix']){
    const current=offices.find(office=>office.company_slug===slug);
    if(current){
      assert.ok(current.checked_on>'2026-12-01','A later review is required to replace a historical hold');
      continue;
    }
    assert.equal(inventory.companies.find(c=>c.company_slug===slug)?.status,'needs_review');
    assert.ok(review.candidates.find(c=>c.company_slug===slug)?.reason);
    assert.ok(!map.offices.some(c=>c.slug===slug));
  }
  const groww=offices.find(o=>o.company_slug==='groww')!;
  assert.equal(groww.kind,'registered_office');assert.equal(groww.entity_name,'Groww Invest Tech Private Limited');
  assert.equal(groww.precision,'campus');
  const aerchain=offices.find(o=>o.company_slug==='aerchain')!;
  assert.deepEqual([groww.longitude,groww.latitude],[aerchain.longitude,aerchain.latitude]);
});


test('accelerated office review records every decision and keeps held cases out of accepted locations',async()=>{
  const batch=JSON.parse(await readFile('data/office-research-k02-2026-12-01.json','utf8'));
  assert.equal(batch.records.length,20);assert.equal(new Set(batch.records.map((r:{company_slug:string})=>r.company_slug)).size,20);
  for(const record of batch.records){
    const accepted=offices.find(o=>o.company_slug===record.company_slug);
    if(record.status==='accepted'){
      assert.ok(accepted);assert.equal(accepted.checked_on,batch.checked_on);
      assert.ok(record.evidence.some((e:{kind:string;url:string})=>e.kind==='address'&&e.url===accepted.address_source_url));
      assert.ok(record.evidence.some((e:{kind:string;url:string})=>e.kind==='coordinate'&&e.url===accepted.coordinate_source_url));
    }else if(accepted){assert.ok(accepted.checked_on>batch.checked_on);}else{assert.ok(review.candidates.some(c=>c.company_slug===record.company_slug));}
  }
  const instamojo=offices.find(o=>o.company_slug==='instamojo')!;
  assert.equal(instamojo.coordinate_source_url,'https://www.openstreetmap.org/way/347474401');
  assert.notEqual(instamojo.longitude,77.63057331433376,'An embedded map viewport centre is not an office point');
});

test('Bengaluru precision filters distinguish locality pins and preserve company scope',()=>{
  const all=build({city:'Bengaluru'});
  const approximate=build({city:'Bengaluru',pin_precision:'approximate'});
  const precise=build({city:'Bengaluru',pin_precision:'precise'});
  assert.ok(approximate.offices.length>0);
  assert.equal(all.offices.length,approximate.offices.length+precise.offices.length);
  assert.equal(approximate.matched_companies,approximate.offices.length);
  assert.equal(precise.matched_companies,precise.offices.length);
  assert.ok(approximate.offices.every(company=>company.office?.filter_tags?.includes('approximate_locality')));
  assert.ok(approximate.office_features.every(feature=>feature.properties?.approximate===true));
  assert.ok(precise.offices.every(company=>company.office?.precision!=='locality'));
  assert.throws(()=>parseOffices([{...offices.find(office=>office.precision==='locality')!,filter_tags:[]}]));
  for(const slug of excluded){
    const filters=companyFiltersSchema.parse({q:slug,city:'Bengaluru'});
    assert.ok(!filterArchiveRows(snapshot,filters,offices).some(row=>row.slug===slug));
    assert.ok(filterArchiveRows(snapshot,companyFiltersSchema.parse({}),offices).some(row=>row.slug===slug));
  }
});

test('Bengaluru includes the two restored metro-edge records and preserves the outside-metro exclusions',()=>{
  const cityRows=filterArchiveRows(snapshot,companyFiltersSchema.parse({city:'Bengaluru'}),offices);
  for(const slug of ['difacto','tiea-connectors']){
    assert.ok(!excluded.has(slug));
    assert.equal(cityRows.find(row=>row.slug===slug)?.geo_scope,'bengaluru_metro_periphery');
  }
  for(const slug of ['make-in-the-box','bazaarnow']){
    assert.ok(excluded.has(slug));
    assert.ok(!cityRows.some(row=>row.slug===slug));
    assert.ok(snapshot.companies.some(company=>company.slug===slug));
  }
});

test('edge-of-city filtering includes all tagged companies and preserves campus and postcode precision',()=>{
  const filters=companyFiltersSchema.parse({city:'Bengaluru',geo_scope:'bengaluru_metro_periphery'});
  const list=queryArchive(snapshot,filters,offices),map=build(filters);
  assert.equal(list.total,geography.length);
  assert.equal(map.matched_companies,list.total);
  assert.deepEqual(new Set(list.companies.map(row=>row.slug)),new Set(geography.map(row=>row.company_slug)));
  assert.ok(list.companies.every(row=>row.geo_scope==='bengaluru_metro_periphery'));
  assert.deepEqual(map.offices.map(c=>c.slug).sort(),['difacto','galaxeye','id-fresh-food','reput-ai','sedna-horeca','unmannd','vyomic']);
  const googleMarkers=new Set(['reput-ai','unmannd','vyomic']);
  const localityEvidence=new Map([
    ['difacto',{kind:'business_office',osmId:'17817381'}],
    ['id-fresh-food',{kind:'registered_office',osmId:'17817387'}],
  ]);
  for(const office of map.offices){
    assert.equal(office.map_display,'periphery_highlight');
    const locality=localityEvidence.get(office.slug);
    if(locality){
      assert.equal(office.office?.precision,'locality');
      assert.equal(office.office?.kind,locality.kind);
      assert.ok(office.office?.filter_tags?.includes('approximate_locality'));
      assert.equal(office.office?.coordinate_source_url,`https://www.openstreetmap.org/relation/${locality.osmId}`);
    }else if(googleMarkers.has(office.slug)){
      assert.equal(office.office?.precision,'building');
      assert.equal(office.office?.coordinate_method,'google_maps_marker');
      assert.ok(office.office?.coordinate_source_url.startsWith('https://www.google.com/maps/place/'));
    }else{
      assert.equal(office.office?.precision,'campus');
      assert.equal(office.office?.coordinate_source_url,'https://www.openstreetmap.org/way/1076391783');
    }
    assert.equal(mapCompanyRow(office)?.geo_scope,'bengaluru_metro_periphery');
  }
  assert.ok(map.office_features.every(feature=>feature.properties?.map_display==='periphery_highlight'));
});
